// The escape walk's CACHING layer as a domain of its own: the slot memo, the per-binding root cache
// and the state one file's escapes share. A cache is supposed to leave the ANSWER alone, so no row
// about which node carries a stamp can see it - what it owes instead is TERMINATION and a SOUND
// key, and both of those turn into answers on the right shape. A walk that cannot converge spends
// its step ceiling on the cycle and every item queued behind it goes unstamped; a key that folds
// two different reads onto one entry hands the second read the first one's values, and a root
// replayed without the visited set it was derived under descends past its own cycle guard.
// Several sources below spell a CIRCULAR alias graph, which is what a bundler's hoisted output
// produces and what `tsc` answers TS7022 to - the circularity is the point, and none of these
// sources is executed
import { createChecker, findNode } from './harness.mjs';
import { collectFileCensus } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { escapedCtorReferencesReducer } from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';

const { check, checkTruthy, finish, runBoth } = createChecker('escape-walk-memo-domain');

// --- Convergence and key soundness ---

// Each row names the families the completed walk must expose. Every row hands out a pair:
// one value is reached only after the cached shape, so a cache that stops folding starves it.
const ROWS = [
  {
    name: 'effectful getter pairings keep same-name aliases in their own scopes',
    code: 'export function first() { const { w: { Map: Held } } = { get w() { mark(); return globalThis; } }; return Held; }'
      + ' export function second() { const { w: { Set: Held } } = { get w() { mark(); return globalThis; } }; return Held; }',
    names: ['Map', 'Set'],
  },
  // a cycle whose every hop is a node the SOURCE spells: two containers reading each other's slot.
  // both keys fold it, which is what separates this row from the next one - the node is stable, so
  // identity dedup answers here exactly like the read's name does
  {
    name: 'a cycle spelled through source nodes converges, and the escape queued behind it stamps',
    code: [
      'var a = { p: b.q };',
      'var b = { q: a.p };',
      'var later = Map;',
      'hand([later, a.p]);',
    ].join('\n'),
    names: ['Map'],
  },
  // ... and the same cycle through slots a destructure SYNTHESIZES: the read a receiver-shaped
  // source pairs with is a new node every pass, so identity can never fold it and only the name
  // the read stands for - the root binding plus the key path - converges
  {
    name: 'a cycle through synthesized receiver reads converges on the name the read stands for',
    code: [
      'var { p } = boxA.inner;',
      'var { q } = boxB.inner;',
      'var boxA = { inner: { p: q } };',
      'var boxB = { inner: { q: p } };',
      'var later = Map;',
      'hand([later, boxA.inner.p]);',
    ].join('\n'),
    names: ['Map'],
  },
  // two synthesized reads off ONE receiver node: the pair borrows its span, so the root position is
  // the same for both and only the key path tells `box.inner.A` from `box.inner.B`. a key without
  // it answers the second read with the first one's values, and the second slot is never followed
  {
    name: 'two slots off one receiver keep their own answers',
    code: [
      'const box = { inner: { A: Map, B: Set } };',
      'const { A, B } = box.inner;',
      'hand(A);',
      'hand(B);',
    ].join('\n'),
    names: ['Map', 'Set'],
  },
  // a root resolved once and read twice: the second read gets the cached values, and it has to get
  // the visited NAMES with them. Without them the descent walks back through the alias hop the root
  // resolution already crossed, lands on the container instead of the bare name, and reads a slot
  // this file does not hold as a hole of its own rather than the escape it is
  {
    name: 'a cached root replays the names its own resolution visited',
    code: [
      'var holder = { probe: 1, deep: alias };',
      'var alias = holder;',
      'hand([alias.probe, alias.deep.absent]);',
    ].join('\n'),
    names: ['absent'],
  },
  {
    name: 'same-name roots in different functions keep independent cached values',
    code: 'export function first() { const box = { value: Map }; return box.value; }'
      + ' export function second() { const box = { value: Set }; return box.value; }',
    names: ['Map', 'Set'],
  },
  {
    name: 'a same-name alias hop is not a cycle until it reaches the same binding',
    code: 'const x = { payload: Map }; const box = { x };'
      + ' export function read() { const { x } = box; return x.payload; }',
    names: ['Map'],
  },
  {
    name: 'independent cycles do not starve either function escape',
    code: 'export function first() { var a = { p: b.q }; var b = { q: a.p }; return [Map, a.p]; }'
      + ' export function second() { var a = { p: b.q }; var b = { q: a.p }; return [Set, a.p]; }',
    names: ['Map', 'Set'],
  },
  {
    name: 'literal slots and computed keys preserve their parent container escape',
    code: 'const box = { "held": Map }; hand([0, "text", false, null, 1n, /x/, box["held"]]);',
    names: ['Map'],
  },
  {
    name: 'a leading block and its program are different owners even when both start at zero',
    code: '{ const box = { value: Map }; hand(box.value); }'
      + ' const box = { value: Set }; hand(box.value);',
    names: ['Map', 'Set'],
  },
];

