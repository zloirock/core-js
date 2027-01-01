// The escape census ties a write through a selection arm to the container the arm may hold once an end of the
// route holds a static owner. It asks only of the values a route may land on - by spelling first, one answer per
// container and name, and exactly, walking the containers a value reaches, only where the spelling may: asking
// through the value walk re-reads the chain below every link of a selection chain, and asking each holder alone
// re-reads a chain of containers below every link of it. So the drawing is counted in reads of the nodes such a
// walk re-reads, not timed: asking each once doubles the reads with the chain, walking the chain per link grows
// them with its length
import { createChecker } from './harness.mjs';
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { collectFileCensus, walkAstNodes, withTraversalCaches } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { escapedCtorReferencesReducer, mutationShapesReducer } from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';
import { createUsageHandlerCore } from '../../packages/core-js-polyfill-provider/detect-usage/visitors.js';

const { check, checkTruthy, finish, runBoth } = createChecker('alias-class-complexity');

// a chain of selections whose every link may hold the container or the next link, or whose last link alone holds
// it; the write through the head of the chain may land on the container either way. and a chain of containers,
// each holding the constructor and the one before it, with a selection landing on the last: every link is an
// owner, the route lands on one - or each holding the one before it, the constructor at the bottom alone, with a
// selection landing on every link: every link is an owner through the links below it
const SHAPES = {
  'every link holds the container': {
    type: 'ConditionalExpression',
    code: size => [
      'const box = { C: Map };',
      ...Array.from({ length: size }, (unused, k) => `var s${ k } = c ? box : s${ k + 1 };`),
      's0.C = user;',
      'box.C.groupBy([], x => x);',
    ],
  },
  'the last link holds the container': {
    type: 'ConditionalExpression',
    code: size => [
      'const box = { C: Map };',
      ...Array.from({ length: size }, (unused, k) => `var s${ k } = c ? other${ k } : s${ k + 1 };`),
      `var s${ size } = box;`,
      's0.C = user;',
      'box.C.groupBy([], x => x);',
    ],
  },
  'a route lands on the last of a chain of owners': {
    type: 'ObjectExpression',
    code: size => [
      'const k0 = { C: Map };',
      ...Array.from({ length: size }, (unused, k) => `const k${ k + 1 } = { C: Map, n: k${ k } };`),
      'const spare = {};',
      `const via = c ? k${ size } : spare;`,
      'via.C = user;',
      `k${ size }.C.groupBy([], x => x);`,
    ],
  },
  'routes land on every link of a chain holding the owner at its bottom': {
    type: 'ObjectExpression',
    code: size => [
      'const spare = {};',
      'const k0 = { C: Map };',
      ...Array.from({ length: size }, (unused, k) => `const k${ k + 1 } = { n: k${ k } };`),
      ...Array.from({ length: size + 1 }, (unused, k) => `const via${ k } = c ? k${ k } : spare;`),
      'via0.C = user;',
      'k0.C.groupBy([], x => x);',
    ],
  },
};

const counts = new Map();
for (const [shape, { type, code }] of Object.entries(SHAPES)) for (const size of [64, 128, 256]) {
  runBoth(`${ shape }/${ size }`, code(size).join('\n'), (parser, program, label) => {
    let reads = 0;
    walkAstNodes({ root: program.node, visit(node) {
      if (node.type !== type) return;
      Object.defineProperty(node, 'type', { configurable: true, get() {
        reads++;
        return type;
      } });
    } });
    const { escapedCtorNames } = collectFileCensus(program.node, [escapedCtorReferencesReducer()]);
    // the write may unseat the constructor the read names: a drawing that skipped the chain is fast for free
    check(`${ label }: the read keeps the statics in pure`, escapedCtorNames.has('Map', true), true);
    counts.set(`${ parser.name }/${ shape }/${ size }`, reads);
  });
}
for (const series of new Set(counts.keys().map(key => key.slice(0, key.lastIndexOf('/'))))) {
  for (const [small, large] of [[64, 128], [128, 256]]) {
    const ratio = counts.get(`${ series }/${ large }`) / counts.get(`${ series }/${ small }`);
    checkTruthy(`${ series }: ${ small } -> ${ large } links grows the reads ${ ratio.toFixed(2) }x, at most 2.5x`, ratio <= 2.5);
  }
}

