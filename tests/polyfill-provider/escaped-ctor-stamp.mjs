// Constructor escapes choose one namespace entry per file. Test the source forms and scoped
// names that reach that decision, including synthetic member reads from destructuring.
// A local binding with a builtin's spelling does not expose the realm's constructor.
/* eslint-disable no-template-curly-in-string -- source snippets deliberately contain tagged interpolations */
import { adapters, createChecker, findNode } from './harness.mjs';
import {
  CENSUS_STATIC_RECEIVERS,
  collectFileCensus,
  ESCAPED_CONTAINER_NAMES,
  escapeStampedName,
} from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import {
  escapedCtorReferencesReducer,
  mutationShapesReducer,
} from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';

const { check, checkTruthy, finish } = createChecker('escaped-ctor-stamp');

// Each row keeps the original source and states which builtin namespace leaves the file.
const ROWS = [
  {
    name: 'literal loop element through a plain binding',
    code: 'for (const value of [globalThis.Map]) hand(value);',
    names: ['Map'],
  },
  {
    name: 'loop assignment reaches its outer binding',
    code: 'let value; { for ([value] of [[globalThis.Map]]) {} } hand(value);',
    names: ['Map'],
  },
  {
    name: 'lexical loop binding does not reach an outer namesake',
    code: 'let value = globalThis.Set; for (const [value] of [[globalThis.Map]]) {} hand(value);',
    names: ['Set'],
  },
  {
    name: 'bare reference in a call argument',
    code: 'hand(Map);',
    names: ['Map'],
  },
  {
    name: 'proxy-global member handed out',
    code: 'hand(globalThis.Map);',
    names: ['Map'],
  },
  {
    name: 'proxy-global member as a new callee stays home',
    code: 'use(new globalThis.Map());',
    names: [],
  },
  {
    name: 'proxy-global member through an alias of the surface',
    code: 'const g = globalThis;\nhand(g.Map);',
    names: ['Map'],
  },
  {
    name: 'proxy-global member past a redundant proxy hop',
    code: 'hand(globalThis.self.Map);',
    names: ['Map'],
  },
  {
    name: 'proxy-global member through a container slot holding the surface',
    code: 'const ns = { g: globalThis };\nhand(ns.g.Map);',
    names: ['Map'],
  },
  {
    name: 'proxy-global member off a zero-arg IIFE returning the surface',
    code: 'hand((() => globalThis)().Map);',
    names: ['Map'],
  },
  {
    name: 'container slot holding a bare constructor exposes the slot value',
    code: 'const box = { Base: Map };\nhand(box.Base);',
    names: ['Map'],
  },
  {
    name: 'destructured slot names the constructor rather than its receiver',
    code: 'const { Map: Held } = globalThis;\nhand(Held);',
    names: ['Map'],
  },
  {
    name: 'shorthand destructured slot off the proxy-global surface',
    code: 'const { Map } = globalThis;\nhand(Map);',
    names: ['Map'],
  },
  {
    name: 'nested destructured slot, every level read off the receiver',
    code: 'const { self: { Map } } = globalThis;\nhand(Map);',
    names: ['Map'],
  },
  {
    name: 'for-of head binds its pattern against the iterated element',
    code: 'for (const { Map } of [globalThis]) hand(Map);',
    names: ['Map'],
  },
  {
    name: 'slot paired with a real container exposes its value',
    code: 'const ns = { Map: globalThis.Map };\nconst { Map: Held } = ns;\nhand(Held);',
    names: ['Map'],
  },
  // babel spells a method as a function node of its own where ESTree nests a `FunctionExpression`
  // under `value`: a slot read reaching only `value` answered a HOLE for the babel spelling, which
  // hands nothing out - so the constructor a method returns escaped on one parser only, and a read
  // going on past an accessor's hole landed nowhere and was exposed on one parser only
  {
    name: 'method slot holds the method',
    code: 'let M;\nM = { groupBy() { return Set; } };\nhand(M.groupBy);',
    names: ['Set'],
  },
  {
    name: 'accessor slot holds the accessor',
    code: 'let M;\nM = { get groupBy() { return { k: 1 }; } };\nhand(M.groupBy.k);',
    names: [],
  },
  {
    name: 'class static method slot holds the method',
    code: 'class NS { static m() { return Set; } }\nlet M;\nM = NS;\nhand(M.m);',
    names: ['Set'],
  },
  // a MIXED level reads each value it holds: a read off the realm member one write stored is read
  // outside the file beside the container another stored, and so is the realm arm of a selection
  {
    name: 'a mixed level reads its realm member too',
    code: 'let M;\nM = globalThis.Map;\nM = { groupBy() { return Set; } };\nhand(M.groupBy);',
    names: ['Set'],
  },
  {
    name: 'a selection of the realm and a container reads the realm arm',
    code: 'const o = flag ? globalThis : { Map: 1 };\nhand(o.Map);',
    names: ['Map'],
  },
  // A method's returns belong to that method. A local host returning another value must not
  // expose a constructor merely mentioned in its nested methods.
  {
    name: "a method's returns are not its host function's",
    code: 'const held = (() => { const box = { g() { return 1; } };\n  return Map; })();\nuse(new held());',
    names: [],
  },
  {
    name: "... and a method's OWN return still escapes",
    code: 'hand({ g() { return Map; } });',
    names: ['Map'],
  },
  {
    name: 'destructured slot whose binding never escapes stays home',
    code: 'const { Map } = globalThis;\nuse(new Map());',
    names: [],
  },
  // a CLASS is a container to every other walk here - the keyed read, the container index, the
  // holder position domain - and this one read the two literals alone, so a constructor parked in
  // any of its slots left the file unrecorded. each slot kind is a carrier of its own: a static
  // field, an instance field whatever the class constructs exposes, and a private static
  {
    name: 'class static slot hands its constructor out',
    code: 'class NS { static B = Map; }\nhand(NS);',
    names: ['Map'],
  },
  {
    name: 'class expression handed straight to a call',
    code: 'hand(class { static B = Map; });',
    names: ['Map'],
  },
  {
    name: 'instance slot of a handed-out class',
    code: 'class NS { B = Map; }\nhand(NS);',
    names: ['Map'],
  },
  // ... except the PRIVATE one: `NS.#B` is a syntax error anywhere but the class body, and no
  // reflection reaches it, so whoever holds the constructor cannot read that slot back
  {
    name: 'a private static slot of a handed-out class is not one its holder can read',
    code: 'class NS { static #B = Map; }\nhand(NS);',
    names: [],
  },
  {
    name: 'class read through a key this walk cannot fold',
    code: 'class NS { static B = Map; }\nuse(NS[key]);',
    names: ['Map'],
  },
  {
    name: 'a destructure off a class pairs with no slot, so the class hands out whole',
    code: 'class NS { static B = Map; }\nconst { B: Held } = NS;\nhand(Held);',
    names: ['Map'],
  },
  {
    name: 'a class nothing hands out keeps its slot home',
    code: 'class NS { static B = Map; }\nuse(new NS.B());',
    names: [],
  },
];

for (const adapter of adapters) {
  for (const row of ROWS) {
    const label = `${ adapter.name }: ${ row.name }`;
    const program = adapter.parseAndScope(row.code).node;
    const { escapedCtorNames } = collectFileCensus(program, [escapedCtorReferencesReducer()]);
    for (const name of ['Map', 'Set']) for (const pure of [false, true]) {
      check(`${ label }: ${ name }/${ pure ? 'pure' : 'global' }`, escapedCtorNames.has(name, pure), row.names.includes(name));
    }
  }
}

// Source carriers name a constructor; a wrapper borrowing their fields does not.
for (const adapter of adapters) for (const source of ['Map', 'globalThis.Map', 'globalThis?.[key]', '({ Map: held } = globalThis)']) {
  const program = adapter.parseAndScope(`${ source };`).node;
  const owner = findNode(program, node => source.startsWith('({')
    ? (node.type === 'Property' || node.type === 'ObjectProperty') && node.key?.name === 'Map'
    : source === 'Map' ? node.type === 'Identifier' && node.name === 'Map'
      : node.type === 'MemberExpression' || node.type === 'OptionalMemberExpression');
  checkTruthy(`${ adapter.name }: source carrier exists/${ source }`, !!owner);
  check(`${ adapter.name }: carrier name/${ source }`, escapeStampedName(owner, () => 'Map'), 'Map');
  check(`${ adapter.name }: wrapper is no name/${ source }`, escapeStampedName({ ...owner, type: 'ChainExpression' }, () => 'Map'), null);
}

// --- Which runtime value the escape answers for ---