for (const row of ROWS) {
  runBoth(row.name, row.code, (adapter, programPath, label) => {
    const { escapedCtorNames } = collectFileCensus(programPath.node, [escapedCtorReferencesReducer()]);
    for (const name of row.names) for (const pure of [false, true]) {
      check(`${ label }: ${ name }/${ pure ? 'pure' : 'global' } escapes`, escapedCtorNames.has(name, pure), true);
    }
  });
}

// Babel plugins can create scope nodes with missing spans, or copy a span to several nodes.
// The declarations remain distinct in either case; their bodies still carry the source leaves.
for (const spans of ['missing', 'copied']) {
  const code = 'export function first() { const box = { value: Map }; return box.value; }'
    + ' export function second() { const box = { value: Set }; return box.value; }';
  runBoth(`distinct scopes with ${ spans } positions keep both escapes`, code, (adapter, programPath, label) => {
    for (const statement of programPath.node.body) {
      for (const node of [statement.declaration, statement.declaration.body]) {
        if (spans === 'missing') delete node.start;
        else node.start = 0;
      }
    }
    const { escapedCtorNames } = collectFileCensus(programPath.node, [escapedCtorReferencesReducer()]);
    for (const name of ['Map', 'Set']) check(`${ label }: ${ name } family escapes`, escapedCtorNames.has(name), true);
  });
}

// --- Work bound ---

// the half no answer above can reach: the walk shares ONE state across every escape of a file, so
// the work a root costs is paid once however many reads name it. A state minted per escape answers
// identically - the cold path seeds the same visited set the cache replays - and the only thing
// that changes is how OFTEN the walk walks, which is what a minified bundle turns into hours. So
// this row counts instead: the alias hop the root resolution crosses reports every visit, and the
// count has to be the same for a file with one read and a file with sixteen
const ESCAPE_READS = 16;

function hopCounterSource(reads) {
  const escapes = [];
  for (let at = 0; at < reads; at++) escapes.push('hand(outer.held);');
  return ['const inner = { held: Map };', 'const outer = inner;', ...escapes].join('\n');
}

// the walk reads the hop's NAME once per resolution of the root it stands for, so the visit count
// is how many times that root was derived
function countHopVisits(program, label) {
  const hop = findNode(program, node => node.type === 'VariableDeclarator' && node.id?.name === 'outer')?.init;
  checkTruthy(`${ label }: the alias hop is in the tree`, !!hop);
  const spelled = hop.name;
  let visits = 0;
  Object.defineProperty(hop, 'name', {
    configurable: true,
    get() {
      visits++;
      return spelled;
    },
  });
  collectFileCensus(program, [escapedCtorReferencesReducer()]);
  return visits;
}

runBoth('a root is derived once per file, not once per escape', hopCounterSource(ESCAPE_READS), (adapter, programPath, label) => {
  const many = countHopVisits(programPath.node, label);
  const one = countHopVisits(adapter.parseAndScope(hopCounterSource(1)).node, label);
  // the comparison is a bound only while the walk actually crosses that hop: a shape it never
  // reaches counts zero for every read count, and the row would then pass on nothing
  checkTruthy(`${ label }: the counted hop is on the walk path`, one > 0);
  check(`${ label }: visits do not grow with the read count`, many, one);
});