// Numeric values written through many slots cannot carry a static owner. Their alias history
// must not be expanded once per store; a constructor written later through an alias still escapes.
for (const size of [32, 64]) for (const reversed of [false, true]) {
  const code = [
    'const sink = {}; let value = 0;',
    ...Array.from({ length: size }, (unused, index) => `value = ${ index + 1 }; sink.k${ index } = value;`),
    'const box = {}, other = {}; const via = flag ? box : other; via.C = Map; use(box);',
  ];
  runBoth(`numeric stores/${ size }/reversed=${ reversed }`, code.join('\n'), (parser, program, label) => {
    let reads = 0;
    for (const { node } of parser.collectPaths(program, parser.name === 'babel' ? 'NumericLiteral' : 'Literal')) {
      const { type } = node;
      Object.defineProperty(node, 'type', { configurable: true, get() {
        reads++;
        return type;
      } });
    }
    const reducers = [escapedCtorReferencesReducer(), mutationShapesReducer()];
    const { escapedCtorNames } = collectFileCensus(program.node, reversed ? reducers.reverse() : reducers);
    check(`${ label }: the stored constructor escapes in global`, escapedCtorNames.has('Map'), true);
    check(`${ label }: the stored constructor escapes in pure`, escapedCtorNames.has('Map', true), true);
    checkTruthy(`${ label }: numeric source reads are observed`, reads > size);
    checkTruthy(`${ label }: numeric source reads stay linear`, reads < size * 160);
  });
}

function censusCalls(program, reducers, prototype = Set.prototype, method = 'add') {
  const native = prototype[method];
  let count = 0;
  prototype[method] = function (...args) {
    // a walk that never ends fails the suite instead of holding it
    if (++count > 1e6) throw new Error(`the census keeps calling ${ method }`);
    return native.apply(this, args);
  };
  try {
    collectFileCensus(program.node, reducers);
  } finally {
    prototype[method] = native;
  }
  return count;
}

// ... and a binding many aliases hold (`const hK = box`) is asked at every call through one of them whether something
// opens it: the walk answering that steps through the aliases once per binding, and asked anew per call it stepped
// through all of them again. no read of the tree shows those steps - each files the alias it enters in a set - so
// count the entries the sets take during the census
const entries = new Map();
for (const size of [64, 128, 256]) {
  const code = [
    'const box = { a: Math };',
    ...Array.from({ length: size }, (unused, k) => `const h${ k } = box; h${ k }.a = Array;`),
    ...Array.from({ length: size }, (unused, k) => `box.a.of(${ k });`),
  ];
  runBoth(`aliased owner/${ size }`, code.join('\n'), (parser, program, label) => {
    const count = censusCalls(program, [escapedCtorReferencesReducer()]);
    checkTruthy(`${ label }: set entry counter control`, count > 0, `${ count } entries`);
    entries.set(`${ parser.name }/${ size }`, count);
  });
}
for (const series of new Set(entries.keys().map(key => key.slice(0, key.lastIndexOf('/'))))) {
  for (const [small, large] of [[64, 128], [128, 256]]) {
    const ratio = entries.get(`${ series }/${ large }`) / entries.get(`${ series }/${ small }`);
    checkTruthy(`${ series }/aliased owner: ${ small } -> ${ large } aliases grows the set entries ${ ratio.toFixed(2) }x, at most 2.5x`, ratio <= 2.5);
  }
}

// ... and a class whose constructor calls one static through `new.target` hands its statics on, so a call of another
// static asks whether construction reaches that one too. one walk of the constructions answers for every key and every
// link of the called method's chain: asked per link it walked every construction per call, asked per static it walked
// them once per static, and the keys a class reaches are joined once, not per construction of it. the walk files each
// reference it enters in a set - count the entries
const HANDED_ON = 'class C { constructor() { new.target.helper(); } static helper() {}';
function repeated(size, line) {
  return Array.from({ length: size }, (unused, n) => line(n)).join('\n');
}