// each row: the source, the ctor names whose REALM value the file hands out, and the names an
// escape spells while handing out a binding of the file's own. `plugins` extends the babel parser
// where a spelling needs it; oxc keys the same grammar off the `.ts` name the harness parses under
const NAME_ROWS = [
  ...[
    ['selected slot', 'const { C: { groupBy } } = { C: flag ? Object : Map };', 'Map'],
    ['unaccounted constructor parameter', 'function read(Map) { const { C: { groupBy } } = { C: Map }; }', 'Map'],
    ['logical slot', 'const [{ allSettled }] = [flag || Promise];', 'Promise'],
    ['constructor alias', 'const Held = Map; const box = { C: Held }; const { C: { groupBy } } = box;', 'Map'],
    ['realm slot', 'const { C: { groupBy } } = { C: globalThis.Map };', 'Map'],
    ['inner declaration default', 'const { W: { C: { groupBy } } = flag ? { C: Object } : { C: Map } } = source;', 'Map'],
    ['inner assignment default', 'let groupBy; ({ W: { C: { groupBy } } = { C: Map } } = source);', 'Map'],
    ['inner catch default', 'try { throw {}; } catch ({ W: { C: { groupBy } } = { C: Map } }) {}', 'Map'],
    ['inner loop default', 'for (const { W: { C: { groupBy } } = { C: Map } } of source) {}', 'Map'],
    ['closed parameter default', 'function read({ W: { C: { groupBy } } = { C: Map } } = {}) {} read();', 'Map'],
    ['open parameter default', 'export function read({ W: { C: { groupBy } } = { C: Map } } = {}) {}', 'Map'],
  ].map(([name, code, ctor]) => ({ name: `literal native static: ${ name }`, code, heldInSlot: [ctor], withContainerCensus: true })),
  ...[
    ['local constructor namesake', 'const Map = {}; const { C: { groupBy } } = { C: Map };'],
    ['shadowed realm', 'function read(globalThis) { const { C: { groupBy } } = { C: globalThis.Map }; }'],
    ['shadowed alias', 'const Held = Map; function read(Held) { const { C: { groupBy } } = { C: Held }; }'],
    ['foreign selected slot', 'const { C: { groupBy } } = { C: flag ? Object : local };'],
  ].map(([name, code]) => ({ name: `literal native static negative: ${ name }`, code, homeOnly: ['Map'], withContainerCensus: true })),
  ...['flag ? a : b', 'flag && a || b'].map(selection => ({
    name: `object rest excludes the nested constructor on both arms of ${ selection }`,
    code: 'const a = { C: Map, keep: Set }; const b = { C: Map };'
      + ` const { C: { name }, ...rest } = ${ selection }; hand(rest);`,
    homeOnly: ['Map'],
    realm: ['Set'],
    mintedToo: ['Set'],
    withContainerCensus: true,
  })),
  {
    name: 'a later write can copy the excluded constructor to another key',
    code: 'const a = { C: Map }; const b = { C: Map }; a.other = a.C;'
      + ' const { C: { name }, ...rest } = flag ? a : b; hand(rest);',
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'positional wrapper renders no identity guard',
    code: 'function read(flag) { let M = Map; if (flag) M = Set; const [{ groupBy }] = [M]; use(groupBy); }',
    heldInSlot: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'nested positional wrapper renders no identity guard',
    code: 'function read(flag) { let M = Map; if (flag) M = Set; const [[{ groupBy }]] = [[M]]; use(groupBy); }',
    heldInSlot: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'opaque-key default declaration',
    code: 'const { [key()]: { groupBy } = Map } = {}; use(groupBy);',
    heldInSlot: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'opaque-key default assignment',
    code: 'let groupBy; ({ [key()]: { groupBy } = Map } = {}); use(groupBy);',
    heldInSlot: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'opaque-key parameter default',
    code: 'function read({ [key()]: { groupBy } = Map }) { use(groupBy); }',
    heldInSlot: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'literal IIFE declaration',
    code: 'const { C: { groupBy } } = (() => ({ C: Map }))(); use(groupBy);',
    heldInSlot: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'literal function IIFE declaration',
    code: 'const { C: { groupBy } } = (function () { return { C: Map }; })(); use(groupBy);',
    heldInSlot: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'literal IIFE default',
    code: 'function read({ C: { groupBy } } = (() => ({ C: Map }))()) { use(groupBy); }',
    heldInSlot: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'literal IIFE loop element',
    code: 'for (const { C: { groupBy } } of [(() => ({ C: Map }))()]) use(groupBy);',
    heldInSlot: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'literal IIFE getter keeps the supported capture narrow',
    code: 'const { C: { groupBy } } = (() => ({ get C() { effect(); return Map; } }))(); use(groupBy);',
    homeOnly: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'bound constant key keeps a served default narrow',
    code: "const key = 'C'; const { [key]: { groupBy } = Map } = {}; use(groupBy);",
    homeOnly: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'branching key keeps its constructor default native',
    code: "const key = choose ? 'C' : 'D'; const { [key]: { groupBy } = Map } = {}; use(groupBy);",
    heldInSlot: ['Map'],
    withContainerCensus: true,
  },
  ...[
    ['getter rest source', 'const source = { get p() { effect(); return Promise; } }; const { p: { all, ...rest } } = source;'],
    ['default rest source', 'function f({ all, ...rest } = Promise) {} f();'],
    ['direct rest source', 'const { all, ...rest } = Promise;'],
    ['nested rest source', 'const { Promise: { all, ...rest } } = globalThis;'],
    ['computed proxy rest source', 'function f({ all, ...rest } = globalThis[(effect(), "self")].Promise) {} f();'],
    ['both rest levels', 'let all, inner, outer; ({ Promise: { all, ...inner }, ...outer } = globalThis);'],
    ['captured rest source', 'const source = Promise; const { all, ...rest } = source;'],
    ['wrapped rest source', 'const [{ all, ...rest }] = [Promise];'],
  ].map(([name, code]) => ({ name, code, realm: ['Promise'], mintedToo: ['Promise'], withContainerCensus: true })),
  {
    name: 'rest on a global-only constructor requires only the global family',
    code: 'const { isView, ...rest } = ArrayBuffer;',
    globalOnly: ['ArrayBuffer'],
    withContainerCensus: true,
  },
  {
    name: 'a local constructor namesake cannot require a constructor rest family',
    code: 'const Promise = {}; const { all, ...rest } = Promise;',
    homeOnly: ['Promise'],
    withContainerCensus: true,
  },
  {
    name: 'a shadowed realm cannot require a constructor rest family',
    code: 'const globalThis = { Promise: {} }; const { Promise: { all, ...rest } } = globalThis;',
    homeOnly: ['Promise'],
    withContainerCensus: true,
  },

  // Return count does not decide escape. The consumer of the function or its result does.
  ...[
    ['arrow IIFE static', 'export const value = (() => { if (flag) return Array; return custom; })().of(3);'],
    ['function IIFE static', 'export const value = (function () { if (flag) return Array; return custom; })().of(3);'],
    ['named local static', 'function pick() { if (flag) return Array; return custom; } export const value = pick().of(3);'],
    ['unused function', 'function pick() { if (flag) return Array; return custom; }'],
    ['unused object method', 'const box = { pick() { if (flag) return Array; return custom; } };'],
    ['unused class method', 'class Box { pick() { if (flag) return Array; return custom; } }'],
    ['unused loop return', 'function pick() { while (flag) return Array; return custom; }'],
    ['returned wrapper is not its content', 'const box = (arg => [arg])(Array); const { from } = box; from([]);'],
    ['loop-returned wrapper is not its content', 'function pick() { while (flag) return [Array]; return []; } pick().from([]);'],
    ['async returns are wrapped', '(async () => { if (flag) return Array; return custom; })().of(3);'],
    ['generator returns are deferred', '(function* () { if (flag) return Array; return custom; })().of(3);'],
    ['private method of exported class', 'export class Box { #pick() { if (flag) return Array; return custom; } }'],
  ].map(([name, code]) => ({ name: `multiple returns stay local: ${ name }`, code, homeOnly: ['Array'], withContainerCensus: true })),
  ...[
    ['call result argument', 'hand((() => { if (flag) return Array; return custom; })());'],
    ['named call result argument', 'function pick() { if (flag) return Array; return custom; } hand(pick());'],
    ['method call result argument', 'const box = { pick() { if (flag) return Array; return custom; } }; hand(box.pick());'],
    ['exported result', 'export const value = (() => { if (flag) return Array; return custom; })();'],
    ['exported function', 'export function pick() { if (flag) return Array; return custom; }'],
    ['function argument', 'hand(() => { if (flag) return Array; return custom; });'],
    ['object method', 'hand({ pick() { if (flag) return Array; return custom; } });'],
    ['nested object call', 'hand({ value: (() => { if (flag) return Array; return custom; })() });'],
    ['nested array call', 'hand([(() => { if (flag) return Array; return custom; })()]);'],
    ['nested selecting call', 'hand(flag ? (() => { if (other) return Array; return custom; })() : null);'],
    ['nested sequence call', 'hand((effect(), (() => { if (flag) return Array; return custom; })()));'],
    ['nested stored call', 'let held; hand(held = (() => { if (flag) return Array; return custom; })());'],
    ['returned call', 'hand(() => (() => { if (flag) return Array; return custom; })());'],
    ['class method', 'export class Box { pick() { if (flag) return Array; return custom; } }'],
    ['inherited namespace', 'export class Box extends (() => { if (flag) return Array; return custom; })() {}'],
    ['effect before local read', 'export const value = (() => { hand(Array); if (flag) return Array; return custom; })().of(3);'],
  ].map(([name, code]) => ({
    name: `multiple returns escape through ${ name }`,
    code,
    realm: ['Array'],
    mintedToo: ['Array'],
    withContainerCensus: true,
  })),
  // a return, a class member's value - save a static of a class that never reaches itself unnamed -, a write
  // in a static block and a slot of a literal whose functions read `this` are routes the census does not
  // follow, whatever reaches the value later - a call no callee answers, a read through `this` or an
  // instance, a construction: it holds nothing for them, so a static read through one finds the narrow
  // entry without its statics, as on every unsupported route
  ...[
    ['prototype method', 'class K { make() { return Map; } } new K().make().groupBy([], x => x);'],
    ['private method', 'class K { static #make() { return Map; } static run() { return K.#make().groupBy([], x => x); } } K.run();'],
    ['method through this', 'class K { static make() { return Map; } static run() { return this.make().groupBy([], x => x); } } K.run();'],
    ['method through super', 'class A { static make() { return Map; } }'
      + ' class B extends A { static run() { return super.make().groupBy([], x => x); } } B.run();'],
    ['instance getter', 'class K { get M() { return Map; } } new K().M.groupBy([], x => x);'],
    ['instance field', 'class K { M = Map; } new K().M.groupBy([], x => x);'],
    ['instance arrow field', 'class K { make = () => Map; } new K().make().groupBy([], x => x);'],
    ['static field through this', 'class K { static M = Map; static run() { return this.M.groupBy([], x => x); } } K.run();'],
    ['static field through a static block', 'class K { static M = Map; static { this.M.groupBy([], x => x); } }'],
    ['static field through a field initializer', 'class K { static M = Map; static N = this.M; } K.N.groupBy([], x => x);'],
    ['static field through a function field', 'class K { static M = Map; static f = function () { return this.M.groupBy([], x => x); }; } K.f();'],
    ['static field through a subclass', 'class A { static M = Map; }'
      + ' class B extends A { static run() { return super.M.groupBy([], x => x); } } B.run();'],
    ['literal method reading this', 'const o = { tag: 1, make() { this.tag; return Map; } }; o.make().groupBy([], x => x);'],
    ['literal slot through this', 'const o = { M: Map, run() { return this.M.groupBy([], x => x); } }; o.run();'],
    ['nested literal method', 'const o = { p: { make() { return Map; } } }; o.p.make().groupBy([], x => x);'],
    ['destructured literal method', 'const o = { make() { return Map; } }; const { make } = o; make().groupBy([], x => x);'],
    ['array slot', 'const a = [() => Map]; a[0]().groupBy([], x => x);'],
    ['array slot behind a spread', '[...list, () => Map][0]().groupBy([], x => x);'],
    ['named function in an array slot', 'function f() { return Map; } const list = [f]; list[0]().groupBy([], x => x);'],
    ['class constructed through an array slot', 'class A { constructor() { return Map; } } const list = [A]; new list[0]().groupBy([], x => x);'],
    ['inherited constructor', 'class A { constructor() { return Map; } } class B extends A {} new B().groupBy([], x => x);'],
    ['constructor inherited through super', 'class A { constructor() { return Map; } }'
      + ' class B extends A { constructor() { super(); } } new B().groupBy([], x => x);'],
    ['returned function', 'function outer() { return () => Map; } outer()().groupBy([], x => x);'],
    ['class static method reading this, result handed on', 'class K { static make() { this.tag; return Map; } } hand(K.make());'],
    ['result of a name holding the function handed on', 'let h = () => Map; if (flag) h = () => Set; hand(h());'],
    // a construction pure never inlines hands what the constructor returns to every reader of it
    ...[
      'new K().groupBy([], x => x);',
      'const { groupBy } = new K();',
      'const list = [new K()]; list[0].groupBy([], x => x);',
    ].map((read, index) => [`constructor return ${ index }`, `class K { constructor() { return Map; } } ${ read }`]),
    ['awaited async call', 'async function f() { return Map; } export async function run() { return (await f()).groupBy([], x => x); }'],
    ['awaited value that is no call', 'export async function run() { return (await Map).groupBy([], x => x); }'],
    ['alias of an awaited async call', 'async function f() { return Map; } export async function run() { const M = await f(); return M.groupBy; }'],
  ].map(([name, code]) => ({ name: `unsupported route: ${ name }`, code, homeOnly: ['Map'], withContainerCensus: true })),
  {
    name: 'namesake loop heads keep the static reads of their own container',
    code: 'function first() { const a = { C: Object }; const xs = [a]; for (const item of xs) item.C = Map;'
      + ' const { C: { setPrototypeOf } } = a; return typeof setPrototypeOf; }'
      + 'function second() { const b = { C: Array }; const ys = [b]; for (const item of ys) item.C = Object;'
      + ' const { C: { groupBy } } = b; return groupBy([1], x => x)[1]; } export const result = [first(), second()];',
    homeOnly: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'a static read of a selected return in a slot keeps the pure constructor family',
    code: 'function f(opt) { return opt || Map; } const list = [f()]; list[0].groupBy([], x => x);',
    heldInSlot: ['Map'],
    withContainerCensus: true,
  },
  // ... a single return that selects, whatever spelling reads the call, and a call through a name holding
  // several functions are such returns too
  ...[
    ['name holding the function', 'let h = () => Map; if (flag) h = () => Set; h().groupBy([], x => x);'],
    ['local shadowing an import', "import { make } from 'lib';"
      + ' export function run() { let make = () => Map; if (flag) make = () => Set; return make().groupBy([], x => x); }'],
    ['conditional', 'function f() { return flag ? Map : Set; } f().groupBy([], x => x);'],
    ['same family', 'function f() { return flag ? Map : Map; } f().groupBy([], x => x);'],
    ['logical', 'function f() { return opt || Map; } f().groupBy([], x => x);'],
    ['selecting alias', 'const M = flag ? Map : Set; function f() { return M; } f().groupBy([], x => x);'],
    ['concise arrow', 'const f = () => flag ? Map : Set; f().groupBy([], x => x);'],
    ['alias of the result', 'function f() { return flag ? Map : Set; } const ns = f(); ns.groupBy([], x => x);'],
    // ... whatever spelling reads the call
    ['result in an array slot', 'function f() { return flag ? Map : Set; } const list = [f()]; list[0].groupBy([], x => x);'],
  ].map(([name, code]) => ({ name: `unsupported selecting return: ${ name }`, code, homeOnly: ['Map'], withContainerCensus: true })),
  // A retained destructuring pattern reads the substituted constructor, even when
  // the return cannot be extracted. Its family is retained for pure without creating a global escape.
  ...[
    ['destructured result', 'function f() { return flag ? Map : Set; } const { groupBy } = f();'],
    ['destructured result with a default', 'function f() { return flag ? Map : Set; } const { groupBy = null } = f();'],
    ['constructor return', 'class K { constructor() { return Map; } } for (const { groupBy } of [new K()]) groupBy([], x => x);'],
    ['selecting return', 'function f() { return flag ? Map : Set; } for (const { groupBy } of [f()]) groupBy([], x => x);'],
  ].map(([name, code]) => ({ name: `retained pattern over result: ${ name }`, code, heldInSlot: ['Map'], withContainerCensus: true })),
  // ... and where the constructor stays home - read by name off its class or literal, constructed,
  // discarded, read for a key no static has - the census owes nothing either
  ...[
    ['static field by name', 'class K { static M = Map; } K.M.groupBy([], x => x);'],
    ['static getter by name', 'class K { static get M() { return Map; } } K.M.groupBy([], x => x);'],
    ['static side beside an instance this', 'class K { static M = Map; run() { return this; } } K.M.groupBy([], x => x);'],
    ['returned instance', 'class K { make() { return new Map(); } } new K().make().size;'],
    ['constructor without a return', 'class K { constructor() { this.x = 1; } } new K(); new Map();'],
    ['literal without this', 'const o = { M: Map, f() { return 1; } }; o.M.groupBy([], x => x); o.f();'],
    ['arrow reading the outer this', 'const o = { M: Map, f: () => this }; o.M.groupBy([], x => x);'],
    ['closed method as a constructor', 'const o = { make() { return Map; } }; new (o.make())();'],
    ['discarded result', 'class K { static make() { return Map; } } K.make();'],
    ['result read for a key no static has', 'class K { static make() { return Map; } } K.make().prototype;'],
    ['no call through its key', 'class K { static make() { return Map; } } other.build().groupBy([], x => x);'],
    ['function no call reaches', 'const f = (() => () => Map)(); f.name; other.build().groupBy([], x => x);'],
    ['array slot no call reads', 'const a = [() => Map]; a[1]().groupBy([], x => x);'],
    ['named function in a slot no call reads', 'function f() { return Map; } const list = [f]; list.length; other.x().groupBy([], x => x);'],
    ['return reading a parameter', 'class K { static id(Map) { return Map; } } K.id(1).groupBy([], x => x);'],
    ['imported callee', "import { make } from 'lib'; class K { static map() { return Map; } } make().groupBy([], x => x);"],
    ['constructed local class', 'class K { static map() { return Map; } } export const k = new K();'],
    ['name holding other functions', 'let h = () => 1; if (flag) h = () => 2; export const v = h(); const a = [() => Map]; a.length;'],
    ['result read for a key only a namespace has', 'let h = () => Map; if (flag) h = () => Set; h().has(1);'],
    // ... and beside a call no callee answers alike
    ...[
      ['accessor', 'class K { static get M() { return Map; } } K.M.groupBy([], x => x);'],
      ['attributed callee', 'const o = { make() { return Map; } }; new (o.make())();'],
      ['builtin callback', 'export const list = [0].map(() => Map);'],
    ].map(([kind, code]) => [`${ kind } beside a call no callee answers`, `${ code } export function run(cb) { return cb(); }`]),
  ].map(([name, code]) => ({ name: `home constructor owes nothing: ${ name }`, code, homeOnly: ['Map'], withContainerCensus: true })),
  // the receiver an invoker hands a function reading `this` reaches readers no walk here follows: both
  // flavors owe the family
  ...[
    ['receiver of a call', 'function g() { return this.groupBy; } g.call(Map);'],
    ['receiver of an apply', 'function g() { return this.groupBy; } g.apply(Map, []);'],
    ['receiver of a bound call', 'function g() { return this.groupBy; } g.bind(Map)();'],
    ['receiver of Reflect.apply', 'function g() { return this.groupBy; } Reflect.apply(g, Map, []);'],
    ['receiver an unknown callee takes', 'u.call(Map);'],
  ].map(([name, code]) => ({ name: `handed on: ${ name }`, code, realm: ['Map'], mintedToo: ['Map'], withContainerCensus: true })),
  // a class's own static is a callee the census answers as a literal's method: what its call returns is the
  // call's value, so handing that value out hands the constructor out
  ...[
    ['result of a class static method', 'class K { static make() { return Map; } } hand(K.make());'],
    ['result of a class static method through an alias', 'class K { static make() { return Map; } } const A = K; hand(A.make());'],
  ].map(([name, code]) => ({ name: `handed on: ${ name }`, code, realm: ['Map'], mintedToo: ['Map'], withContainerCensus: true })),
  ...[
    ['discarded await of an async call', 'async function f() { return Map; } export async function run() { await f(); }'],
    ['receiver of a function reading no this', 'function g() { return 1; } g.call(Map);'],
    ['receiver of an arrow', 'const g = () => 1; g.call(Map);'],
  ].map(([name, code]) => ({ name: `handed on owes nothing: ${ name }`, code, homeOnly: ['Map'], withContainerCensus: true })),
  // ... and a read the read side names only by running what it cannot replay, or through a slot it
  // does not trust: pure reads the static raw, off the entry that carries it
  ...[
    ['effectful static getter', 'let n = 0; class K { static get M() { n++; return Map; } } K.M.groupBy([], x => x);'],
    ['effectful static getter in an in probe', "let n = 0; class K { static get M() { n++; return Map; } } 'groupBy' in K.M;"],
    ['in probe over a selection', "'groupBy' in (flag ? Map : Set);"],
    ['alias written in another function, in a slot', 'let M0; function init() { M0 = Map; } init(); [M0][0].groupBy([], x => x);'],
    ['disagreeing returns destructured', 'function f() { if (flag) return Map; return Set; } const { groupBy } = f();'],
    ['disagreeing returns as a for-of element', 'function f() { if (flag) return Map; return Set; } for (const { groupBy } of [f()]) groupBy([], x => x);'],
    ['parameter default over an effectful getter', 'let n = 0; class K { static get M() { n++; return Map; } } function f({ groupBy } = K.M) { return groupBy; } f();'],
    ['nested level over a written static', 'class W { static T = Map; static { W.T = Set; } } const { T: { groupBy } } = W;'],
    ['closure over a member alias', 'class K { static M = Map; } const kept = K.M; const get = () => kept; const { groupBy } = get();'],
    // the write census records a read through a key it folds only later as a read of ANY slot
    ['const-folded key', "const o = { g: Map }; const k = 'g'; o[k].groupBy([], x => x);"],
  ].map(([name, code]) => ({ name: `raw read: ${ name }`, code, heldInSlot: ['Map'], withContainerCensus: true })),
  ...[
    ['pure static getter', 'class K { static get M() { return Map; } } K.M.groupBy([], x => x);'],
    ['static field in a slot', 'class K { static M = Map; } const list = [K.M]; list[0].groupBy([], x => x);'],
    ['member alias in a slot', 'class K { static M = Map; } const kept = K.M; const list = [kept]; list[0].groupBy([], x => x);'],
    ['class static method', 'class K { static make() { return Map; } } K.make().groupBy([], x => x);'],
    ['class static arrow field', 'class K { static make = () => Map; } K.make().groupBy([], x => x);'],
    ['literal method through an alias', 'const o = { make() { return Map; } }; const p = o; p.make().groupBy([], x => x);'],
    ['alias of a class static result', 'class K { static make() { return Map; } } const ns = K.make(); ns.groupBy([], x => x);'],
    ['class static method read into a name', 'class K { static make() { return Map; } } const mk = K.make; mk().groupBy([], x => x);'],
  ].map(([name, code]) => ({ name: `named read owes nothing: ${ name }`, code, homeOnly: ['Map'], withContainerCensus: true })),
  // a local call whose returns sit in control flow this census still lists: pure guards a static read
  // on the CALL with those candidates and owes nothing, while a read it cannot guard - through an
  // alias of the result, or off an optional call - owes the family a minted binding stands for
  ...[
    ['loop return', 'function pick() { while (flag) return Promise; return custom; }', 'pick', 'all'],
    ['try return', 'function pick() { try { return Promise; } catch { return custom; } }', 'pick', 'any'],
    [
      'forwarded loop return',
      'function inner() { while (flag) return Promise; return custom; }'
        + ' function outer() { return inner(); }',
      'outer',
      'all',
    ],
    [
      'stored loop return',
      'function inner() { while (flag) return Promise; return custom; }'
        + ' const value = inner(); function outer() { return value; }',
      'outer',
      'all',
    ],
    ['method loop return', 'const box = { pick() { while (flag) return Promise; return custom; } };', 'box.pick', 'all'],
  ].flatMap(([name, declarations, callee, key]) => [
    { name: `guarded local receiver: ${ name }`, code: `${ declarations } ${ callee }().${ key }([]);`, homeOnly: ['Promise'] },
    {
      name: `guarded local receiver: ${ name } behind an effect prefix`,
      code: `${ declarations } (effect(), ${ callee }()).${ key }([]);`,
      homeOnly: ['Promise'],
    },
    {
      name: `unresolved local receiver: ${ name } through an alias`,
      code: `${ declarations } const held = ${ callee }(); held.${ key }([]);`,
      heldInSlot: ['Promise'],
    },
    {
      name: `unresolved local receiver: ${ name } off an optional call`,
      code: `${ declarations } ${ callee }?.().${ key }([]);`,
      heldInSlot: ['Promise'],
    },
  ].map(row => ({ ...row, withContainerCensus: true }))),
  {
    name: 'unresolved local receiver: unknown member',
    code: '(() => { if (flag) return Promise; return custom; })()[key];',
    realm: ['Promise'],
    mintedToo: ['Promise'],
    withContainerCensus: true,
  },
  // a static read on a receiver that may hold more than one value is served by no name, so pure reads
  // it raw off whatever arrived - where it minted the constructor into that value's spelling, the entry
  // it picks has to carry the statics - `Reflect`'s narrow namespace entry as much as a constructor's.
  // a single proven value, a reassigned name its writes guard, a static of another family, a namespace
  // with no entry of its own and a destructure the plan mirrors arm by arm hold nothing
  ...[
    ['selection alias', 'const ns = flag ? Map : Promise; ns.groupBy([], x => x);', 'Map'],
    ['logical alias', 'const ns = maybe || Promise; ns.try(() => 1);', 'Promise'],
    ['inline selection', '(flag ? Iterator : Map).from([1]);', 'Iterator'],
    ['slot over a selection', 'const box = flag ? { A: Promise } : { A: Map }; box.A.allSettled([]);', 'Promise'],
    ['selection in a slot', 'const box = { A: flag ? AsyncIterator : Map }; box.A.from([1]);', 'AsyncIterator'],
    ['namespace arm', 'const ns = flag ? Reflect : Math; ns.ownKeys({});', 'Reflect'],
    [
      'slot of disagreeing returns',
      'function make() { if (flag) return { A: Promise }; return { A: Map }; } make().A.withResolvers();',
      'Promise',
    ],
  ].map(([name, code, held]) => ({ name: `ambiguous static receiver: ${ name }`, code, heldInSlot: [held], withContainerCensus: true })),
  // ... and an effect prefix ahead of a receiver names nothing: the read lands on the prefix's tail, so
  // every twin behind one owes what its bare twin owes - a selecting realm and an opaque iteration too
  ...[
    ['slot over a selection', 'const box = flag ? { A: Promise } : { A: Map };', 'box.A', 'allSettled([])', 'Promise'],
    ['slot of disagreeing returns', 'function make() { if (flag) return { A: Promise }; return { A: Map }; }', 'make().A', 'withResolvers()', 'Promise'],
    ['selecting realm', 'function realm() { return globalThis; }', '(flag ? realm() : opaque()).Map', 'groupBy([], x => x)', 'Map'],
  ].flatMap(([name, setup, receiver, read, held]) => [['bare', receiver], ['behind an effect prefix', `(effect(), ${ receiver })`]]
    .map(([spelling, spelled]) => ({
      name: `static receiver ${ spelling }: ${ name }`,
      code: `${ setup } ${ spelled }.${ read };`,
      heldInSlot: [held],
      withContainerCensus: true,
    }))),
  ...['x.A', '(effect(), x.A)'].map(spelled => ({
    name: `opaque iteration member${ spelled === 'x.A' ? '' : ' behind an effect prefix' }`,
    code: `export function run(source) { for (const x of [{ A: Map }, ...source]) ${ spelled }.groupBy([], y => y); }`,
    heldInSlot: ['Map'],
    withContainerCensus: true,
  })),
  ...[
    ['one proven value', 'const ns = Map; ns.groupBy([], x => x);', 'Map'],
    ['reassigned name its writes guard', 'let ns = Map; if (flag) ns = Promise; ns.groupBy([], x => x);', 'Map'],
    ['static of another family', 'const ns = flag ? Map : Promise; ns.canParse("x");', 'Map'],
    ['namespace without an entry of its own', 'const ns = flag ? Math : JSON; ns.trunc(1);', 'Math'],
    ['destructure that mirrors each arm', 'const { any } = flag ? Promise : Map; any([]);', 'Promise'],
  ].map(([name, code, name2]) => ({
    name: `ambiguous static receiver holds nothing: ${ name }`,
    code,
    homeOnly: [name2],
    withContainerCensus: true,
  })),
  ...[
    ['static comparison', 'Object.is(Map, Map);'],
    ['static enumeration', 'Object.keys(Map);'],
    ['static enumeration through apply', 'Object.keys.apply(null, [Map]);'],
    ['static enumeration through Reflect.apply', 'Reflect.apply(Object.keys, null, [Map]);'],
    ['bare conversion', 'String(Map);'],
    ['constructor argument', 'new Set([Map]);'],
    ['callback argument', 'JSON.stringify(Map, callback);'],
    ['spread arguments', 'Object.is(...args, Map);'],
    ['static alias', 'const compare = Object.is; compare(Map, Map);'],
    ['namespace alias', 'const O = Object; O.keys(Map);'],
    ['destructured static', 'const { is: compare } = Object; compare(Map, Map);'],
    ['realm static', 'globalThis.Object.keys(Map);'],
    ['realm alias', 'const realm = globalThis; realm.Object.keys(Map);'],
    ['computed static', 'Object[(effect(), "keys")](Map);'],
    ['array instance', '[].includes(Map);'],
    ['array alias instance', 'const list = []; list.includes(Map);'],
    ['constructed instance', 'new Set().has(Map);'],
    ['constructed alias instance', 'const values = new Set(); values.has(Map);'],
    ['repeated global beside a local namesake', 'function hidden() { const Object = unknown; } Object.is(Map, Map); Object.is(Map, Map);'],
    [
      'repeated alias beside a local namesake',
      'function hidden() { const compare = unknown; } const compare = Object.is; compare(Map, Map); compare(Map, Map);',
    ],
  ].map(([name, code]) => ({
    name: `builtin argument does not widen: ${ name }`,
    code,
    homeOnly: ['Map'],
    withContainerCensus: true,
  })),
  {
    name: 'builtin argument still exposes an enum to mutation analysis',
    code: 'enum Keys { METHOD = "map" } Object.assign(Keys, { METHOD: "filter" });',
    local: ['Keys'],
    withContainerCensus: true,
  },
  ...[
    ['unknown function', 'unknown(Map);'],
    ['unknown function through apply', 'unknown.apply(null, [Map]);'],
    ['undecidable invoker argument list', 'Object.keys.apply(null, [...args, Map]);'],
    ['unknown member', 'unknown.keys(Map);'],
    ['unknown realm member', 'globalThis.unknown(Map);'],
    ['shadowed namespace', 'function read(Object) { Object.keys(Map); } read(unknown);'],
    ['shadowed global', 'function read(String) { String(Map); } read(unknown);'],
    ['mixed callee alias', 'let read = Object.keys; read = unknown; read(Map);'],
    ['replaced static', 'Object.keys = unknown; Object.keys(Map);'],
    ['user method', 'const host = { keys(value) { hand(value); } }; host.keys(Map);'],
    ['direct export beside builtin call', 'Object.keys(Map); export const value = Map;'],
  ].map(([name, code]) => ({
    name: `builtin argument boundary: ${ name }`,
    code,
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  })),
  // the alias graph holds every value these bindings take, so a leaf spelling one hands out that
  // value - and whatever the value NAMES the walk reaches on its own, stamping it where it stands
  {
    name: 'a block let shadowing the ctor',
    code: '{ let Map = 1; hand(Map); }\nuse(new Map());',
    realm: [],
    local: ['Map'],
  },
  {
    name: 'a block const shadowing the ctor',
    code: '{ const Map = 1; hand(Map); }\nuse(new Map());',
    realm: [],
    local: ['Map'],
  },
  {
    name: "a function's own var shadowing the ctor",
    code: 'function shell() { var Map = 1; hand(Map); }\nshell();\nuse(new Map());',
    realm: [],
    local: ['Map'],
  },
  {
    name: 'a nested class declaration named as the ctor',
    code: 'function shell() { class Map {} hand(Map); }\nshell();\nuse(new Map());',
    realm: [],
    local: ['Map'],
  },
  {
    name: "a named function expression's own name",
    code: 'const K = function Map() { hand(Map); };\nK();\nuse(new Map());',
    realm: [],
    local: ['Map'],
  },
  {
    name: "a class expression's own name",
    code: 'const K = class Map { m() { hand(Map); } };\nnew K().m();\nuse(new Map());',
    realm: [],
    local: ['Map'],
  },
  // ... and that name reaches its own body and nowhere else, so a reference OUTSIDE the expression
  // is the realm's. reading it as the enclosing scope's puts a binding where none ever stood
  {
    name: 'a function expression name binds nothing outside the expression',
    code: 'const K = function Map() { return 1; };\nhand(Map);\nuse(new K());',
    realm: ['Map'],
    local: [],
  },
  {
    name: 'a declarator destructuring the name out of a container',
    code: 'function shell(box) { const { x: Map } = box; hand(Map); }\nshell({});\nuse(new Map());',
    realm: [],
    local: ['Map'],
  },
  {
    name: 'a classic for head binding the name',
    code: 'for (let Map = 0; Map < 1; Map++) hand(Map);\nuse(new Map());',
    realm: [],
    local: ['Map'],
  },
  {
    name: 'a for-in head over the ctor beside a body declaration of it',
    code: 'for (const key in Promise) { let Promise = 1; use(Promise, key); }\nuse(new Promise(function (r) { r(); }));',
    realm: [],
    local: ['Promise'],
  },
  // ... and the same graph is why the narrow costs nothing: a binding that took the realm's
  // constructor answers for it through the value, not through the spelling
  {
    name: 'an accountable binding HOLDING the realm constructor still answers for it',
    code: '{ let Map = globalThis.Map; hand(Map); }\nuse(new Map());',
    realm: ['Map'],
    local: [],
  },
  {
    name: '... and one written from the realm after its declaration',
    code: '{ let Map; Map = globalThis.Map; hand(Map); }\nuse(new Map());',
    realm: ['Map'],
    local: [],
  },
  // the bindings fed from OUTSIDE the file: the census holds no value for them, so a leaf spelling
  // one is no proof the realm's constructor stayed home
  {
    name: 'a plain parameter takes whatever the caller passed',
    code: 'function shell(Map) { hand(Map); }\nshell(globalThis.Map);\nuse(new Map());',
    realm: ['Map'],
    local: [],
  },
  {
    name: 'an arrow parameter likewise',
    code: 'const shell = (Map) => { hand(Map); };\nshell(globalThis.Map);\nuse(new Map());',
    realm: ['Map'],
    local: [],
  },
  {
    name: 'a parameter destructured off the proxy global IS the realm constructor',
    // the call's RESULT has to go somewhere for the leaf to be observed at all - a discarded one
    // hands nothing out, and the row would pass on the escape it never made
    code: 'function shell({ Map } = globalThis) { return Map; }\nuse(shell());\nuse(new Map());',
    realm: ['Map'],
    local: [],
  },
  {
    name: 'a catch parameter takes whatever was thrown',
    code: 'try { seed(); } catch (Map) { hand(Map); }\nuse(new Map());',
    realm: ['Map'],
    local: [],
  },
  {
    name: 'a for-of head takes whatever the iteration yielded',
    code: 'for (const Map of list) hand(Map);\nuse(new Map());',
    realm: ['Map'],
    local: [],
  },
  {
    name: 'an import local takes whatever the other module exports',
    code: "import { Map } from './m.js';\nhand(Map);",
    realm: ['Map'],
    local: [],
  },
  // the slots a scope holds but does not COVER. a body `var` lands on the function node, which
  // stands in the chain of these slots exactly as it does in the body's, so a chain read whole
  // would call every one of them shadowed
  {
    name: 'a parameter default reads past the body it precedes',
    code: 'function shell(x = hand(Map)) { var Map = 1; return [x, Map]; }\nshell();\nuse(new Map());',
    realm: ['Map'],
    local: [],
  },
  {
    name: "a method's computed key runs where the class is defined",
    code: 'class B { [hand(Map)]() { var Map = 1; return Map; } }\nnew B();\nuse(new Map());',
    realm: ['Map'],
    local: [],
  },
  {
    name: "a method's own decorator runs there too",
    code: 'class B { @dec(hand(Map)) m() { var Map = 1; return Map; } }\nnew B().m();\nuse(new Map());',
    realm: ['Map'],
    local: [],
    plugins: ['decorators-legacy'],
  },
  {
    name: 'a parameter decorator runs outside the parameter list AND the body',
    code: 'class B { m(@dec(hand(Map)) p) { var Map = 1; return [p, Map]; } }\nnew B().m(1);\nuse(new Map());',
    realm: ['Map'],
    local: [],
    plugins: ['decorators-legacy'],
  },
  // ... and the trim is a scope, not a blanket: everything the slot IS covered by still shadows
  {
    name: 'an outer block still shadows a parameter default inside it',
    code: '{ let Map = 1; function shell(x = hand(Map)) { return x; } shell(); }\nuse(new Map());',
    realm: [],
    local: ['Map'],
  },
  {
    name: 'a computed key written in a default stands outside TWO scopes at once',
    code: 'function shell(x = class { [hand(Map)]() { var Map = 1; return Map; } }) { var Map = 2; return [x, Map]; }\nshell();\nuse(new Map());',
    realm: ['Map'],
    local: [],
  },
  {
    name: 'a closure written in a default keeps every binding of its own',
    code: 'function shell(cb = function () { var Map = 1; hand(Map); }) { return cb; }\nshell();\nuse(new Map());',
    realm: [],
    local: ['Map'],
  },
  // tsc erases an ambient declaration, so the reference reaches the realm at runtime and the file
  // hands the realm's constructor out. a module, where the ambient `Map` shadows the lib's rather
  // than colliding with it
  {
    name: 'an ambient declaration is no binding at runtime',
    code: 'export {};\ndeclare const Map: any;\nhand(Map);',
    realm: ['Map'],
    local: [],
  },
  // the OTHER two spellings the census names an escape by: neither is a binding read, so neither
  // narrows - a pattern slot and a proxy hop both spell a member KEY off the realm's own surface,
  // and the binding they bind is exactly what the leaf half stops answering for
  {
    name: 'a shorthand slot off the proxy global answers through the SLOT',
    code: 'const { Map } = globalThis;\nhand(Map);',
    realm: ['Map'],
    local: [],
  },
  {
    name: 'a renamed slot answers under the key it read, not the binding it bound',
    code: 'const { Map: Held } = globalThis;\nhand(Held);',
    realm: ['Map'],
    local: [],
  },
  {
    name: 'a proxy hop handed straight out answers through the CHAIN',
    code: 'hand(globalThis.Map);',
    realm: ['Map'],
    local: [],
  },
  // ... and the second stamper: the container census stamps an opaque container and an inherited
  // static from its OWN result, so the narrow has to reach a walk this reducer never starts
  {
    name: 'a named inherited static keeps the realm base for pure without handing it out',
    code: 'class C extends Map {}\nuse(C.groupBy);',
    heldInSlot: ['Map'],
    local: [],
    withContainerCensus: true,
  },
  {
    name: '... and off a base this file declared it is not',
    code: 'function shell() { class Map {} class C extends Map {} return C.groupBy; }\nshell();',
    realm: [],
    local: ['Map'],
    withContainerCensus: true,
  },
  // a binding this census cannot ENUMERATE splits the two flavors: it MIGHT hold the realm's
  // constructor, which usage-global owes a family for (it patches the one slot every read lands on),
  // while usage-pure substitutes its minted binding only where the realm is proven. a slot the file
  // itself fills - a parameter DEFAULT, an argument at a call the source spells where it stands - is
  // that binding after all, and both flavors owe it
  {
    name: 'a parameter with no value of its own is owed by the patched slot alone',
    code: 'export function shell(Map) { hand(Map); }\nuse(new Map());',
    globalOnly: ['Map'],
  },
  {
    name: '... and a for-x head over a list this file does not spell reads the same way',
    code: 'for (const Map of list) hand(Map);\nuse(new Map());',
    globalOnly: ['Map'],
  },
  {
    name: '... while a parameter DEFAULT is a value the file spells, so both flavors owe it',
    code: 'function shell({ Map } = globalThis) { hand(Map); }\nuse(new Map());',
    realm: ['Map'],
    mintedToo: ['Map'],
  },
  {
    name: '... and so is the argument of a call the source writes where the function stands',
    code: 'use((function ({ Map }) { return Map; })(globalThis));',
    realm: ['Map'],
    mintedToo: ['Map'],
  },
  {
    name: '... and a default one LEVEL DOWN is a value the file spells just as much',
    code: 'export function shell([{ Map } = globalThis]) { hand(Map); }\nuse(new Map());',
    realm: ['Map'],
    mintedToo: ['Map'],
  },
  // a name is resolved the way the language resolves it: the INNERMOST binding the reference's own
  // scope chain reaches owns it. a leaf standing inside a shadow hands out the SHADOW's value, and
  // the outer binding of that name keeps whatever it holds - answering by spelling alone widened a
  // constructor a shadow's number was handed out under
  {
    name: 'a leaf inside a shadow hands out the shadow, not the outer alias',
    code: 'let W = Map;\n{ let W = 0; hand(W); }\nuse(W.groupBy([1], x => x));',
    realm: [],
    homeOnly: ['Map'],
  },
  {
    name: '... and the same leaf OUTSIDE the shadow hands out the outer alias after all',
    code: 'let W = Map;\nhand(W);\nuse(W.groupBy([1], x => x));',
    realm: ['Map'],
  },
  {
    name: '... and the shadow may wear the constructor name itself, holding a value of its own',
    code: 'let Map = Promise;\n{ let Map = 0; hand(Map); }\nuse(new Map());',
    realm: [],
    homeOnly: ['Promise'],
    local: ['Map'],
  },
  {
    name: 'a member escape cannot reach a namesake in another function',
    code: 'function hidden() { const box = { value: Map }; return box.value.groupBy([1], x => x); }'
      + ' export function read() { const box = { value: Set }; return box.value; }',
    realm: ['Set'],
    homeOnly: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'cached member roots keep both bindings when both escape',
    code: 'export function first() { const box = { value: Map }; return box.value; }'
      + ' export function second() { const box = { value: Set }; return box.value; }',
    realm: ['Map', 'Set'],
    withContainerCensus: true,
  },
  {
    name: 'nested shadows select the nearest owner and restore the enclosing owner',
    code: 'const box = { value: Map }; { const box = { value: Set };'
      + ' { const box = { value: WeakMap }; hand(box.value); } hand(box.value); }'
      + ' use(box.value.groupBy([1], x => x));',
    realm: ['Set', 'WeakMap'],
    homeOnly: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'an alias path may cross two bindings with the same name',
    code: 'const x = { payload: Map }; const box = { x };'
      + ' export function read() { const { x } = box; return x.payload; }',
    realm: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'an unrelated later declaration cannot own an outer member escape',
    code: 'const box = { value: Map }; export function read() { return box.value; }'
      + ' function hidden() { const box = { value: Set }; return box.value; }',
    realm: ['Map'],
    homeOnly: ['Set'],
  },
  {
    name: 'a parameter default keeps the alias outside the body var scope',
    code: 'const box = { value: Map };'
      + ' export function read(arg = box) { var box = { value: Set }; return arg.value; }',
    realm: ['Map'],
    homeOnly: ['Set'],
    withContainerCensus: true,
  },
  {
    name: 'a closure in a parameter default cannot reach the body alias',
    code: 'const box = { value: Map };'
      + ' export function read(arg = () => box) { var box = { value: Set }; return arg().value; }',
    realm: ['Map'],
    // The coarse member-read census still retains the namesake slot for pure emission.
    heldInSlot: ['Set'],
    withContainerCensus: true,
  },
  {
    name: 'a later parameter default can read an earlier parameter',
    code: 'const box = { value: Map };'
      + ' export function read(box = { value: Set }, arg = box) { return arg.value; }',
    realm: ['Set'],
    withContainerCensus: true,
  },
  {
    name: 'a write without a recorded owner remains a conservative alias value',
    code: 'let box = { value: Map }; function replace() { box = { value: Set }; } hand(box.value);',
    realm: ['Map', 'Set'],
  },
  // The census preserves the property read: a getter's effects do not hide its returned realm.
  {
    name: 'a hop paired through a pure-return getter reaches the realm behind it',
    code: 'const { w: { Map: Held } } = { get w() { return globalThis; } };\nhand(Held);',
    realm: ['Map'],
  },
  {
    name: 'an effectful getter still hands its returned constructor out',
    code: 'const { w: { Map: Held } } = { get w() { mark(); return globalThis; } };\nhand(Held);',
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  },
  ...[
    ['exported declaration', 'const source = { get w() { mark(); return globalThis; } }; export const { w: { Map: Held } } = source;'],
    ['alias and preceding default', 'let source = { first: undefined, get w() { mark(); return globalThis; } };'
      + ' const { first = (source = {}, 1), w: { Map: Held } } = source; export { Held };'],
    ['assignment', 'let Held; ({ w: { Map: Held } } = { get w() { mark(); return globalThis; } }); hand(Held);'],
    ['array wrapper', 'const [{ w: { Map: Held } }] = [{ get w() { mark(); return globalThis; } }]; hand(Held);'],
    ['loop binding', 'for (const { w: { Map: Held } } of [{ get w() { mark(); return globalThis; } }]) hand(Held);'],
    ['parameter default', 'export function read({ w: { Map: Held } } = { get w() { mark(); return globalThis; } }) { return Held; }'],
    ['separate receiver binding', 'const { w } = { get w() { mark(); return globalThis; } }; const { Map: Held } = w; hand(Held);'],
  ].map(([name, code]) => ({
    name: `getter escape through ${ name }`,
    code,
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  })),
  ...[
    ['local constructor', 'const { w: { Map: Held } } = { get w() { mark(); return globalThis; } }; new Held();'],
    ['local realm shadow', 'const { w: { Map: Held } } = { get w() { mark(); const globalThis = {}; return globalThis; } }; hand(Held);'],
    ['this-dependent return', 'const { w: { Map: Held } } = { get w() { mark(); return this; } }; hand(Held);'],
    ['overridden getter', 'const { w: { Map: Held } } = { get w() { mark(); return globalThis; }, w: {} }; hand(Held);'],
    ['static extraction', 'const { w: { Map: { groupBy } } } = { get w() { mark(); return globalThis; } }; hand(groupBy);'],
  ].map(([name, code]) => ({ name: `getter pairing keeps ${ name } narrow`, code, homeOnly: ['Map'], withContainerCensus: true })),
  // ... and the third answer: a constructor this file only STORED. a write puts its value inside the
  // receiver rather than handing it out, so where the container never leaves, the value is reachable
  // exactly where the container is - which usage-global can still see, and usage-pure cannot read
  // back at all. `heldInSlot` is that half: no escape, and the minted-binding flavor still owes it
  {
    name: 'a slot write into a container read only through a key hands nothing out',
    code: 'const c = { k: Object };\nc.k = Map;\nuse(c.k.groupBy);',
    realm: [],
    heldInSlot: ['Map'],
    withContainerCensus: true,
  },
  {
    name: '... and a BARE read of that container hands it out after all',
    code: 'const c = { k: Object };\nc.k = Map;\nhand(c);',
    realm: ['Map'],
    withContainerCensus: true,
  },
  {
    name: '... as does an export of it, which no walk here can follow to its readers',
    code: 'const c = { k: Object };\nc.k = Map;\nexport { c };',
    realm: ['Map'],
    withContainerCensus: true,
  },
  {
    name: '... and the declaration spelling of that export, which binds the name the same way',
    code: 'export const c = { k: Object };\nc.k = Map;\nuse(c.k.groupBy);',
    realm: ['Map'],
    withContainerCensus: true,
  },
  {
    name: '... and a receiver this census cannot name IS the outside',
    code: 'sink.slot = Map;',
    realm: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'a write nothing ever reads back is owed by neither flavor',
    code: 'const c = { k: Object };\nc.k = Map;\nuse(1);',
    realm: [],
    homeOnly: ['Map'],
    withContainerCensus: true,
  },
  // the call-argument twin: an argument landing in a DESTRUCTURING parameter of a callee spelled
  // inline is owned by the pattern pairer, exactly as a destructure DEFAULT is
  {
    name: 'an argument landing in an inline callee pattern parameter stays home',
    code: 'use((({ groupBy }) => groupBy)(Map));',
    realm: [],
    homeOnly: ['Map'],
  },
  {
    name: '... and so does the shadowed spelling that raised it',
    code: 'use(function ({ groupBy }, Map) { return groupBy; }(globalThis.Map));',
    realm: [],
    homeOnly: ['Map'],
  },
  {
    name: '... an IDENTIFIER parameter holds the value whole, and a MEMBER read off it names what it takes',
    code: 'use(((M) => M.groupBy)(Map));',
    homeOnly: ['Map'],
  },
  {
    name: '... while a BARE read of that same parameter is the hand-out',
    code: 'use(((M) => hand(M))(Map));',
    realm: ['Map'],
    local: [],
  },
  {
    name: '... and a member WRITE through it belongs to the mutation census, not this one',
    code: 'use(((M) => { M.groupBy = patch; })(Map));',
    heldInSlot: ['Map'],
    local: [],
  },
  {
    name: '... a key the pattern cannot name reads a slot nothing here names',
    code: 'use((({ [pick()]: got }) => got)(Map));',
    realm: ['Map'],
    local: [],
  },
  {
    name: '... constructor rest requires the full family despite non-enumerable statics',
    code: 'use((({ groupBy, ...rest }) => rest)(Map));',
    realm: ['Map'],
    mintedToo: ['Map'],
    local: [],
  },
  {
    name: '... and an `arguments` read reaches the whole argument past the pattern',
    code: 'use(function ({ groupBy }) { return arguments[0]; }(Map));',
    realm: ['Map'],
    local: [],
  },
  {
    name: 'arguments in a parameter default still exposes the supplied value',
    code: 'function f(unused, value = arguments[0]) { return value; } use(f(Map));',
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'arguments captured by a nested arrow still exposes the outer value',
    code: 'function f(unused) { return () => arguments[0]; } use(f(Map));',
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'arguments in an unrelated function does not expose a dropped parameter',
    code: 'function f(unused) { return 1; } function g() { return arguments[0]; } f(Map); use(g);',
    homeOnly: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'a constructor can expose arguments through its returned arrow',
    code: 'class C { constructor(unused) { return () => arguments[0]; } } use(new C(Map));',
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  },
  {
    name: '... and a spread ahead of the slot leaves no position to pair by',
    code: 'use(((first, { groupBy }) => groupBy)(...list, Map));',
    realm: ['Map'],
  },
  // A closed caller set supplies one known constructor. Both the named pattern and the member
  // read can attribute their exact static without handing the constructor itself out.
  {
    name: 'a named pattern attributes the supplied constructor static',
    code: 'function f({ groupBy }) { return groupBy; }\nuse(f(Map));',
    homeOnly: ['Map'],
  },
  {
    name: 'a selected static beside custom callers does not expose the constructor globally',
    code: 'function f({ from }) { return from; } f(Array); f({ from: x => x }); f({});',
    heldInSlot: ['Array'],
    withContainerCensus: true,
  },
  {
    name: 'custom callers before the static source keep its global obligation narrow',
    code: 'function f({ from }) { return from; } f({}); f({ from: x => x }); f(Array);',
    heldInSlot: ['Array'],
    withContainerCensus: true,
  },
  {
    name: 'nested selected statics keep the constructor inside the argument',
    code: 'function f({ slot: [{ from }] }) { return from; } f({ slot: [Array] }); f({ slot: [{}] });',
    heldInSlot: ['Array'],
    withContainerCensus: true,
  },
  {
    name: 'an IIFE returning the receiver is covered by the selected default static',
    code: 'let saved; function f([{ from } = Array]) { return typeof from; }'
      + ' f([(function source() { saved = source; return Array; })()]); saved() === Array;',
    heldInSlot: ['Array'],
    withContainerCensus: true,
  },
  {
    name: 'a missing selected static does not expose the supplied constructor',
    code: 'function f({ from }) { return from; } f(Array); f(Set);',
    heldInSlot: ['Array', 'Set'],
    withContainerCensus: true,
  },
  {
    name: 'a later caller supplies its static even when an earlier receiver lacks it',
    code: 'function f({ from }) { return from; } f(Object); f(Array);',
    heldInSlot: ['Array'],
    withContainerCensus: true,
  },
  {
    name: 'an earlier constructor alias keeps a different receiver independently covered',
    code: 'const C = Set; function f({ from }) { return from; } f(C); f(Array);',
    heldInSlot: ['Array'],
    withContainerCensus: true,
  },
  {
    name: 'an earlier member receiver keeps a different constructor independently covered',
    code: 'function f({ from }) { return from; } f(globalThis.Set); f(Array);',
    heldInSlot: ['Array'],
    withContainerCensus: true,
  },
  {
    name: 'a shadowed earlier receiver does not hide a later caller static',
    code: 'function f({ from }) { return from; } { const Array = Set; f(Array); } f(Array);',
    heldInSlot: ['Array'],
    withContainerCensus: true,
  },
  ...[
    ['flat', '{ of } = Array', 'globalThis.Array'],
    ['array', '[{ of } = Array]', '[globalThis.Array]'],
    ['nested', '{ slot: [{ of } = Array] }', '{ slot: [globalThis.Array] }'],
  ].map(([name, parameter, argument]) => ({
    name: `an opaque default does not expose a known caller: ${ name }`,
    code: `export function outer(Array) { function f(${ parameter }) { return of(1); } return f(${ argument }); }`,
    heldInSlot: ['Array'],
    withContainerCensus: true,
  })),
  {
    name: 'a bare constructor selected from a wrapper still needs its namespace',
    code: 'function f({ value }) { return value; } use(f({ value: Array }));',
    realm: ['Array'],
    withContainerCensus: true,
  },
  {
    name: 'arguments exposes the whole source past a selected static',
    code: 'function f({ from }) { return arguments[0]; } use(f(Array)); f({});',
    realm: ['Array'],
    withContainerCensus: true,
  },
  {
    name: 'rest on a namespace without a constructor entry keeps its global reads narrow',
    code: 'function f({ from, ...rest }) { return rest; } use(f(Array)); f({});',
    heldInSlot: ['Array'],
    withContainerCensus: true,
  },
  {
    name: 'an unknown selected key still requires the constructor namespace',
    code: 'function f({ [key]: value }) { return value; } use(f(Array)); f({});',
    realm: ['Array'],
    withContainerCensus: true,
  },
  {
    name: 'an exported parameter host has no proof of its supplied static reads',
    code: 'export function f({ from }) { return from; } f(Array); f({});',
    realm: ['Array'],
    withContainerCensus: true,
  },
  {
    name: 'an IIFE keeps its internal constructor name in the supplied receiver proof',
    code: 'function f([{ from } = Array]) { return from; } f([(function Array() { return Array; })()]);',
    homeOnly: ['Array'],
    withContainerCensus: true,
  },
  {
    name: 'a spread-shifted wrapper leaves its selected receiver unaccounted for',
    code: 'function f([, { from }]) { return from; } f((() => [...values, Array])());',
    realm: ['Array'],
    withContainerCensus: true,
  },
  {
    name: 'a plain parameter member read keeps its known constructor local',
    code: 'function f(ns) { return ns.groupBy; } f(Map);',
    homeOnly: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'a computed parameter member read keeps its known constructor local',
    code: 'function f(ns) { return ns["groupBy"]; } f(Map);',
    homeOnly: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'an inline member read beside a yielded slot narrows the global obligation to its keys',
    code: 'const box = ((M, S) => ({ first: M, from: S.from }))(Map, Set); use(box.first.groupBy);',
    homeOnly: ['Map'],
    heldInSlot: ['Set'],
    withContainerCensus: true,
  },
  {
    name: 'a native invoker hands the argument to the function it invokes',
    code: 'Reflect.apply(fn, null, [Map]);',
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'an inline literal holding only parameter values keeps its tracked slots narrow',
    code: 'const box = ((M, S) => ({ first: M, second: S }))(Map, Set); use(box.first.groupBy, box.second.from);',
    homeOnly: ['Map', 'Set'],
    withContainerCensus: true,
  },
  // the other way a call keeps the value: the callee hands it straight BACK, so the call is the
  // argument and only what happens to the CALL can hand it out
  {
    name: 'an argument a callee returns unchanged stays home',
    code: 'const id = x => x;\nuse(id(Map).groupBy);',
    realm: [],
    homeOnly: ['Map'],
  },
  {
    name: '... and it leaves wherever the call itself does',
    code: 'function leak(x) { globalThis.taken = x; }\nconst id = x => x;\nleak(id(Map));',
    realm: ['Map'],
  },
  {
    name: '... a body that is anything BESIDE the parameter can pass it on',
    code: 'function leak(x) { globalThis.taken = x; }\nconst id = x => { leak(x); return x; };\nuse(id(Map).groupBy);',
    realm: ['Map'],
  },
  {
    name: '... and a name this file binds twice answers for no callee at all',
    code: 'function leak(x) { globalThis.taken = x; }\nlet id = x => x;\nid = y => { leak(y); return y; };\nuse(id(Map).groupBy);',
    realm: ['Map'],
  },
  // a PARAMETER is the one unaccountable shape with a second question behind it: the caller supplies
  // the value, so where this file spells every caller, what the parameter holds is what those calls
  // put there. a construct bound once and read only as a CALLEE reaches no caller the walk misses
  {
    name: 'a parameter of a construct only this file calls holds what the calls put there',
    code: 'function f(Map) { return [Map]; }\nuse(f(1));',
    realm: [],
    homeOnly: ['Map'],
  },
  {
    name: '... and the same for a class, whose callers are its `new`s',
    code: 'class B { constructor(Map) { return [Map]; } }\nnew B(1);',
    realm: [],
    homeOnly: ['Map'],
  },
  {
    name: '... and the value a call DOES put there answers for the realm, through the parameter',
    code: 'function f(Map) { return [Map]; }\nuse(f(globalThis.Map));',
    realm: ['Map'],
  },
  // ... and the ways a caller this file never spells reaches the construct anyway
  {
    name: '... an EXPORTED construct is called by importers this walk never sees',
    code: 'export function f(Map) { return [Map]; }\nuse(f(1));',
    realm: ['Map'],
  },
  {
    name: '... a local callee alias preserves the closed caller set',
    code: 'function f(Map) { return [Map]; }\nconst g = f;\nuse(g(1));',
    homeOnly: ['Map'],
  },
  {
    name: '... handing out a local callee alias opens the original caller set',
    code: 'function f(Map) { return [Map]; }\nconst alias = f;\nhand(alias);\nuse(f(1));',
    realm: ['Map'],
  },
  {
    name: '... handing out a method of a sequence-initialized owner opens its caller set',
    code: 'const box = (0, { f(Map) { return [Map]; } });\nhand(box.f);\nuse(box.f(1));',
    realm: ['Map'],
  },
  {
    name: '... handing out a method of an assignment-initialized owner opens its caller set',
    code: 'let assigned;\nconst box = assigned = { f(Map) { return [Map]; } };\nhand(box.f);\nuse(box.f(1));',
    realm: ['Map'],
  },
  {
    name: '... a DECORATOR is handed the class it hangs off, parameter decorators included',
    code: 'class B { constructor(@dec(1) Map) { return [Map]; } }\nnew B(1);',
    plugins: ['decorators-legacy'],
    realm: ['Map'],
  },
  {
    name: '... a base class is constructed by every `super()` its subclasses spell',
    code: 'class B { constructor(Map) { use(Map); } }\nclass D extends B {}\nnew B(1);',
    realm: ['Map'],
  },
  {
    name: '... while the container ONE call yields holds that call\'s argument alone, whatever `super()` passes',
    code: 'class B { constructor(Map) { return [Map]; } }\nclass D extends B {}\nuse(new B(1));',
    realm: [],
    homeOnly: ['Map'],
  },
  {
    name: '... and one call handing its container out sends only its own argument along',
    code: 'function f(Map) { return [Map]; }\nconst kept = f(globalThis.Map);\nuse(f(1));',
    realm: [],
    homeOnly: ['Map'],
  },
  // ... and the argument shapes that leave no value to pair the slot with
  {
    name: '... a spread ahead of the slot leaves no position to pair by',
    code: 'function f(Map) { return [Map]; }\nuse(f(...list));',
    realm: ['Map'],
  },
  {
    name: '... a REST parameter takes a list rather than a value',
    code: 'function f(...Map) { return [Map]; }\nuse(f(1));',
    realm: ['Map'],
  },
  {
    name: '... an `arguments` read reaches the slot past the parameter list',
    code: 'function f(Map) { void arguments; return [Map]; }\nuse(f(1));',
    realm: ['Map'],
  },
  {
    name: '... and a name this file binds twice names no one construct to ask about',
    code: 'function f(Map) { return [Map]; }\nfunction g(f) { f(globalThis.Map); }\nuse(f(1));',
    realm: ['Map'],
  },
  // an exported DESTRUCTURING declarator hands out the SLOTS its pattern names, never the value it
  // took them from - the same answer the specifier spelling of that export already gave
  {
    name: 'an exported destructure hands out its slots, not the value they came from',
    code: 'export const { k } = Map;',
    realm: [],
    homeOnly: ['Map'],
  },
  {
    name: '... and the specifier spelling of the same export agrees',
    code: 'const { k } = Map;\nexport { k };',
    realm: [],
    homeOnly: ['Map'],
  },
  {
    name: '... but the whole CONTAINER exported is handed out',
    code: 'export const box = Map;',
    realm: ['Map'],
  },
  {
    name: '... and a REST element reaches past the slots the pattern spells',
    code: 'export const { k, ...rest } = Map;',
    realm: ['Map'],
  },
  // a class hands out what it INHERITS along with what it declares: the base answers every static
  // read off the subclass name, and the reader need not be this file
  {
    name: 'a handed-out class hands out the base it extends',
    code: 'class C extends Map {}\nhand(C);',
    realm: ['Map'],
  },
  {
    name: '... and the base of a class that stays home does not leave with it',
    code: 'class C extends Map {}\nuse(new C());',
    realm: [],
    homeOnly: ['Map'],
  },
  // ... and the ways a value reaches a caller this file does not spell, or fails to
  {
    name: 'a JSX element hands its component to the renderer',
    code: 'use(<Map x={1} />);',
    plugins: ['jsx'],
    globalOnly: ['Map'],
  },
  {
    name: 'a JSX tag does not widen the constructor pure substitutes elsewhere',
    code: 'use(<Map />);\nuse(new Map());',
    plugins: ['jsx'],
    globalOnly: ['Map'],
  },
  {
    name: 'JSX name slots do not hand out same-named globals',
    code: 'use(<host Map="x" />, <ns.Map />, <Map.Provider />, <ns:Map />);\nuse(new Map());',
    plugins: ['jsx'],
    homeOnly: ['Map'],
  },
  {
    name: 'a JSX expression container does hand out its runtime value',
    code: 'use(<host value={Map} />);\nuse(new Map());',
    plugins: ['jsx'],
    realm: ['Map'],
    mintedToo: ['Map'],
  },
  {
    name: 'a local JSX component alias carries the constructor pure put into it',
    code: 'const Component = Map;\nuse(<Component />);',
    plugins: ['jsx'],
    realm: ['Map'],
    mintedToo: ['Map'],
  },
  {
    name: 'a later local JSX component still hands out its return value',
    code: 'use(<Map />);\nfunction Map() { return Promise; }',
    plugins: ['jsx'],
    realm: ['Promise'],
    mintedToo: ['Promise'],
  },
  {
    name: 'an unused tagged interpolation occupies its argument slot and stays home',
    code: 'function tag(strings, value) {}\ntag`${Map}`;\nuse(new Map());',
    homeOnly: ['Map'],
  },
  {
    name: 'a tag parameter before an unused interpolation does not consume it',
    code: 'function tag(strings, value) { return value; }\ntag`${0}${Map}`;\nuse(new Map());',
    homeOnly: ['Map'],
  },
  {
    name: 'a named tag member read keeps its known constructor local',
    code: 'function tag(strings, value) { return value.groupBy; }\ntag`${Map}`;',
    homeOnly: ['Map'],
  },
  {
    name: 'an inline tag member read keeps its known constructor local',
    code: '(function(strings, value) { return value.groupBy; })`${Map}`;',
    homeOnly: ['Map'],
  },
  {
    name: 'a named tag pattern attributes the supplied constructor static',
    code: 'function tag(strings, { groupBy }) { return groupBy; }\ntag`${Map}`;',
    homeOnly: ['Map'],
  },
  {
    name: 'an opaque tag still hands every interpolation out',
    code: 'tag`${Map}`;',
    realm: ['Map'],
    mintedToo: ['Map'],
  },
  {
    name: 'a tag accessing arguments can read the interpolation without a parameter',
    code: 'function tag(strings) { return arguments[1]; }\ntag`${Map}`;',
    realm: ['Map'],
    mintedToo: ['Map'],
  },
  {
    name: 'a shadowed tag cannot borrow an unrelated function body',
    code: 'function tag(strings, value) {}\nfunction invoke(tag) { tag`${Map}`; }',
    realm: ['Map'],
    mintedToo: ['Map'],
  },
  {
    name: 'a shadowed ordinary callee cannot borrow an unrelated function body',
    code: 'function drop(value) {}\nfunction invoke(drop) { drop(Map); }',
    realm: ['Map'],
    mintedToo: ['Map'],
  },
  {
    name: 'a tag outside the scope of a local function remains opaque',
    code: '{ function tag(strings, value) {} }\ntag`${Map}`;',
    realm: ['Map'],
    mintedToo: ['Map'],
  },
  {
    name: 'a later rest element retains an interpolation beyond the fixed parameters',
    code: 'function tag(strings, ...values) { hand(values); }\ntag`${0}${Map}`;',
    realm: ['Map'],
    mintedToo: ['Map'],
  },
  {
    name: 'a parameter default can hand out an interpolation the body never reads',
    code: 'function tag(strings, value, other = hand(value)) {}\ntag`${Map}`;',
    realm: ['Map'],
    mintedToo: ['Map'],
  },
  {
    name: 'a type-only this parameter does not shift tagged interpolation positions',
    code: 'function tag(this: void, strings, value) { return value.groupBy; }\ntag`${Map}`;',
    homeOnly: ['Map'],
  },
  {
    name: '... and `&&` hands its LEFT operand on only where that operand is falsy',
    code: 'export const v = Map && 1;',
    realm: [],
    homeOnly: ['Map'],
  },
  {
    name: '... a callee whose body never reads the parameter puts the value nowhere',
    code: 'function drop(x) { return 1; }\ndrop(Map);\nuse(new Map());',
    realm: [],
    homeOnly: ['Map'],
  },
  {
    name: '... and a parameter list too short to reach the position drops it too',
    code: 'const none = () => 1;\nnone(Map);\nuse(new Map());',
    realm: [],
    homeOnly: ['Map'],
  },
  {
    name: 'a write through a key this census cannot name lands in a slot, not outside',
    code: "const c = { d: 1 };\nconst dyn = 'd';\nc[dyn] = Map;\nuse(c.d);",
    realm: [],
    heldInSlot: ['Map'],
  },
  ...[
    ['conditional pattern alias in presence test', "let M; if (flag) ({ Map: M } = globalThis); 'groupBy' in M;", 'Map'],
    ['conditional pattern alias in parameter default', 'let P; if (flag) ({ Promise: P } = globalThis); function f({ try: t } = P) { return t; }', 'Promise'],
    ['conditional pattern alias with leaf default', 'let S; if (flag) ({ Symbol: S } = globalThis); const { iterator: value = null } = S;', 'Symbol'],
    ['captured selecting assignment with an intrinsic sibling', 'let name, groupBy; const value = ({ name, groupBy } = globalThis.zz || Map);', 'Map'],
    ['realm read in an earlier closure', 'function f() { return g.Promise.resolve(1); } var g = globalThis; f();', 'Promise'],
  ].map(([name, code, held]) => ({ name, code, heldInSlot: [held], withContainerCensus: true })),
  {
    name: 'a guarded realm result carries the constructor read by its outer member',
    code: 'function f(c) { if (c) { var g = globalThis; } g.Promise.allSettled([]); }',
    heldInSlot: ['Promise'],
    withContainerCensus: true,
  },
  {
    name: 'a replaced realm result carries its constructor through an identity guard',
    code: 'function f(src) { let g = globalThis; [g] = src; g.Map.groupBy([]); }',
    heldInSlot: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'the constructor obligation follows a later alias of a guarded realm',
    code: 'function f() { try { var g = globalThis; } finally {} const held = g; held.Promise.allSettled([]); }',
    heldInSlot: ['Promise'],
    withContainerCensus: true,
  },
  {
    name: 'an unconditional pattern alias keeps its named static narrow',
    code: 'const { Map: M } = globalThis; const { groupBy } = M;',
    homeOnly: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'an unchanged realm alias keeps its tracked constructor read narrow',
    code: 'const g = globalThis; g.Promise.allSettled([]);',
    homeOnly: ['Promise'],
    withContainerCensus: true,
  },
  {
    name: 'destructuring reads the static slots of a guarded constructor result',
    code: 'function f(src) { let g = globalThis; [g] = src; const { allSettled } = g.Promise; }',
    heldInSlot: ['Promise'],
    withContainerCensus: true,
  },
  {
    name: 'a custom receiver alternative does not erase the guarded realm constructor',
    code: 'function f(src) { let g = globalThis; [g] = src; const { allSettled } = g.Promise; return allSettled; } f([globalThis]); f([{ Promise: { allSettled: 0 } }]);',
    heldInSlot: ['Promise'],
    withContainerCensus: true,
  },
  {
    name: 'a nested constructor pattern reads statics from the guarded outer slot',
    code: 'function f(c) { if (c) { var g = globalThis; } const { Promise: { allSettled } } = g; }',
    heldInSlot: ['Promise'],
    withContainerCensus: true,
  },
  ...[
    ['direct reposition', 'const b = [Map]; b.reverse(); use(b[0].groupBy);'],
    ['named reposition', 'const b = [Map]; const method = "reverse"; b[method](); use(b[0].groupBy);'],
    ['computed write', 'const b = { k: Map }; b[key] = 1; use(b.k.groupBy);'],
    ['local wrapper after a slot write', 'const b = { k: Object }; const host = { b }; b.k = Map; use(host.b.k.groupBy);'],
  ].map(([name, code]) => ({ name, code, heldInSlot: ['Map'], withContainerCensus: true })),
  ...[
    ['exported wrapper after a slot write', 'const b = { k: Object }; export const host = { b }; b.k = Map;'],
    ['exported alias after a slot write', 'const b = { k: Object }; export const host = b; b.k = Map;'],
    ['transitive installed container escape', 'const a = {}; const b = {}; a.b = b; b.k = Map; hand(a);'],
    ['reassigned container key', 'const b = [Map]; let key = "reverse"; key = pick(); b[key]();'],
  ].map(([name, code]) => ({ name, code, realm: ['Map'], mintedToo: ['Map'], withContainerCensus: true })),
  ...[
    ['direct parameter overwrite', 'arg = 1;'],
    ['sequence parameter overwrite', '(effect(), arg = 1);'],
    ['immediate closure parameter overwrite', '(() => { arg = 1; })();'],
    ['member key parameter overwrite', 'sink[arg = 1] = 2;'],
    ['update key parameter overwrite', 'sink[arg = 1]++;'],
  ].map(([name, body]) => ({
    name,
    code: `use((arg => { ${ body } return arg; })(Map));`,
    homeOnly: ['Map'],
    withContainerCensus: true,
  })),
  ...[
    ['parameter read before overwrite', 'hand(arg); arg = 1;'],
    ['parameter read on overwrite right side', 'arg = hand(arg);'],
    ['conditional parameter overwrite', 'if (flag) arg = 1;'],
    ['default parameter overwrite', '({ x = (arg = 1) } = source);'],
    ['optional key parameter overwrite', 'source?.value[arg = 1];'],
    ['deferred parameter overwrite', 'const later = () => { arg = 1; };'],
    ['hoisted closure before overwrite', 'read(); arg = 1; function read() { hand(arg); }'],
    ['unreachable closure overwrite', '(() => { return; arg = 1; })();'],
  ].map(([name, body]) => ({
    name,
    code: `use((arg => { ${ body } return arg; })(Map));`,
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  })),
  ...[
    ['named parameter write', 'function install(ctor) { ctor.groupBy = patch; } install(Map);'],
    ['default parameter write', 'function install(ctor = Map) { ctor.groupBy = patch; } install();'],
    ['local method parameter write', 'const host = { install(ctor) { ctor.groupBy = patch; } }; host.install(Map);'],
    ['class parameter write', 'class Installer { constructor(ctor) { ctor.groupBy = patch; } } new Installer(Map);'],
    ['super parameter write', 'class Base { constructor(ctor) { ctor.groupBy = patch; } } class Derived extends Base { constructor() { super(Map); } } new Derived();'],
    ['tag parameter write', 'function install(strings, ctor) { ctor.groupBy = patch; } install`${Map}`;'],
    ['truthy parameter write', 'function install(ctor) { if (ctor) ctor.groupBy = patch; } install(Map);'],
    ['truthy tagged parameter write', 'function install(strings, ctor) { if (ctor) ctor.groupBy = patch; } install`${Map}`;'],
    ['named computed parameter write', 'function install(ctor) { ctor[(effect(), "groupBy")] = patch; } install(Map);'],
  ].map(([name, code]) => ({ name, code, heldInSlot: ['Map'], withContainerCensus: true })),
  ...[
    ['member read before parameter write', 'void ctor.groupBy; ctor.groupBy = patch;'],
    ['unknown parameter write key', 'ctor[key] = patch;'],
    ['parameter compound write', 'ctor.groupBy ||= patch;'],
    ['parameter update', 'ctor.groupBy++;'],
    ['returned parameter after write', 'ctor.groupBy = patch; return ctor;'],
    ['truthy parameter returned', 'if (ctor) return ctor;'],
  ].map(([name, body]) => ({
    name,
    code: `function install(ctor) { ${ body } } install(Map);`,
    heldInSlot: ['Map'],
    withContainerCensus: true,
  })),
  ...[
    ['parameter in write key effect', 'ctor[(hand(ctor), "groupBy")] = patch;'],
    ['parameter on write right side', 'ctor.groupBy = hand(ctor);'],
    ['truthy parameter handed out', 'if (ctor) hand(ctor);'],
    ['thrown parameter after write', 'ctor.groupBy = patch; throw ctor;'],
    ['stored parameter after write', 'ctor.groupBy = patch; sink.value = ctor;'],
    ['arguments after parameter write', 'ctor.groupBy = patch; hand(arguments);'],
    ['closure reads written parameter', 'ctor.groupBy = patch; hand(() => ctor);'],
  ].map(([name, body]) => ({
    name,
    code: `function install(ctor) { ${ body } } install(Map);`,
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  })),
  ...[
    ['replaced method', 'host.install = unknown;'],
    ['deleted method', 'delete host.install;'],
    ['optional deleted method', 'delete host?.install;'],
    ['updated method', 'host.install++;'],
    ['wrapped replaced method', '(host.install) = unknown;'],
    ['pattern replaced method', '({ install: host.install } = source);'],
    ['array replaced method', '[host.install] = source;'],
    ['for replaced method', 'for (host.install of source) {}'],
    ['released method container', 'hand(host);'],
    ['aliased method container', 'const alias = host; alias.install = unknown;'],
  ].map(([name, edit]) => ({
    name,
    code: `const host = { install(ctor) { ctor.groupBy = patch; } }; ${ edit } host.install(Map);`,
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  })),
  ...[
    ['method can replace itself through this', 'const host = { install(ctor) { ctor.groupBy = patch; this.install = unknown; } }; host.install(Map);'],
    ['other method can replace the callee', 'const host = { install(ctor) { ctor.groupBy = patch; },'
      + ' change() { this.install = unknown; } }; host.change(); host.install(Map);'],
    ['getter holds no fixed method', 'const host = { get install() { return ctor => { ctor.groupBy = patch; }; } }; host.install(Map);'],
    ['unknown method override key', 'const host = { install(ctor) { ctor.groupBy = patch; }, [key]: unknown }; host.install(Map);'],
    ['shadowed method owner', 'const host = { install(ctor) { ctor.groupBy = patch; } }; function call(host) { host.install(Map); } call(unknown);'],
    ['replaced super constructor', 'class Base { constructor(ctor) { ctor.groupBy = patch; } }'
      + ' class Derived extends Base { constructor() { super(Map); } } Object.setPrototypeOf(Derived, unknown); new Derived();'],
    ['later default reads written parameter', 'function install(ctor, other = hand(ctor)) { ctor.groupBy = patch; } install(Map);'],
    ['default arguments reads written parameter', 'function install(ctor = (hand(arguments), Map)) { ctor.groupBy = patch; } install();'],
  ].map(([name, code]) => ({ name, code, realm: ['Map'], mintedToo: ['Map'], withContainerCensus: true })),
  {
    name: 'an identity return with unrelated effects keeps the argument local',
    code: 'const ctor = (arg => { effect(); return arg; })(Map); use(ctor.groupBy);',
    homeOnly: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'an identity return with unrelated effects can still hand the argument out',
    code: 'hand((arg => { effect(); return arg; })(Map));',
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  },
  ...[
    ['first parameter', 'function pick(value, label) { effect(label); return value; }', 'pick(Map, 1)'],
    ['second parameter', 'function pick(label, value) { effect(label); return value; }', 'pick(1, Map)'],
    ['third parameter', 'function pick(a, b, value) { effect(a, b); return value; }', 'pick(1, 2, Map)'],
    ['expression arrow', 'const pick = (label, value) => value;', 'pick(1, Map)'],
    ['sequence return', 'const pick = (label, value) => (effect(label), value);', 'pick(1, Map)'],
    ['unrelated default', 'function pick(label, value, other = effect(label)) { return value; }', 'pick(1, Map)'],
    ['trailing rest', 'function pick(label, value, ...tail) { effect(label, tail); return value; }', 'pick(1, Map, 2)'],
    ['tag substitution', 'function pick(strings, value) { effect(strings); return value; }', 'pick`${Map}`'],
    ['erased this parameter', 'function pick(this: void, label, value) { effect(label); return value; }', 'pick(1, Map)', ['typescript']],
  ].flatMap(([name, declaration, call, plugins]) => [
    {
      name: `returned argument stays local: ${ name }`,
      code: `${ declaration } const ctor = ${ call }; use(ctor.groupBy);`,
      homeOnly: ['Map'],
      withContainerCensus: true,
      plugins,
    },
    {
      name: `returned argument escapes: ${ name }`,
      code: `${ declaration } hand(${ call });`,
      realm: ['Map'],
      mintedToo: ['Map'],
      withContainerCensus: true,
      plugins,
    },
  ]),
  ...[
    ['prefix reads parameter', 'function pick(label, value) { hand(value); return value; }', 'pick(1, Map)'],
    ['sequence reads parameter', 'const pick = (label, value) => (hand(value), value);', 'pick(1, Map)'],
    ['default reads parameter', 'function pick(label, value, other = hand(value)) { return value; }', 'pick(1, Map)'],
    ['default captures parameter', 'function pick(label, value, other = hand(() => value)) { return value; }', 'pick(1, Map)'],
    ['pattern key reads parameter', 'function pick(label, value, { [hand(value)]: other }) { return value; }', 'pick(1, Map, {})'],
    ['arguments read', 'function pick(label, value) { hand(arguments); return value; }', 'pick(1, Map)'],
    ['parameter reassignment reads old value', 'function pick(label, value) { value = hand(value); return value; }', 'pick(1, Map)'],
    ['spread shifts argument', 'function pick(label, value) { return value; }', 'pick(...items, Map)'],
    ['async return wraps value', 'async function pick(label, value) { return value; }', 'pick(1, Map)'],
    ['generator return defers value', 'function* pick(label, value) { return value; }', 'pick(1, Map)'],
  ].map(([name, declaration, call]) => ({
    name: `returned argument cannot narrow: ${ name }`,
    code: `${ declaration } const ctor = ${ call }; use(ctor.groupBy);`,
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  })),
  {
    name: 'overwriting a returned parameter discards its argument',
    code: 'function pick(label, value) { value = replacement; return value; } hand(pick(1, Map));',
    homeOnly: ['Map'],
    withContainerCensus: true,
  },
  // One synthesized source is queried both as an ordinary slot and through a guarded alias.
  // The first query must not suppress synthetic names needed by the other cache domain.
  ...[
    ['slot first', 'const box = { x: flag ? M : Math }; "groupBy" in box.x; let C = M; if (flag) C = Math; "groupBy" in C;'],
    ['alias first', 'let C = M; if (flag) C = Math; "groupBy" in C; const box = { x: flag ? M : Math }; "groupBy" in box.x;'],
  ].map(([order, reads]) => ({
    name: `synthetic receiver cache domains: ${ order }`,
    code: `const { Map: M } = globalThis; ${ reads }`,
    heldInSlot: ['Map'],
    withContainerCensus: true,
  })),
  {
    name: 'duplicate sloppy parameters do not prove which argument is returned',
    code: 'function pick(value, value) { return value; } const ctor = pick(Map, replacement); use(ctor.groupBy);',
    sourceType: 'script',
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'finite inline static keys need the family only for the retained pure argument',
    code: 'use((({ [flag ? "try" : "withResolvers"]: method }) => method)(Promise));',
    heldInSlot: ['Promise'],
    withContainerCensus: true,
  },
  ...[
    ['one unresolved key arm', 'use((({ [flag ? "try" : pick()]: method }) => method)(Promise));'],
    ['rest beside finite keys', 'use((({ [flag ? "try" : "withResolvers"]: method, ...rest }) => rest)(Promise));'],
    ['named callee with finite keys', 'function f({ [flag ? "try" : "withResolvers"]: method }) { return method; } use(f(Promise));'],
  ].map(([name, code]) => ({ name, code, realm: ['Promise'], mintedToo: ['Promise'], withContainerCensus: true })),
  {
    name: 'an exported subclass exposes its container-held base statics',
    code: 'const box = { Base: Map }; export class Derived extends box.Base {}',
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'an exported namespace-local name does not expose the same-spelled global',
    code: 'namespace N { export const Map = 1; } new Map();',
    homeOnly: ['Map'],
    withContainerCensus: true,
  },
  // a receiver invoker, the pure `reflect/apply` entry in any of its spellings and a tag are calls
  // of the function they invoke: the argument pairs with that function's parameter and takes the
  // disposition a plain call gives it
  ...[
    ['nested spread', 'pick(...[...[Map]])'],
    ['call with nested spread', 'pick.call(null, ...[...[Map]])'],
    ['apply with nested spread', 'pick.apply(null, [...[...[Map]]])'],
    ['bind with nested spread', 'pick.bind(null, ...[...[Map]])()'],
    ['call', 'pick.call(null, Map)'],
    ['apply', 'pick.apply(null, [Map])'],
    ['Reflect.apply', 'Reflect.apply(pick, null, [Map])'],
    ['bind invoked on the spot', 'pick.bind(null, Map)()'],
  ].flatMap(([name, call]) => [
    {
      name: `returned argument stays local through an invoker: ${ name }`,
      code: `function pick(value) { return value; } const ctor = ${ call }; use(ctor.groupBy);`,
      homeOnly: ['Map'],
      withContainerCensus: true,
    },
    {
      name: `returned argument escapes through an invoker: ${ name }`,
      code: `function pick(value) { return value; } hand(${ call });`,
      realm: ['Map'],
      mintedToo: ['Map'],
      withContainerCensus: true,
    },
    {
      name: `a parameter static read pairs through an invoker: ${ name }`,
      code: `function pick(value) { use(value.groupBy); } ${ call };`,
      homeOnly: ['Map'],
      withContainerCensus: true,
    },
  ]),
  ...[
    ['default import', 'import invoke from "@core-js/pure/actual/reflect/apply";', 'invoke'],
    ['require binding', 'const invoke = require("@core-js/pure/actual/reflect/apply");', 'invoke'],
    ['alias of the import', 'import invoke from "@core-js/pure/actual/reflect/apply"; const alias = invoke;', 'alias'],
    ['interop default slot', 'var invoke = _interopRequireDefault(require("@core-js/pure/actual/reflect/apply"));', '(0, invoke.default)'],
  ].map(([name, prefix, invoker]) => ({
    name: `the pure invoker is the invoker: ${ name }`,
    code: `${ prefix } function pick(value) { return value; } const ctor = ${ invoker }(pick, null, [Map]); use(ctor.groupBy);`,
    homeOnly: ['Map'],
    withContainerCensus: true,
  })),
  {
    name: 'the pure namespace binding invokes through its apply member',
    code: 'import Reflect from "@core-js/pure/actual/reflect"; function pick(value) { return value; }'
      + ' const ctor = Reflect.apply(pick, null, [Map]); use(ctor.groupBy);',
    homeOnly: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'a local function under the invoker name is not the invoker',
    code: 'import invoke from "@core-js/pure/actual/reflect/apply"; function pick(value) { return value; }'
      + ' { function invoke() { return {}; } use(invoke(pick, null, [Map]).groupBy); }',
    homeOnly: ['Map'],
    withContainerCensus: true,
  },
  {
    name: 'a parameter under the invoker name is an unknown callee',
    code: 'import invoke from "@core-js/pure/actual/reflect/apply"; function pick(value) { return value; }'
      + ' function run(invoke) { use(invoke(pick, null, [Map]).groupBy); }',
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  },
  // a callee that puts its parameter in a container it yields keeps the argument home per call,
  // by name and through an invoker alike, and only that parameter has to stay in its slot; a read
  // through the yielded container by a key the census cannot fold hands the container out
  ...[
    ['named callee', 'function box(v) { return [v]; }', 'box(Map)[0]'],
    ['object slot', 'function box(v) { return { held: v }; }', 'box(Map).held'],
    ['invoker spelling', 'function box(v) { return [v]; }', 'box.call(null, Map)[0]'],
    ['sibling parameter read elsewhere', 'function box(s, v) { effect(s); return [v]; }', 'box(1, Map)[0]'],
    ['tag', 'function box(s, v) { return [v]; }', 'box`${Map}`[0]'],
  ].map(([name, declaration, read]) => ({
    name: `yielded container keeps the argument home: ${ name }`,
    code: `${ declaration } use(${ read }.groupBy);`,
    homeOnly: ['Map'],
    withContainerCensus: true,
  })),
  {
    name: 'a yielded container stored in a binding keeps the argument home',
    code: 'function box(v) { return [v]; } const held = box(Map); use(held[0].groupBy);',
    homeOnly: ['Map'],
    withContainerCensus: true,
  },
  ...[
    ['the parameter is read beside its slot', 'function box(v) { effect(v); return [v]; } use(box(Map)[0].groupBy);'],
    ['the container is handed out', 'function box(v) { return [v]; } hand(box(Map));'],
    ['the stored container is handed out', 'function box(v) { return [v]; } const held = box(Map); hand(held);'],
  ].map(([name, code]) => ({ name, code, realm: ['Map'], mintedToo: ['Map'], withContainerCensus: true })),
  ...[
    ['unknown container key', 'const b = [Map]; use(b[key].groupBy);'],
    ['the yielded slot is read through an unfoldable key', 'function box(v) { return [v]; } use(box(Map)[k].groupBy);'],
    ['the stored slot is read through an unfoldable key', 'function box(v) { return [v]; } const held = box(Map); use(held[k].groupBy);'],
    ['a literal in place is read through an unfoldable key', 'use([Map][k].groupBy);'],
    ['a nested slot is read through an unfoldable key', 'const nested = { a: [Map] }; use(nested.a[k].groupBy);'],
  ].map(([name, code]) => ({ name, code, heldInSlot: ['Map'], withContainerCensus: true })),
  // an unfoldable key off the constructor ITSELF may read any of its statics: it answers for the
  // realm as its alias spelling does, and the minted binding owes the whole family
  {
    name: 'an unfoldable key off the realm constructor itself reads the whole family',
    code: 'use(Map[k]);',
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  },
  // ... and so does a pattern key the pairing cannot name, in every host a pattern reads through: it
  // selects the slot its member spelling reads, and answers the same - a key folding to several
  // statics is owed by the minted binding alone, and a container read through it hands its slots out
  ...[
    ['declarator', 'const { [k]: v } = Map; use(v);'],
    ['assignment', 'let v; ({ [k]: v } = Map); use(v);'],
    ['parameter default', 'function g({ [k]: v } = Map) { use(v); } g();'],
    ['for-of head', 'for (const { [k]: v } of [Map]) use(v);'],
    ['container slot', 'const { [k]: v } = { a: Map }; use(v.groupBy);'],
  ].map(([name, code]) => ({
    name: `an unfoldable pattern key reads what its member spelling reads: ${ name }`,
    code,
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  })),
  ...[
    ['member spelling', 'const k = flag ? "groupBy" : "keys"; use(Map[k]);'],
    ['declarator', 'const k = flag ? "groupBy" : "keys"; const { [k]: v } = Map; use(v);'],
  ].map(([name, code]) => ({
    name: `a key folding to several statics is owed by the minted binding: ${ name }`,
    code,
    heldInSlot: ['Map'],
    withContainerCensus: true,
  })),
  // ... and a member of an enum the file declares folds to its literal initializer, which the claims
  // name too: a key naming one static keeps the constructor home
  ...[
    ['member spelling', 'enum E { a = "groupBy" } use(Map[E.a]);'],
    ['declarator', 'enum E { a = "groupBy" } const { [E.a]: v } = Map; use(v);'],
  ].map(([name, code]) => ({
    name: `an enum member key names its initializer: ${ name }`,
    code,
    plugins: ['typescript'],
    homeOnly: ['Map'],
    withContainerCensus: true,
  })),
  {
    name: 'a key bound to a constant string folds',
    code: 'function box(v) { return [v]; } const k = "0"; use(box(Map)[k].groupBy);',
    homeOnly: ['Map'],
    withContainerCensus: true,
  },
  // a pattern over a NAMED call pairs through the callee's yielded literal, whichever census asks
  // first: a slot value handed out carries the callee-spelled constructor out, a static read off
  // it keeps the constructor home
  ...[
    ['a factory', 'const f = () => ({ a: Map }); const { a: A } = f(); hand(A);'],
    ['the array twin', 'const f = () => [Map]; const [A] = f(); hand(A);'],
    ['a parameter-filled slot', 'const f = x => ({ a: x }); const { a: A } = f(Map); hand(A);'],
    ['a block body', 'function f() { effect(); return { a: Map }; } const { a: A } = f(); hand(A);'],
  ].map(([name, code]) => ({
    name: `a slot of a named call handed out escapes the constructor it holds: ${ name }`,
    code,
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  })),
  {
    name: 'a static read off a slot of a named call keeps the constructor home',
    code: 'const f = () => ({ a: Map }); const { a: A } = f(); use(A.groupBy);',
    homeOnly: ['Map'],
    withContainerCensus: true,
  },
  // ... and a slot a parameter fills holds THIS call's argument, never every caller's: of two calls of
  // one factory, the slot one hands out carries its own argument out and the other stays home - in
  // every spelling of the call and of the literal, and through a chain that continues past a
  // zero-parameter callee to the call whose arguments fill the slot
  ...[
    ['direct', 'f(Map)', 'f(Set)'],
    ['call', 'f.call(null, Map)', 'f.call(null, Set)'],
    ['apply', 'f.apply(null, [Map])', 'f.apply(null, [Set])'],
    ['Reflect.apply', 'Reflect.apply(f, null, [Map])', 'Reflect.apply(f, null, [Set])'],
    ['bound invoker', 'f.bind(null, Map)()', 'f.bind(null, Set)()'],
    ['construction', 'new f(Map)', 'new f(Set)'],
    ['optional call', 'f?.(Map)', 'f?.(Set)'],
    ['awaited call', 'await f(Map)', 'await f(Set)'],
    ['inline spread', 'f(...[Map])', 'f(...[Set])'],
  ].map(([name, first, second]) => ({
    name: `a parameter-filled slot holds its own call's argument: ${ name }`,
    code: `function f(x) { return { a: x }; } const { a: m } = ${ first }; ${ second }; hand(m);`,
    realm: ['Map'],
    mintedToo: ['Map'],
    homeOnly: ['Set'],
    withContainerCensus: true,
  })),
  ...[
    ['tag', 'function f(s, x) { return { a: x }; }', 'const { a: m } = f`${Map}`; f`${Set}`;'],
    ['array literal', 'function f(x) { return [x]; }', 'const [m] = f(Map); f(Set);'],
    ['nested literal', 'function f(x) { return { k: { a: x } }; }', 'const { k: { a: m } } = f(Map); f(Set);'],
    ['second parameter', 'function f(y, x) { return { a: x }; }', 'const { a: m } = f(0, Map); f(0, Set);'],
    ['shorthand', 'function f(x) { return { x }; }', 'const { x: m } = f(Map); f(Set);'],
    ['a later key wins', 'function f(x, y) { return { a: x, a: y }; }', 'const { a: m } = f(Set, Map); f(Map, Set);'],
    ['pattern assignment', 'function f(x) { return { a: x }; }', 'let m; ({ a: m } = f(Map)); f(Set);'],
    ['nested pattern level', 'function f(x) { return { a: x }; }', 'const { k: { a: m } } = { k: f(Map) }; f(Set);'],
    ['member read', 'function f(x) { return { a: x }; }', 'const m = f(Map).a; f(Set);'],
    [
      'chain past a zero-parameter callee',
      'function inner(x) { return { a: x }; } function f() { return inner(Map); }',
      'const { a: m } = f(Set);',
    ],
    ['an argument handed straight back', 'const f = x => x;', 'const m = f({ a: Map }).a; f({ a: Set });'],
  ].map(([name, declaration, reads]) => ({
    name: `a parameter-filled slot holds its own call's argument: ${ name }`,
    code: `${ declaration } ${ reads } hand(m);`,
    realm: ['Map'],
    mintedToo: ['Map'],
    homeOnly: ['Set'],
    withContainerCensus: true,
  })),
  // a READ stepping through a call's result or a selection reads every value it may hold: a member
  // of a call - its literal slot, a parameter-filled one, a bound or aliased result, a nested slot,
  // a callee with several returns, an IIFE, an awaited call, an argument handed straight back - a
  // member of a selecting container, the realm arm of a selection, and a pattern over any of them at
  // any level. what the read lands on is handed out, and a slot holding no constructor hands nothing
  ...[
    ['member of a call, parameter slot', 'const f = x => ({ a: x, b: 1 }); hand(f(Map).a);'],
    ['member of a call, literal slot', 'const f = () => ({ a: Map }); hand(f().a);'],
    ['member of a bound call', 'const f = x => ({ a: x, b: 1 }); const o = f(Map); hand(o.a);'],
    ['member of an alias of a bound call', 'const f = x => ({ a: x, b: 1 }); const o = f(Map); const q = o; hand(q.a);'],
    ['computed member of a call', 'const f = x => ({ a: x, b: 1 }); hand(f(Map)["a"]);'],
    ['nested member of a call', 'const f = x => ({ k: { a: x } }); hand(f(Map).k.a);'],
    ['member of a call held in a slot', 'const f = x => ({ a: x, b: 1 }); const o = { k: f(Map) }; hand(o.k.a);'],
    ['member of a call with two returns', 'function f() { if (flag) return { a: Map }; return { a: Math }; } hand(f().a);'],
    ['member of an IIFE', 'hand((() => ({ a: Map }))().a);'],
    ['member of an awaited call', 'const f = x => ({ a: x, b: 1 }); hand((await f(Map)).a);'],
    ['member of an argument handed straight back', 'const id = x => x; hand(id({ a: Map }).a);'],
    ['member of a conditional container', 'const o = flag ? { a: Map } : { a: Math }; hand(o.a);'],
    ['member of a logical container', 'const o = flag || { a: Map }; hand(o.a);'],
    ['the realm arm of a selection beside a container slot', 'const o = flag ? globalThis : { Map: Set }; hand(o.Map);'],
    ['pattern over a call with two returns', 'function f() { if (flag) return { a: Map }; return { a: Math }; } const { a: A } = f(); hand(A);'],
    ['pattern over a call returning a selection', 'const f = () => flag ? { a: Map } : { a: Math }; const { a: A } = f(); hand(A);'],
    ['pattern over a conditional container', 'const { a: A } = flag ? { a: Map } : { a: Math }; hand(A);'],
    ['pattern over a logical container', 'const { a: A } = flag || { a: Map }; hand(A);'],
    ['nested pattern over a call', 'const f = x => ({ a: x, b: 1 }); const { k: { a: A } } = { k: f(Map) }; hand(A);'],
    ['nested pattern over an IIFE', 'const { k: { a: A } } = { k: (() => ({ a: Map }))() }; hand(A);'],
    ['nested pattern over a selection', 'const { k: { a: A } } = { k: flag ? { a: Map } : { a: Math } }; hand(A);'],
    ['nested array pattern over a call', 'const f = x => [x]; const [[A]] = [f(Map)]; hand(A);'],
    ['for-of head over a selecting element', 'for (const { a: A } of [flag ? { a: Map } : { a: Math }]) hand(A);'],
    ['parameter default over a selection', 'function g({ a: A } = flag ? { a: Map } : { a: Math }) { hand(A); } g();'],
  ].map(([name, code]) => ({
    name: `a read through a call or a selection hands out what it lands on: ${ name }`,
    code,
    realm: ['Map'],
    mintedToo: ['Map'],
    withContainerCensus: true,
  })),
  ...[
    ['member of a call, another slot', 'const f = x => ({ a: x, b: 1 }); hand(f(Map).b);'],
    ['member of a conditional container, a hole', 'const o = flag ? { a: Map } : { a: Math }; hand(o.b);'],
    ['pattern over a call, another slot', 'const f = x => ({ a: x, b: 1 }); const { b: B } = f(Map); hand(B);'],
    ['nested pattern over a call, another slot', 'const f = x => ({ a: x, b: 1 }); const { k: { b: B } } = { k: f(Map) }; hand(B);'],
    ['a static read through a call slot', 'const f = x => ({ a: x, b: 1 }); use(f(Map).a.groupBy);'],
  ].map(([name, code]) => ({
    name: `a read through a call or a selection hands out what it lands on: ${ name }`,
    code,
    homeOnly: ['Map'],
    withContainerCensus: true,
  })),
];