// A generated return value has no source span. Reads synthesized over it share the
// same root, but different paths and different roots must keep separate answers.
for (const row of [
  {
    name: 'two paths off one spanless return keep their own answers',
    code: 'function read() { return (0, { first: Map, second: Set }); } hand([read().first, read().second]);',
    roots: 1,
  },
  {
    name: 'same path off two spanless returns keeps each root',
    code: 'function first() { return (0, { item: Map }); }'
      + ' function second() { return (0, { item: Set }); } hand([first().item, second().item]);',
    roots: 2,
  },
]) {
  runBoth(row.name, row.code, (adapter, programPath, label) => {
    const roots = adapter.collectPaths(programPath, 'SequenceExpression');
    check(`${ label }: roots reached`, roots.length, row.roots);
    for (const { node } of roots) {
      delete node.start;
      delete node.end;
      delete node.loc;
    }
    const { escapedCtorNames } = collectFileCensus(programPath.node, [escapedCtorReferencesReducer()]);
    for (const name of ['Map', 'Set']) check(`${ label }: ${ name } escapes`, escapedCtorNames.has(name), true);
  });
}

// Counting the return's expansion distinguishes its shared slot memo from the
// fresh member nodes that each call synthesizes. The fixed graph is the same size
// for one escape and sixteen; only the number of references to it changes.
{
  function source(reads) {
    return `function read() { return (0, { item: Map }); }${ 'hand(read().item);'.repeat(reads) }`;
  }
  runBoth('a spanless return slot expands once per file', source(ESCAPE_READS), (adapter, programPath, label) => {
    function count(program) {
      const root = findNode(program, node => node.type === 'SequenceExpression');
      checkTruthy(`${ label }: the generated-root control is present`, !!root);
      delete root.start;
      delete root.end;
      delete root.loc;
      const { expressions } = root;
      let visits = 0;
      Object.defineProperty(root, 'expressions', {
        configurable: true,
        enumerable: true,
        get() {
          visits++;
          return expressions;
        },
      });
      const { escapedCtorNames } = collectFileCensus(program, [escapedCtorReferencesReducer()]);
      check(`${ label }: Map escapes after the shared read`, escapedCtorNames.has('Map'), true);
      return visits;
    }
    const one = count(adapter.parseAndScope(source(1)).node);
    const many = count(programPath.node);
    checkTruthy(`${ label }: the counted expansion is on the walk path`, one > 0);
    check(`${ label }: repeated escapes do not re-expand the same root and path`, many, one);
  });
}

// Single-key slot memo paths must terminate their key so a user key containing `:start:end`
// or `\x01` cannot collide with a static-initializer region suffix appended to another key.
for (const row of [
  {
    name: 'static initializer region suffix does not collide with colon-suffixed class slot',
    code: 'class A { static x=Array; static y=sink(A.x); static ["x:35:"]=Promise; } sink(A["x:35:"]);',
    names: ['Array', 'Promise'],
  },
  {
    name: 'static block region suffix does not collide with colon-suffixed object slot',
    code: 'const o = { foo: 1, "foo:49:0": Map }; class C { static { leak(o.foo); } } leak(o["foo:49:0"]); new o["foo:49:0"]();',
    names: ['Map'],
  },
  {
    name: 'control-byte key falls back cleanly without colliding with region suffix',
    code: 'const o = { foo: 1, "foo\\x01:49:0": Map }; class C { static { leak(o.foo); } } leak(o["foo\\x01:49:0"]);',
    names: ['Map'],
  },
]) {
  runBoth(row.name, row.code, (adapter, programPath, label) => {
    const { escapedCtorNames } = collectFileCensus(programPath.node, [escapedCtorReferencesReducer()]);
    for (const name of row.names) for (const pure of [false, true]) {
      check(`${ label }: ${ name }/${ pure ? 'pure' : 'global' } escapes`, escapedCtorNames.has(name, pure), true);
    }
  });
}

finish();