// Same-named containers in distinct scopes occupy separate slots. Repeated assignments
// to one of them must not append the same slot again or search all earlier scopes.
const namesakes = repeated(64, i => `function f${ i }() { let box = { C: Map }; box = { C: Array }; return box.C; }`);
runBoth('namesake containers', namesakes, (parser, program, label) => {
  const { includes } = Array.prototype;
  let comparisons = 0;
  let keys;
  try {
    // eslint-disable-next-line no-extend-native -- Count slot searches during this synchronous census.
    Array.prototype.includes = function (key, ...args) {
      if (typeof key === 'string' && key.startsWith('box#') && this[0]?.startsWith?.('box#')) comparisons += this.length;
      return includes.call(this, key, ...args);
    };
    ['box#0'].includes('box#0');
    check(`${ label }/counter control`, comparisons, 1);
    comparisons = 0;
    keys = collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer()]).containerSlotIndex.byName.get('box');
  } finally {
    // eslint-disable-next-line no-extend-native -- Restore the original method.
    Array.prototype.includes = includes;
  }
  check(`${ label }/one key per scope`, keys.length, 64);
  check(`${ label }/distinct scopes`, new Set(keys).size, 64);
  check(`${ label }/no namesake scan`, comparisons, 0);
});

function constructedAndCalled(head) {
  return size => `${ head }\n${ repeated(size, () => 'new C();') }\n${ repeated(size, () => 'C.read(Array);') }`;
}
function manyStatics(body, construct, argument) {
  return size => [
    `${ HANDED_ON } ${ repeated(size, n => `static m${ n }(c) {${ body }}`) } }`,
    repeated(size, construct),
    repeated(size, n => `C.m${ n }(${ argument });`),
  ].join('\n');
}
function manyKeys(construct) {
  return size => [
    `class C { constructor() { ${ repeated(size, n => `new.target.h${ n }();`) } }`,
    `${ repeated(size, n => `static h${ n }() {}`) } static read(c) { return c.from([1]); } }`,
    repeated(size, construct),
    'C.read(Array);',
  ].join('\n');
}
const handedOn = new Map();
for (const [shape, make] of Object.entries({
  'open statics sharing an alias chain': size => [
    'const a0 = Array;',
    repeated(size, n => `const a${ n + 1 } = a${ n };`),
    'class C { constructor(key) { new.target[key]?.(); }',
    repeated(size, n => `static m${ n }(c) { return c.from([1]); }`),
    '} new C();',
    repeated(size, n => `C.m${ n }(a${ size });`),
  ].join('\n'),
  'open statics sharing a slot chain': size => [
    'const a0 = { Array };',
    repeated(size, n => `const a${ n + 1 } = { Array: a${ n }.Array };`),
    'class C { constructor(key) { new.target[key]?.(); }',
    repeated(size, n => `static m${ n }(c) { return c.from([1]); }`),
    '} new C();',
    repeated(size, n => `C.m${ n }(a${ size - n }.Array);`),
  ].join('\n'),
  'open statics removing a member': size => [
    'class C { constructor(key) { new.target[key]?.(); }',
    repeated(size, n => `static m${ n }(c, d) { let y = c; y = c; return d ? delete y.from : 0; }`),
    '} new C();',
    repeated(size, n => `C.m${ n }(Array, 0);`),
  ].join('\n'),
  'a member of a member per call': size => [
    repeated(size, n => `const b${ n } = { s: { c: Array } }, a${ n } = b${ n }.s;`),
    'class C { constructor(key) { new.target[key]?.(); } static read(c) { return c.from([1]); } } new C();',
    repeated(size, n => `C.read(a${ n }.c);`),
  ].join('\n'),
  'a deep hierarchy read below an inherited static': size => [
    'class K0 { static s = { c: Array }; }',
    repeated(size, n => `class K${ n + 1 } extends K${ n } {}`),
    'class C { constructor(key) { new.target[key]?.(); } static read(c) { return c.from([1]); } } new C();',
    repeated(size, n => `C.read(K${ size - n }.s.c);`),
  ].join('\n'),
  'a declared static': constructedAndCalled(`${ HANDED_ON } static read(c) { return c.from([1]); } }`),
  'a static installed by an assignment': constructedAndCalled(`${ HANDED_ON } }\nC.read = function (c) { return c.from([1]); };`),
  'a static reading this': constructedAndCalled(`${ HANDED_ON } static read(c) { this.x = 1; return c.from([1]); } }`),
  'as many statics as constructions': manyStatics(' return c.from([1]); ', () => 'new C();', 'Array'),
  'as many statics as constructed aliases': manyStatics(' return c.from([1]); ', n => `const A${ n } = C; new A${ n }();`, 'Array'),
  'as many empty statics as constructions': manyStatics('', () => 'new C();', ''),
  'as many new.target keys as constructions': manyKeys(() => 'new C();'),
  'as many new.target keys as constructed aliases': manyKeys(n => `const A${ n } = C; new A${ n }();`),
})) for (const size of [64, 128, 256]) {
  runBoth(`handed-on class/${ shape }/${ size }`, make(size), (parser, program, label) => {
    const count = censusCalls(program, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
    checkTruthy(`${ label }: set entry counter control`, count > size, `${ count } entries`);
    handedOn.set(`${ parser.name }/${ shape }/${ size }`, count);
  });
}
// the slot a class inherits is read off its base, one step per class even when a cycle hands the class back as its own
// base: each step asks a map for what is written there, and carrying the rest of the path along never ended. a slot that
// is another member read ends at the same value for every link of a chain, and one memo answers for all of them, also
// when the last link closes a cycle: that memo is asked through maps too, the set entries miss a link asked again
for (const [shape, make] of Object.entries({
  'inherited static behind a cycle': size => [
    'let K = class { static c = Array; }; const g = () => Z.w; class Z extends K {} Z.w = Z;',
    repeated(size, () => 'K = g();'),
    'class C { constructor(key) { new.target[key]?.(); } static read(c) { return c.from([1]); } } new C(); C.read(K.c);',
  ].join('\n'),
  'a chain of slots read below a slot': size => [
    'const b0 = { s: { c: Array } };',
    repeated(size, n => `const b${ n + 1 } = { s: b${ n }.s };`),
    'class C { constructor(key) { new.target[key]?.(); } static read(c) { return c.from([1]); } } new C();',
    repeated(size, n => `C.read(b${ n + 1 }.s.c);`),
  ].join('\n'),
  'a cycle of slots read below a slot': size => [
    'const b0 = { s: { c: Array } };',
    repeated(size, n => `const b${ n + 1 } = { s: b${ n }.s };`),
    `if (Math.random() > 1) b0.s = b${ size }.s;`,
    'class C { constructor(key) { new.target[key]?.(); } static read(c) { return c.from([1]); } } new C();',
    repeated(size, n => `C.read(b${ n + 1 }.s.c);`),
  ].join('\n'),
  // every write of a slot of the cycle is one more read of the same slots, asked for all of them at once
  'slots of one object written from each other': size => [
    'const h = { left: { left: Array, right: null }, right: null };',
    repeated(size, n => ['h.left = h.left.right;', 'h.right = h.right.left;', 'h.left = h.right;', 'h.right = h.left;'][n % 4]),
    'class C { constructor(key) { new.target[key]?.(); } static read(c) { return c.from([1]); } } new C(); C.read(h.left.left);',
  ].join('\n'),
  // ... and where the writes reach one slot over paths of different lengths, its answer serves them all
  'writes of any slot of two objects from any other': size => {
    let state = 15;
    function next(limit) {
      state = state * 48271 % 2147483647;
      return state % limit;
    }
    function path(depth) {
      return ['ab'[next(2)], ...Array.from({ length: depth }, () => 'xy'[next(2)])].join('.');
    }
    return [
      'const a = { x: { x: Array }, y: { x: Array } }, b = { x: { x: Array }, y: { x: Array } };',
      repeated(size, () => `${ path(1 + next(2)) } = ${ path(1 + next(3)) };`),
      'class C { constructor(key) { new.target[key]?.(); } static read(c) { return c.from([1]); } } new C(); C.read(a.x.x);',
    ].join('\n');
  },
})) for (const size of [64, 128, 256]) {
  runBoth(`${ shape }/${ size }`, make(size), (parser, program, label) => {
    const count = censusCalls(program, [escapedCtorReferencesReducer(), mutationShapesReducer()], Map.prototype, 'get');
    checkTruthy(`${ label }: map read counter control`, count > size, `${ count } reads`);
    handedOn.set(`${ parser.name }/${ shape }/${ size }`, count);
  });
}
for (const series of new Set(handedOn.keys().map(key => key.slice(0, key.lastIndexOf('/'))))) {
  for (const [small, large] of [[64, 128], [128, 256]]) {
    const ratio = handedOn.get(`${ series }/${ large }`) / handedOn.get(`${ series }/${ small }`);
    checkTruthy(`${ series }: ${ small } -> ${ large } constructions and calls grows the calls ${ ratio.toFixed(2) }x, at most 2.5x`, ratio <= 2.5);
  }
}

// ... and every read of the slot those aliases write (`box.a.of(k)`) asks whether a write replaced what the literal
// held: the constructor every write names is the writes' own fact, named once per owner of the reads
// (`agreedSlotWriteName`), and the dominance stops at the first write that proves it - asked per read over every
// write, each read walked all of them again. count the reads of the written values
const slotReads = new Map();
for (const size of [64, 128, 256]) {
  const code = [
    'const box = { a: Math };',
    ...Array.from({ length: size }, (unused, k) => `const h${ k } = box; h${ k }.a = Array;`),
    ...Array.from({ length: size }, (unused, k) => `box.a.of(${ k });`),
  ];
  runBoth(`aliased slot reads/${ size }`, code.join('\n'), (parser, program, label) => {
    const census = collectFileCensus(program.node, [mutationShapesReducer()]);
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
      method: 'usage-global',
      getWrittenContainerSlots: () => census.writtenContainerSlots,
      getContainerSlotIndex: () => census.containerSlotIndex,
    });
    let reads = 0;
    for (const { node: write } of parser.collectPaths(program, 'AssignmentExpression')) {
      const { right } = write;
      Object.defineProperty(write, 'right', {
        configurable: true,
        enumerable: true,
        get() {
          reads++;
          return right;
        },
      });
    }
    let named = 0;
    const core = createUsageHandlerCore({ adapter, method: 'usage-global', onUsage(meta) {
      if (meta.object === 'Array' && meta.key === 'of') named++;
    } });
    const slotReadPaths = parser.collectPaths(program, 'MemberExpression', path => path.node.property.name === 'of');
    withTraversalCaches(true, () => {
      for (const path of slotReadPaths) core.emitMemberUsage(path);
    });
    // the writes replaced the literal's constructor: each read names the one they install
    check(`${ label }: every read names the written constructor`, named, size);
    slotReads.set(`${ parser.name }/${ size }`, reads);
  });
}
for (const series of new Set(slotReads.keys().map(key => key.slice(0, key.lastIndexOf('/'))))) {
  for (const [small, large] of [[64, 128], [128, 256]]) {
    const ratio = slotReads.get(`${ series }/${ large }`) / slotReads.get(`${ series }/${ small }`);
    checkTruthy(`${ series }/aliased slot reads: ${ small } -> ${ large } aliases grows the written-value reads ${ ratio.toFixed(2) }x, at most 2.5x`, ratio <= 2.5);
  }
}