// the container census owns the second stamper, and the two bindings list it on OPPOSITE sides of
// this one - so every row runs under both orders and has to answer the same. an answer that moved
// with the order would leave one leg narrower than the other, a divergence no fixture set can hold
const REDUCER_ORDERS = {
  'mutation census first': () => [mutationShapesReducer(null), escapedCtorReferencesReducer()],
  'escape census first': () => [escapedCtorReferencesReducer(), mutationShapesReducer(null)],
};

for (const adapter of adapters) {
  for (const row of NAME_ROWS) {
    const orders = row.withContainerCensus
      ? Object.entries(REDUCER_ORDERS)
      : [['alone', () => [escapedCtorReferencesReducer()]]];
    for (const [order, build] of orders) {
      const label = `${ adapter.name }: names (${ order }) - ${ row.name }`;
      const program = adapter.parseAndScope(row.code, row.sourceType ?? 'module', row.plugins ?? []).node;
      const { escapedCtorNames } = collectFileCensus(program, build());
      checkTruthy(`${ label }: census ran`, !!escapedCtorNames);
      const { realm, heldInSlot, mintedToo, globalOnly, homeOnly, local } = row;
      if (realm) for (const name of realm) {
        check(`${ label }: '${ name }' answers for the realm`, escapedCtorNames.has(name), true);
      }
      // the flavor split: a constructor STORED in a container this file keeps is no hand-out, and
      // only the flavor minting a binding for it owes the family
      if (heldInSlot) for (const name of heldInSlot) {
        check(`${ label }: '${ name }' hands nothing out`, escapedCtorNames.has(name), false);
        check(`${ label }: '${ name }' is still owed by a minted binding`, escapedCtorNames.has(name, true), true);
      }
      // ... and the counterpart assertion, for a row whose point is that the MINTED binding is what
      // leaves: `realm` alone cannot say it, since the global-only half answers that same ask
      if (mintedToo) for (const name of mintedToo) {
        check(`${ label }: '${ name }' is owed by a minted binding too`, escapedCtorNames.has(name, true), true);
      }
      // ... and the half only usage-GLOBAL owes: a binding this census cannot enumerate MIGHT hold
      // the realm's constructor, and the flavor patching the one slot every read lands on covers a
      // caller's value too. the minted-binding flavor does not - it substitutes only where the realm
      // is proven, and a value a caller supplies is never the binding this pass wrote
      if (globalOnly) for (const name of globalOnly) {
        check(`${ label }: '${ name }' is owed by the patched global slot`, escapedCtorNames.has(name), true);
        check(`${ label }: '${ name }' is not owed by a minted binding`, escapedCtorNames.has(name, true), false);
      }
      // ... and a reference NO walk here reaches: neither flavor owes it, and the container half is
      // silent about it too - the row asserts the absence, never a leaf the census merely reclassified
      if (homeOnly) for (const name of homeOnly) {
        check(`${ label }: '${ name }' hands nothing out`, escapedCtorNames.has(name), false);
        check(`${ label }: '${ name }' is owed by no flavor`, escapedCtorNames.has(name, true), false);
      }
      if (local) for (const name of local) {
        check(`${ label }: '${ name }' answers for the file's own binding`, escapedCtorNames.has(name), false);
        check(`${ label }: '${ name }' is owed by no flavor`, escapedCtorNames.has(name, true), false);
        // the CONTAINER half indexes what the FILE bound and takes every escaping leaf, so the narrow
        // above must not have pruned the walk that feeds it
        check(`${ label }: '${ name }' still counted as an escaped container`, ESCAPED_CONTAINER_NAMES.get(program).has(name), true);
      }
    }
  }
}