// Each subclass beyond the selected base may mask the static method in its own body.
const selectedReads = new Map();
for (const initializer of [false, true]) for (const size of [16, 32]) {
  const root = initializer ? 'static other() { return 17; }' : '';
  const field = initializer ? 'static out = super.other();' : '';
  const code = [
    'class Base extends RangeError { static check(x) { return this.isError(x); } }',
    'class Own extends Base { static check() { return 71; } }',
    `class C0 extends (globalThis.pick ? Own : Base) { ${ root } }`,
    ...Array.from({ length: size }, (unused, i) => `class C${ i + 1 } extends C${ i } { ${ field } }`),
    `C${ size }.${ initializer ? 'out' : 'check(0)' }; Error.isError = () => 23;`,
  ];
  runBoth(`selected base/initializer=${ initializer }/${ size }`, code.join('\n'), (parser, program, label) => {
    collectFileCensus(program.node, [escapedCtorReferencesReducer({ preserveRealmReads: true })]);
    const classes = parser.collectPaths(program, 'ClassDeclaration');
    const resolver = parser.makeResolver();
    let reads = 0;
    for (const { node } of classes.slice(3)) {
      const members = node.body.body;
      Object.defineProperty(node.body, 'body', {
        configurable: true,
        get() {
          reads++;
          return members;
        },
      });
    }
    const escapes = withTraversalCaches(true, () => resolver.inheritedFamilyEscapes(
      classes[0].get('superClass'),
      key => key === 'isError',
      () => false,
    ));
    check(`${ label }: only the direct check may call the inherited method`, escapes, !initializer);
    checkTruthy(`${ label }: observed subclass member reads`, reads >= size);
    const series = `${ parser.name }/${ initializer }`;
    const previous = selectedReads.get(series);
    if (previous) checkTruthy(`${ label }: doubling the chain grows member reads from ${ previous } to ${ reads }`, reads <= 2.5 * previous);
    selectedReads.set(series, reads);
  });
}