// A selection or a call handing its argument straight back, reached through a long alias chain, is
// read off a stack, never by one recursion per level: generated code chains such values far deeper
// than the call stack reaches - a member read and a pattern over the chain's end alike.
for (const adapter of adapters) for (const [name, step, read] of [
  ['chained selections', i => `c${ i } ? x${ i } : x${ i }`, last => `hand(${ last }.a);`],
  ['chained passthrough calls read by a member', i => `id(x${ i })`, last => `hand(${ last }.a);`],
  ['chained passthrough calls read by a pattern', i => `id(x${ i })`, last => `const { a: A } = ${ last }; hand(A);`],
]) {
  const depth = 5000;
  const chain = Array.from({ length: depth }, (_, i) => `const x${ i + 1 } = ${ step(i) };`).join('\n');
  const program = adapter.parseAndScope(`const id = v => v; const x0 = { a: Map };\n${ chain }\n${ read(`x${ depth }`) }`).node;
  const { escapedCtorNames } = collectFileCensus(program, [escapedCtorReferencesReducer(), mutationShapesReducer(null)]);
  check(`${ adapter.name }: a slot read through ${ depth } ${ name } is handed out`, escapedCtorNames.has('Map', true), true);
}

// Inert carrier slots need no escape bookkeeping. Count allocations, not elapsed time, with
// parsing outside the measurement. Direct leaves, queued local returns and nested forwarding
// calls must still expose the constructor without allocating a Set for every inert slot.
const NativeSet = globalThis.Set;
for (const adapter of adapters) {
  for (const terminal of ['Map', 'globalThis.Map', 'getMap()', 'identity(identity(Map))']) {
    const counts = [];
    for (const width of [0, 256]) {
      const source = `function getMap() { return Map; }
        function identity(value) { return value; }
        hand([${ '0,'.repeat(width) }${ terminal }]);`;
      const program = adapter.parseAndScope(source).node;
      let allocations = 0;
      globalThis.Set = class extends NativeSet {
        constructor(...args) {
          super(...args);
          allocations++;
        }
      };
      let answer;
      try {
        answer = collectFileCensus(program, [escapedCtorReferencesReducer()]);
      } finally {
        globalThis.Set = NativeSet;
      }
      const label = `${ adapter.name }: ${ terminal } with ${ width } inert slots`;
      check(`${ label }: global escape preserved`, answer.escapedCtorNames.has('Map'), true);
      check(`${ label }: pure escape preserved`, answer.escapedCtorNames.has('Map', true), true);
      counts.push(allocations);
    }
    check(`${ adapter.name }: ${ terminal } needs no additional Sets for inert slots`, counts[1], counts[0]);
  }
}

// A local call resolves its declaration once before selecting the callable's recorded value.
// Count scope-chain queries, including module bindings whose owner is null, as call sites grow.
for (const adapter of adapters) for (const declaration of ['function', 'var']) for (const nested of [false, true]) {
  const counts = [];
  for (const calls of [1, 16]) {
    const define = declaration === 'function' ? 'function selected(C) { return C; }' : 'var selected = function(C) { return C; };';
    const body = `${ define } ${ 'hand(selected(Map));'.repeat(calls) }`;
    const program = adapter.parseAndScope(nested ? `function run() { ${ body } } run();` : body).node;
    const reducer = escapedCtorReferencesReducer();
    let finalizing = false;
    let references = 0;
    let scopeReads = 0;
    const { escapedCtorNames } = collectFileCensus(program, [{
      visit(node, frame) {
        if (node.name === 'selected' && frame.parentNode?.type === 'CallExpression' && frame.parentNode.callee === node) {
          references++;
          const scopes = new Proxy(frame.scopes, {
            get(target, key, receiver) {
              if (finalizing && key === 'length') scopeReads++;
              return Reflect.get(target, key, receiver);
            },
          });
          reducer.visit(node, { ...frame, scopes });
        } else reducer.visit(node, frame);
      },
      result() {
        finalizing = true;
        return reducer.result();
      },
    }]);
    const label = `${ adapter.name }: ${ declaration } ${ nested ? 'nested' : 'module' } callee with ${ calls } calls`;
    check(`${ label } counts every callee`, references, calls);
    checkTruthy(`${ label } observes scope queries`, scopeReads > 0);
    check(`${ label } preserves the returned constructor escape`, escapedCtorNames.has('Map', true), true);
    counts.push(scopeReads);
  }
  checkTruthy(
    `${ adapter.name }: ${ declaration } ${ nested ? 'nested' : 'module' } callees reuse their resolved owners`,
    counts[1] - counts[0] <= 2 * (16 - 1),
    `${ counts[0] } -> ${ counts[1] } scope queries`,
  );
}