// A wide graph of calls can return an unrelated value on every path.
const sideMethods = Array.from({ length: 22 }, (unused, i) => `
  static left${ i }() { return this.step${ i }(); }
  static get right${ i }() { return this.step${ i }(); }
  static step${ i + 1 }() { return flag ? this.left${ i }() : this.right${ i }; }`);
runBoth('selected initializer with joined methods', `
  class Base extends RangeError { static check(x) { return this.isError(x); } }
  class Own extends Base { static check() { return 71; } }
  class D extends (flag ? Own : Base) {
    static step0() { return 17; }
    ${ sideMethods.join('\n') }
    static out = this.step22();
  }
  D.out;`, (parser, program, label) => {
  collectFileCensus(program.node, [escapedCtorReferencesReducer({ preserveRealmReads: true })]);
  const [base] = parser.collectPaths(program, 'ClassDeclaration');
  const resolver = parser.makeResolver();
  const escapes = withTraversalCaches(true, () => resolver.inheritedFamilyEscapes(
    base.get('superClass'),
    key => key === 'isError',
    () => false,
  ));
  check(`${ label }: all methods return without reading the inherited slot`, escapes, false);
});
// All selected families in a program share the inventory of writes to the same callback.
const writeReads = new Map();
for (const size of [8, 16]) {
  const source = [
    'const box = {};',
    ...Array.from({ length: size }, () => 'box.spare = 0;'),
    ...Array.from({ length: size }, (unused, i) => `
      class Root${ i } extends RangeError { static check(x) { return this.isError(x); } }
      class Own${ i } extends Root${ i } { static check() { return 71; } }
      class D${ i } extends (flag ? Own${ i } : Root${ i }) {
        static spare() { return ${ i < 2 ? 'this.check(0)' : '17' }; }
        static out = this.spare();
      }`),
  ].join('\n');
  runBoth(`independent families/${ size }`, source, (parser, program, label) => {
    collectFileCensus(program.node, [escapedCtorReferencesReducer({ preserveRealmReads: true })]);
    let reads = 0;
    for (const { node: { left } } of parser.collectPaths(program, 'AssignmentExpression')) {
      const { object } = left;
      Object.defineProperty(left, 'object', {
        configurable: true,
        get() {
          reads++;
          return object;
        },
      });
    }
    const roots = parser.collectPaths(program, 'ClassDeclaration').filter(cls => cls.node.superClass.name === 'RangeError');
    const resolver = parser.makeResolver();
    const open = withTraversalCaches(true, () => roots.filter(cls => resolver.inheritedFamilyEscapes(
      cls.get('superClass'),
      key => key === 'isError',
      () => false,
    )).length);
    check(`${ label }: only two initializers invoke the inherited method`, open, 2);
    const previous = writeReads.get(parser.name);
    checkTruthy(`${ label }: observed each write receiver`, reads >= size);
    if (previous) checkTruthy(`${ label }: doubling the families grows receiver reads from ${ previous } to ${ reads }`, reads <= 2.5 * previous);
    writeReads.set(parser.name, reads);
  });
}

finish();