// Resolving a local method only needs the scopes of names that can open its owner.
// Unrelated references still go through the ordinary census walk. Count reads of their scope
// chains and identity checks during finalization, for an actual method and a call with no candidate.
for (const adapter of adapters) {
  const nameReads = [];
  for (const [call, handsOutMap] of [
    ['const box = 1; box.missing();', false],
    ['const box = { make() { return Map; } }; hand(box.make());', true],
  ]) {
    const program = adapter.parseAndScope(`function run(other) { ${ 'other;'.repeat(32) } ${ call } } run(0);`).node;
    const reducer = escapedCtorReferencesReducer();
    let finalizing = false;
    let references = 0;
    let scopeReads = 0;
    let reads = 0;
    const unrelated = new WeakSet();
    let firstReference;
    let identityChecks = 0;
    let counterControl = 0;
    const { escapedCtorNames } = collectFileCensus(program, [{
      visit(node, frame) {
        if (node.name === 'other' && frame.parentNode?.type === 'ExpressionStatement') {
          references++;
          unrelated.add(node);
          firstReference ??= node;
          Object.defineProperty(node, 'name', {
            get() {
              if (finalizing) reads++;
              return 'other';
            },
          });
          const scopes = new Proxy(frame.scopes, {
            get(target, key, receiver) {
              if (finalizing && key === 'length') scopeReads++;
              return Reflect.get(target, key, receiver);
            },
          });
          reducer.visit(node, { ...frame, scopes });
        } else reducer.visit(node, frame);
      },
      result() {
        finalizing = true;
        const { has } = NativeSet.prototype;
        NativeSet.prototype.has = function (value) {
          if (unrelated.has(value)) identityChecks++;
          return has.call(this, value);
        };
        try {
          new NativeSet([firstReference]).has(firstReference);
          counterControl = identityChecks;
          identityChecks = 0;
          return reducer.result();
        } finally {
          NativeSet.prototype.has = has;
        }
      },
    }]);
    nameReads.push(reads);
    const label = `${ adapter.name }: ${ call }`;
    check(`${ label } counts all unrelated references`, references, 32);
    check(`${ label } observes identity checks`, counterControl, 1);
    check(`${ label } checks the repeated unrelated name only once`, identityChecks, 1);
    check(`${ label } leaves unrelated scopes unread`, scopeReads, 0);
    check(`${ label } reports the constructor returned by the method`, escapedCtorNames.has('Map', true), handsOutMap);
  }
  check(`${ adapter.name }: resolving a method does not rescan unrelated names`, nameReads[1], nameReads[0]);
}

// Both literals need the prototype check. Only the closed owner needs its method slots
// inspected for writes through this. Neither decision needs the contents of the padding.
for (const adapter of adapters) for (const open of [false, true]) {
  const program = adapter.parseAndScope(`function run() {
    const box = { take(x) { return x; }, padding: [19] };
    ${ open ? 'hand(box);' : '' } hand(box.take(Map));
  } run();`).node;
  const reducer = escapedCtorReferencesReducer();
  const literal = findNode(program, node => node.type === 'ObjectExpression');
  const array = findNode(program, node => node.type === 'ArrayExpression');
  let slotScans = 0;
  let paddingInspections = 0;
  let finalizing = false;
  literal.properties = new Proxy(literal.properties, {
    get(target, key, receiver) {
      if (finalizing && key === Symbol.iterator) slotScans++;
      return Reflect.get(target, key, receiver);
    },
  });
  array.elements[0] = new Proxy(array.elements[0], {
    ownKeys(target) {
      if (finalizing) paddingInspections++;
      return Reflect.ownKeys(target);
    },
  });
  collectFileCensus(program, [{
    visit: reducer.visit,
    result() {
      finalizing = true;
      return reducer.result();
    },
  }]);
  check(`${ adapter.name }: inspect the method slots only for a closed owner (${ open })`, slotScans, open ? 1 : 2);
  check(`${ adapter.name }: leave inert slot contents unread (${ open })`, paddingInspections, 0);
}

// A bound receiver can leave the file through the callee. A static that ignores this
// keeps that receiver private, while subsequent bound arguments still reach the callee.
for (const adapter of adapters) for (const [code, handsOut] of [
  ['const bound = brand.bind(RangeError); export { bound };', false],
  ['const bound = group.bind(RangeError); export { bound };', false],
  ['const bound = ctor.bind(RangeError); export { bound };', true],
  ['const bound = foreign.bind(RangeError); export { bound };', true],
  ['const bound = Array.from.bind(RangeError); export { bound };', true],
  ['const bound = fromArray.bind(RangeError); export { bound };', true],
  ['const bound = brand.bind(null, RangeError); export { bound };', true],
  ['const bound = brand.bind(RangeError, RangeError); export { bound };', true],
  ['brand.bind(RangeError); foreign(RangeError);', true],
]) {
  const program = adapter.parseAndScope(`
    import brand from '@core-js/pure/actual/range-error/is-error';
    import group from '@core-js/pure/actual/map/group-by';
    import ctor from '@core-js/pure/actual/map/constructor';
    import fromArray from '@core-js/pure/actual/array/from';
    ${ code }
  `).node;
  const { escapedCtorNames } = collectFileCensus(program, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
  check(`${ adapter.name }: bound receiver handout: ${ code }`, escapedCtorNames.handsOut('RangeError'), handsOut);
}

// A returned-container proof belongs to the callee for this census, including a
// rejection. More calls must not repeat a walk of the same immutable body.
for (const adapter of adapters) {
  for (const [returned, escaped] of [
    ['return { M: value };', false],
    ['if (flag) return { M: value }; return { M: value };', true],
  ]) {
    const counts = [];
    for (const calls of [1, 64]) {
      const source = `function pack(value) { padding; ${ returned } }\n${ 'pack(Map).M.groupBy([], x => x);\n'.repeat(calls) }`;
      const program = adapter.parseAndScope(source).node;
      const padding = findNode(program, node => node.type === 'Identifier' && node.name === 'padding');
      let reads = 0;
      Object.defineProperty(padding, 'type', { configurable: true, get() {
        reads++;
        return 'Identifier';
      } });
      const answer = collectFileCensus(program, [escapedCtorReferencesReducer()]);
      const label = `${ adapter.name }: ${ returned } with ${ calls } calls`;
      check(`${ label }: global escape`, answer.escapedCtorNames.has('Map'), false);
      check(`${ label }: pure escape`, answer.escapedCtorNames.has('Map', true), escaped);
      checkTruthy(`${ label }: body counter is live`, reads > 0);
      counts.push(reads);
    }
    check(`${ adapter.name }: ${ returned } body walks stay constant`, counts[1], counts[0]);
  }
}

// Losing a return-value proof does not itself hand the argument out. The same binding graph
// must still find real handouts through body reads, returned containers and method aliases.
for (const adapter of adapters) for (const [name, code, names, escapes] of [
  ['nested spread static extraction', 'const entries = (({ entries: read }) => read)(...[...[Object]]); export { entries };', ['Object'], false],
  ['nested spread returned argument', 'function id(value) { return value; } hand(id(...[...[Object]]));', ['Object'], true],
  ['nested spread arguments handout', 'function read({ entries }) { hand(arguments); return entries; } read(...[...[Object]]);', ['Object'], true],
  ['unknown spread before static', 'function read({ entries }) { return entries; } read(...unknown, ...[Object]);', ['Object'], true],
  ['hole before static', 'function read(ignored, { entries }) { return entries; } read(...[...[, Object]]);', ['Object'], false],
  ['nested parameter write', 'const source = [{ value: Array }]; function install([box]) { box.value = {}; } install(source);', ['Array'], false],
  ['parameter default rebind', 'function select(value, other = (value = Array)) { return value; } select(Promise).of(1);', ['Array', 'Promise'], false],
  ['written return', 'function select(box, value) { box.value = value; return box; } select({ value: Array }, Promise).value.withResolvers();', ['Array', 'Promise'], false],
  ['written return handed out', 'function select(box, value) { box.value = value; return box; } hand(select({ value: Array }, Promise));', ['Array', 'Promise'], true],
  ['nested member read', 'function read(box) { return box.value.of(1); } read({ value: Array });', ['Array'], false],
  ['nested member handed out', 'function read(box) { hand(box.value); } read({ value: Array });', ['Array'], true],
  ['method caller', 'const box = { read({ of }) { return of(1); } }; box.read(Array);', ['Array'], false],
  ['method alias chain', 'const box = { read({ of }) { return of(1); } }; const first = box.read; const second = first; second(Array);', ['Array'], false],
  ['method alias export', 'const box = { read({ of }) { return of(1); } }; export const read = box.read; read(Array);', ['Array'], true],
  ['method read outside calls', 'const box = { read({ of }) { return of(1); } }; const read = box.read; hand(box.read); read(Array);', ['Array'], true],
  ['unknown method selection', 'const box = { read({ of }) { return of(1); } }; hand(box[key]); box.read(Array);', ['Array'], true],
  ['method replaced through owner alias', 'const box = { read({ of }) { return of(1); } }; const owner = box; owner.read = unknown; box.read(Array);', ['Array'], true],
  ['rest nested array', 'function read([{ from, ...rest }]) { return [from([1]), rest]; } read([Array]);', ['Array'], false],
  ['rest aliased array', 'const source = [Array]; function read([{ from, ...rest }]) { return rest; } hand(read(source));', ['Array'], false],
  ['rest custom source', 'function read({ of, ...rest }) { return rest; } hand(read({ value: Promise }));', ['Promise'], true],
  ['rest arguments handout', 'function read({ from, ...rest }) { return arguments[0]; } hand(read(Array));', ['Array'], true],
  ['rest open callee', 'export function read({ from, ...rest }) { return rest; } read(Array);', ['Array'], true],
  ['rest shifted array', 'function read([{ from, ...rest }]) { return rest; } hand(read([...unknown, Array]));', ['Array'], true],
  ['opaque selection handout', 'hand([Array][key]);', ['Array'], true],
  ['opaque call result', 'const box = [Array]; hand(box[key]());', ['Array'], true],
  ['opaque nested property handout', 'hand([{ groupBy: Array }][key].groupBy);', ['Array'], true],
  ['opaque alias property handout', 'const value = [{ ns: Promise }][key]; hand(value.ns);', ['Promise'], true],
  ['opaque source slot written', 'const box = [Object]; box[0] = { groupBy: Array }; hand(box[key].groupBy);', ['Array'], true],
  ['opaque alias slot written', 'const source = [Object]; const alias = source; alias[0] = { groupBy: Object }; hand(source[key].groupBy);', ['Object'], true],
  ['opaque nested slot written', 'const source = { a: [Object] }; source.a[0] = { groupBy: Object }; hand(source.a[key].groupBy);', ['Object'], true],
  ['opaque static key', 'const box = [Array]; hand(box[key][other]);', ['Array'], true],
  ['default handout', 'function select(value, other = hand(value)) { return value; } select(Array).of(1);', ['Array'], true],
  ['unknown selected key', 'function read({ [key]: value }) { return value; } read(Array);', ['Array'], true],
  ['rest receiver', 'function read({ of, ...rest }) { return rest; } hand(read(Array));', ['Array'], false],
  ['concatenated static key', "(() => Array)()['fr' + 'om']([1]);", ['Array'], false],
  ['template static key', "(() => Array)()[`fr${'om'}`]([1]);", ['Array'], false],
  ['effectful static key', "(() => Array)()[(effect(), 'fr' + 'om')]([1]);", ['Array'], false],
  ['unknown static key', "(() => Array)()['fr' + key]([1]);", ['Array'], true],
]) {
  for (const [order, reducers] of Object.entries(REDUCER_ORDERS)) {
    const program = adapter.parseAndScope(code).node;
    const { escapedCtorNames } = collectFileCensus(program, reducers());
    for (const ctor of names) check(`${ adapter.name }: closed-call boundary: ${ name }: ${ order }: ${ ctor }`, escapedCtorNames.has(ctor), escapes);
  }
}

// A census can enumerate more values than the claim resolver follows. Retained static reads
// still need the namespace; the last supported read remains narrow.
for (const parser of adapters) for (const order of [false, true]) {
  for (const kind of ['writes', 'depth']) for (const count of [63, 64, 65, 66]) for (const alias of [false, true]) {
    const setup = kind === 'writes' ? `let C = Map; ${ 'C = Map;'.repeat(count) }`
      : `const box = ${ '{ a: '.repeat(count) }Map${ ' }'.repeat(count) };`;
    const receiver = kind === 'writes' ? 'C' : `box${ '.a'.repeat(count) }`;
    const source = `function run() { ${ setup } ${ alias ? `const held = ${ receiver };` : '' }
      return (effect(), ${ alias ? 'held' : receiver }).groupBy([3], value => value); } run();`;
    const program = parser.parseAndScope(source).node;
    const reducers = [escapedCtorReferencesReducer(), mutationShapesReducer()];
    const answer = collectFileCensus(program, order ? reducers.reverse() : reducers);
    const label = `${ parser.name }/${ order }/${ kind }/${ count }/${ alias }`;
    check(`${ label }: namespace for an unserved read`, answer.escapedCtorNames.has('Map', true), count > 64);
    check(`${ label }: no actual handout`, answer.escapedCtorNames.has('Map'), false);
    const read = findNode(program, node => node.property?.name === 'groupBy');
    check(
      `${ label }: global has a per-key candidate`,
      JSON.stringify([...CENSUS_STATIC_RECEIVERS.get(program)(read.object, true)]),
      count >= (kind === 'depth' ? 64 : 65) ? '["Map"]' : '[]',
    );
    check(`${ label }: pure does not bypass the claim ceiling`, JSON.stringify([...CENSUS_STATIC_RECEIVERS.get(program)(read.object)]), '[]');
    check(`${ label }: querying candidates does not hand out the constructor`, answer.escapedCtorNames.has('Map'), false);
  }
  for (const body of [
    `let C = Map; function other() { let C; ${ 'C = Map;'.repeat(65) } } C.groupBy([3], value => value);`,
    `let C = Map; function other() { let C = 0; ${ 'C++;'.repeat(65) } } C.groupBy([3], value => value);`,
    `let C = Map; ${ 'C = Map;'.repeat(65) } C.name;`,
    `const box = ${ '{ a: '.repeat(65) }Map${ ' }'.repeat(65) }; box${ '.a'.repeat(65) }.name;`,
  ]) {
    const program = parser.parseAndScope(`function run() { ${ body } } run();`).node;
    const reducers = [escapedCtorReferencesReducer(), mutationShapesReducer()];
    const answer = collectFileCensus(program, order ? reducers.reverse() : reducers);
    check(`${ parser.name }/${ order }: unrelated writes or intrinsic reads stay narrow/${ body }`, answer.escapedCtorNames.has('Map', true), false);
  }
}

// Pattern keys share their source node, but every key contributes its own possible families.
// Querying the union must neither mutate the per-key answer nor publish an actual handout.
for (const parser of adapters) for (const order of [false, true]) for (const reversed of [false, true]) {
  const source = `function run(flag) { let C; ${ 'C = flag ? Map : Promise;'.repeat(65) }
    const { ${ reversed ? 'withResolvers, groupBy' : 'groupBy, withResolvers' } } = C;
    return [typeof groupBy, typeof withResolvers]; } run(true);`;
  const program = parser.parseAndScope(source).node;
  const reducers = [escapedCtorReferencesReducer(), mutationShapesReducer()];
  const answer = collectFileCensus(program, order ? reducers.reverse() : reducers);
  const pattern = findNode(program, node => node.type === 'VariableDeclarator' && node.id.type === 'ObjectPattern');
  const query = CENSUS_STATIC_RECEIVERS.get(program);
  const label = `${ parser.name }/${ order }/${ reversed }: shared pattern receiver`;
  for (const repeat of [0, 1]) {
    check(`${ label }/${ repeat }: candidate union`, JSON.stringify([...query(pattern.init, true)].sort()), '["Map","Promise"]');
    check(`${ label }/${ repeat }: pure query stays separate`, JSON.stringify([...query(pattern.init)]), '[]');
    for (const name of ['Map', 'Promise']) {
      check(`${ label }/${ repeat }: ${ name } namespace`, answer.escapedCtorNames.has(name, true), true);
      check(`${ label }/${ repeat }: ${ name } does not escape`, answer.escapedCtorNames.has(name), false);
    }
  }
}

// Recollecting the same Program replaces its registration token and all derived query state.
// A retained answer from the previous tree must not survive the return below the ceiling.
for (const parser of adapters) {
  const program = parser.parseAndScope('function run() {} run();').node;
  for (const count of [64, 65, 64]) {
    const source = `function run() { let C = Map; ${ 'C = Map;'.repeat(count) } return C.groupBy([3], value => value); } run();`;
    program.body = parser.parseAndScope(source).node.body;
    const answer = collectFileCensus(program, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
    check(`${ parser.name }: recollected program/${ count }`, answer.escapedCtorNames.has('Map', true), count > 64);
    const read = findNode(program, node => node.property?.name === 'groupBy');
    const candidates = [...CENSUS_STATIC_RECEIVERS.get(program)(read.object, true)];
    check(`${ parser.name }: recollected receiver/${ count }`, JSON.stringify(candidates), count > 64 ? '["Map"]' : '[]');
  }
}

// Repeating object rest over one deep selection must not rewalk every arm for every pattern.
for (const parser of adapters) {
  const counts = [];
  for (const size of [24, 48]) {
    const source = ['const v0 = { C: Map };'];
    for (let i = 0; i < size; i++) source.push(`const v${ i + 1 } = flag ? v${ i } : v${ i };`);
    for (let i = 0; i < size; i++) source.push(`const { C: c${ i }, ...r${ i } } = v${ size };`);
    const program = parser.parseAndScope(source.join('\n')).node;
    let visits = 0;
    for (const statement of program.body.slice(1, size + 1)) {
      const selection = statement.declarations[0].init;
      const arm = selection.consequent;
      Object.defineProperty(selection, 'consequent', {
        get() {
          visits++;
          return arm;
        },
      });
    }
    collectFileCensus(program, [mutationShapesReducer(), escapedCtorReferencesReducer()]);
    counts.push(visits);
  }
  checkTruthy(`${ parser.name }: object rest visits scale with the number of patterns`, counts[0] > 0 && counts[1] <= counts[0] * 2.25);
}

// A borrowed installer writes to the receiver supplied by the invoker. Reading its method,
// invoking it on a different object or invoking it after the writer does not reach the call.
for (const [name, invoke, run, expected] of [
  ['call', 'w.install.call(w)', 'w.run(Object)', true],
  ['apply', 'w.install.apply(w, [])', 'w.run(Object)', true],
  ['Reflect.apply', 'Reflect.apply(w.install, w, [])', 'w.run(Object)', true],
  ['saved method', 'const f = w.install; f.call(w)', 'w.run(Object)', true],
  ['foreign receiver', 'w.install.call(other)', 'other.run(Object)', true],
  ['unmodified donor', 'w.install.call(other)', 'w.run(Object)', false],
  ['unused method', 'void w.install', 'w.run(Object)', false],
  ['independent method', 'w.install.call(w)', 'w.skip(Object)', false],
  ['dead installer', 'if (false) w.install.call(w)', 'w.run(Object)', false],
  ['conditional installer', 'if (flag) w.install.call(w)', 'w.run(Object)', true],
  ['short-circuited installer', 'true || w.install.call(w)', 'w.run(Object)', false],
  ['live short circuit', 'false || w.install.call(w)', 'w.run(Object)', true],
  ['own invoker', 'w.install.call = () => {}; w.install.call(w)', 'w.run(Object)', false],
  ['empty statement after writing call', 'w.install.call = () => {};; w.install.call(w)', 'w.run(Object)', false],
  ['empty statement inside call', 'w.install.call = () => {;}; w.install.call(w)', 'w.run(Object)', false],
  ['directive inside call', 'w.install.call = () => { "use strict"; }; w.install.call(w)', 'w.run(Object)', false],
  ['constant invoker', 'w.install.call = () => 1; w.install.call(w)', 'w.run(Object)', false],
  ['inert return', 'w.install.call = () => { return 7; }; w.install.call(w)', 'w.run(Object)', false],
  ['forwarding return', 'w.install.call = () => { return w.install.apply(w); }; w.install.call(w)', 'w.run(Object)', true],
  ['inert statements around the write', 'void 0; w.install.apply = () => {}; void 0; w.install.apply(w, [])', 'w.run(Object)', false],
  ['effectful void after the write', 'w.install.call = () => {}; void (delete w.install.call); w.install.call(w)', 'w.run(Object)', true],
  ['restored invoker', 'w.install.call = () => {}; delete w.install.call; w.install.call(w)', 'w.run(Object)', true],
  ['later installer', 'w.run(Object)', 'w.install.call(w)', false],
]) for (const parser of adapters) {
  const program = parser.parseAndScope(`const other = { run() {} };
    const w = { run() {}, skip() {}, install() { this.run = C => { C.groupBy = () => 7; }; } };
    ${ invoke }; ${ run }; Object.groupBy([3], String);`).node;
  const census = collectFileCensus(program, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
  const target = findNode(program, node => node.type === 'AssignmentExpression' && node.left.property?.name === 'groupBy').left.object;
  check(`${ parser.name }: ${ name } can install a static`, !!census.possibleStaticTargets?.get(target)?.has('Object'), expected);
}

for (const [name, writer, value, family, expected] of [
  ['class method', 'class W { static put(C) { C.groupBy = patch; } static swap() { this.put = () => 0; } }', 'Object', 'Object', true],
  ['default and alias', 'const W = { put(C = {}) { const X = C; X.groupBy = patch; }, swap() { this.put = () => 0; } };', 'Object', 'Object', true],
  ['shadowed parameter', 'const W = { put(C) { { const C = {}; C.groupBy = patch; } }, swap() { this.put = () => 0; } };', 'Object', 'Object', false],
  ['pure constructor', 'const W = { put(C) { C.groupBy = patch; }, swap() { this.put = () => 0; } };', 'Map', 'Map', true],
  ['constructor alias', 'const M = Map; const W = { put(C) { C.groupBy = patch; }, swap() { this.put = () => 0; } };', 'M', 'Map', true],
  ['shadowed constructor', 'const M = {}; const W = { put(C) { C.groupBy = patch; }, swap() { this.put = () => 0; } };', 'M', 'Map', false],
  ['pure import', 'import M from "@core-js/pure/actual/map"; const W = { put(C) { C.groupBy = patch; }, swap() { this.put = () => 0; } };', 'M', 'Map', false],
]) for (const parser of adapters) {
  const program = parser.parseAndScope(`${ writer } if (flag) W.swap(); W.put(${ value });`).node;
  const census = collectFileCensus(program, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
  const target = findNode(program, node => node.type === 'AssignmentExpression' && node.left.property?.name === 'groupBy').left.object;
  check(`${ parser.name }: replaceable ${ name } can write ${ family }`, !!census.possibleStaticTargets?.get(target)?.has(family), expected);
}

// Inline functions and other invoked spellings share the same completed call scan.
for (const parser of adapters) for (const inline of [0, 16, 32]) {
  const program = parser.parseAndScope(`sink(0);
${ '((value) => value)(Map);'.repeat(inline) }`).node;
  const first = program.body[0].expression;
  const last = program.body.at(-1).expression;
  const iterate = Array.prototype[Symbol.iterator];
  let scans = 0;
  /* eslint-disable no-extend-native -- count full scans of this file's exact call list during the synchronous census */
  try {
    Array.prototype[Symbol.iterator] = function () {
      if (this.length === inline + 1 && this[0] === first && this.at(-1) === last) scans++;
      return iterate.call(this);
    };
    collectFileCensus(program, [escapedCtorReferencesReducer()]);
  } finally {
    Array.prototype[Symbol.iterator] = iterate;
  }
  /* eslint-enable no-extend-native -- the original iterator is restored */
  checkTruthy(`${ parser.name }: ${ inline } inline functions share the invocation scan`, scans > 0 && scans <= 5);
}

// Each call keeps its own ordering proof, including calls beyond the reference budget.
const savedDataWriters = [];
for (const count of [1, 16, 32, 64, 128]) for (const active of [false, true]) {
  savedDataWriters.push([
    `repeated/${ count }/${ active }`,
    `const methods = { active: ${ active }, put(C) { if (this.active) C.groupBy = () => 81; } }; const put = methods.put;${
      ' put.call(methods, Object);'.repeat(count) }`,
    active,
  ]);
}
for (const before of [false, true]) savedDataWriters.push([
  `late data write/${ before }`,
  `const methods = { active: false, put(C) { if (this.active) C.groupBy = () => 81; } }; const put = methods.put;${
    ' put.call(methods, Object);'.repeat(63)
  }${ before ? 'methods.active = true; put.call(methods, Object);' : 'put.call(methods, Object); methods.active = true;' }`,
  before,
]);
for (const [name, body, calls, expected] of [
  ['named data write', 'if (this.active) C.groupBy = () => 81; methods.active = true;', 2, true],
  ['this data write', 'if (this.active) C.groupBy = () => 81; this.active = true;', 2, true],
  ['early return', 'if (!this.active) { methods.active = true; return; } C.groupBy = () => 81;', 2, true],
  ['unused writer', 'if (this.active) C.groupBy = () => 81; methods.active = true;', 0, false],
]) savedDataWriters.push([
  name,
  `const methods = { active: false, put(C) { ${ body } } }; const put = methods.put;${ 'put.call(methods, Object);'.repeat(calls) }`,
  expected,
]);
savedDataWriters.push([
  'live replacement changes data',
  'const methods = { active: false, put(C) { if (this.active) C.groupBy = () => 81; } }; const put = methods.put;'
    + 'put.call(methods, Object); methods.put = function () { methods.active = true; }; methods.put(); put.call(methods, Object);',
  true,
]);
for (const [name, source, expected] of savedDataWriters) for (const parser of adapters) {
  const program = parser.parseAndScope(`${ source } Object.groupBy('z', String);`).node;
  const census = collectFileCensus(program, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
  const target = findNode(program, node => node.type === 'AssignmentExpression' && node.left.property?.name === 'groupBy').left.object;
  check(`${ parser.name }: saved data writer/${ name }`, !!census.possibleStaticTargets?.get(target)?.has('Object'), expected);
}

// Repeating an inactive call must not repeatedly classify every reference to its owner.
for (const parser of adapters) for (const separate of [false, true]) {
  const counts = [];
  for (const count of separate ? [64, 128] : [16, 32]) {
    const source = separate ? Array.from({ length: count }, (_, index) => `function run${ index }() { const methods = { active: false, put(C${ index }) { if (this.active) C${ index }.groupBy = () => 81; } };`
        + ` const put = methods.put; put.call(methods, Object); } run${ index }();`).join('\n')
      : 'const methods = { active: false, put(C) { if (this.active) C.groupBy = () => 81; } };'
        + ` const put = methods.put; ${ 'put.call(methods, Object);'.repeat(count) }`;
    const path = parser.parseAndScope(`${ source } Object.groupBy('z', String);`);
    const refs = parser.collectPaths(path, 'Identifier', ref => ref.node.name === 'methods');
    let reads = 0;
    for (const { node } of refs) Object.defineProperty(node, 'name', {
      get() {
        reads++;
        return 'methods';
      },
    });
    collectFileCensus(path.node, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
    counts.push(reads);
  }
  checkTruthy(`${ parser.name }: saved writer owner reads grow linearly/${ separate }`, counts[0] > 0 && counts[1] <= counts[0] * 2.25);
}

finish();
