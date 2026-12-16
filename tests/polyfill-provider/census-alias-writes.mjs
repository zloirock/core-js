// Assignment sources belong to their target's binding, including writes before declarations and
// writes from closures. The coarse mutation gate unions call sources without sharing sinks.
import { adapters, createChecker } from './harness.mjs';
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import {
  collectFileCensus,
  nodePositionKey,
  ESCAPED_CONTAINER_NAMES,
  CENSUS_STATIC_RECEIVERS,
  walkAstNodes,
  writtenPatternSlotValues,
} from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { handleMemberExpressionNode, planGuardedStaticNarrow } from '../../packages/core-js-polyfill-provider/detect-usage/members.js';
import { collectMemberUnionCandidates } from '../../packages/core-js-polyfill-provider/detect-usage/destructure.js';
import { resolve } from '../../packages/core-js-polyfill-provider/index.js';
import { registerDeclAliasIfSound } from '../../packages/core-js-polyfill-provider/helpers/class-walk.js';
import {
  escapedCtorReferencesReducer,
  mutationShapesReducer,
} from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';

const { check, checkDeep, checkTruthy, finish, runBoth } = createChecker('census-alias-writes');

const sibling = 'function sibling() { var a = {}; a = Set; void a.name; }';
const capturedMethod = 'let holder = { owner: user }; holder = { owner: Math }; const { owner } = holder; owner.max(Map, 1);';
const rows = [
  ['overwritten initializer cannot supply the captured callee', capturedMethod, false],
  ['a recorded slot write vetoes the captured callee proof', `${ capturedMethod } const spare = {}; spare.value = external;`],
  ['realm alias named constructor', 'function expose() { const realm = globalThis; const a = realm.Map; hand(a); }'],
  ['realm alias computed constructor', 'function expose() { const realm = globalThis; const a = realm["Map"]; hand(a); }'],
  ['container under a non-global key', 'function expose() { const box = { unrelated: Map }; const a = box.unrelated; hand(a); }'],
  ['unrelated realm member stays opaque', 'function expose() { const realm = globalThis; const a = realm.unrelated; hand(a); }', false],
  // Single held values and forwarding positions share the same alias/seen contract.
  ['single alias value', 'function expose() { const held = Map; const a = held; hand(a); }'],
  ['sequence forwarded value', 'function expose() { const held = Map; const a = (mark(), held); hand(a); }'],
  ['selection forwarded values', 'function expose(flag) { const held = Map; const a = flag ? held : held; hand(a); }'],
  ['passthrough forwarded value', 'function expose() { const held = Map; const pass = x => x; const a = pass(held); hand(a); }'],
  ['cyclic alias still exposes its concrete value', 'function expose(flag) { let a = Map, b = a; if (flag) a = b; hand(a); }'],
  ['plain assignment', 'function expose() { var a = {}; a = Map; hand(a); }'],
  ['logical assignment', 'function expose() { var a; a ||= Map; hand(a); }'],
  ['object assignment', 'function expose() { var a; ({ value: a } = { value: Map }); hand(a); }'],
  ['array assignment', 'function expose() { var a; [a] = [Map]; hand(a); }'],
  ['nested pattern assignment', 'function expose() { var a; ({ value: [a] } = { value: [Map] }); hand(a); }'],
  ['nested block writes its outer binding', 'function expose() { var a; { a = Map; } hand(a); }'],
  ['closure writes its outer binding', 'function expose() { var a; function install() { a = Map; } hand(a); }'],
  ['hoisted declaration after the write', 'function expose() { a = Map; hand(a); var a; }'],
  ['valueless lexical shadow owns the write', 'function expose() { let a = Number; { let a; a = Map; hand(a); } }'],
  ['same-name parameter owns the write', 'function expose(a) { a = Map; hand(a); }'],
  ['catch binding owns the write', 'function expose() { try { work(); } catch (a) { a = Map; hand(a); } }'],
  ['default evaluates outside body bindings', 'let a; function expose(value = (a = Map)) { var a = Number; } hand(a);'],
  ['computed method key evaluates outside body bindings', 'let a; const box = { [a = Map]() { var a = Number; } }; hand(a);'],
  ['parameter default escapes the outer constructor', 'function expose(value = hand(Map)) { var Map; }'],
  ['computed method key escapes the outer constructor', 'const box = { [hand(Map)]() { var Map; } };'],
  ['unknown target keeps its conservative sources', 'a = Map; hand(a);'],
  ['loop assignment reaches its outer binding', 'function expose() { var a; { for ([a] of [[Map]]) {} } hand(a); }'],
  ['loop assignment from a closure', 'function expose() { var a; function install() { for ({ value: a } of [{ value: Map }]) {} } hand(a); }'],
  ['plain loop binding carries its element', 'function expose() { for (const a of [Map]) hand(a); }'],
  ['plain loop assignment carries its element', 'function expose() { var a; { for (a of [Map]) {} } hand(a); }'],
  ['var loop binding survives the loop', 'function expose() { for (var [a] of [[Map]]) {} hand(a); }'],
  ['lexical loop binding shadows its outer namesake', 'function expose() { let a = Set; for (let [a] of [[Map]]) hand(a); }'],
  ['lexical loop binding stays inside the loop', 'function expose() { let a = Set; for (const [a] of [[Map]]) {} hand(a); }', false, true],
  ['empty iterable adds no source', 'function expose() { for (const a of []) hand(a); }', false],
  ['for-in hands out keys', 'function expose() { for (const a in { value: Map }) hand(a); }', false],
  ['effectful iterable keeps its elements', 'function expose() { for (const a of (effect(), [Map])) hand(a); }'],
  ['effectful iterable with a local head stays narrow', 'function expose() { for (const a of (effect(), [Map])) void a.name; }', false],
  ['assigned iterable keeps its elements', 'function expose() { let list; for (const [a] of (list = [[Map]])) hand(a); }'],
  ['awaited iteration keeps its possible sources', 'async function expose() { for await (const a of [Map]) hand(a); }'],
  ['spread iterable keeps its possible sources', 'function expose() { for (const a of [...[Map]]) hand(a); }'],
  ['sparse iterable keeps its possible sources', 'function expose() { for (const a of [, Map]) if (a) hand(a); }'],
  ['aliased iterable keeps its possible sources', 'function expose() { const values = [Map]; for (const a of values) hand(a); }'],
  ['member head exposes its written value', 'function expose() { const box = {}; for (box.value of [Map]) {} hand(box.value); }'],
  ['pattern member head exposes its written value', 'function expose() { const box = {}; for ({ value: box.value } of [{ value: Map }]) {} hand(box.value); }'],
  ['a member in a pattern key is not a target', 'function expose() { for (const { [["value"][0]]: a } of [{ value: Map }]) void a.name; }', false],
  // ... while a key the census cannot fold selects any slot of the element, as its member spelling does
  ['an unfoldable pattern key reads every slot', 'function expose() { for (const { [box.key]: a } of [{ value: Map }]) void a.name; }'],
  ['awaited head is unused', 'async function expose() { for await (const a of [Map]) {} }', false],
  ['awaited head reads an intrinsic property', 'async function expose() { for await (const a of [Map]) void a.name; }', false],
  ['awaited alias stays local', 'async function expose() { for await (const a of [Map]) { const b = a; void b.name; } }', false],
  ['awaited source keeps its lexical owner', 'async function expose() { for await (const a of [Map]) {} } function other(a) { hand(a); }', false],
  ['spread head stays local', 'function expose() { for (const a of [...[Map]]) void a.name; }', false],
  ['sparse head stays local', 'function expose() { for (const a of [, Map]) void a; }', false],
  ['named iterable stays local', 'function expose() { const values = [Map]; for (const a of values) {} }', false],
  ['returned iterable stays local', 'function values() { return [Map]; } function expose() { for (const a of values()) void a.name; }', false],
  ['returned iterable reaches an escaping head', 'function values() { return [Map]; } function expose() { for (const a of values()) hand(a); }'],
  ['awaited alias escapes', 'async function expose() { for await (const a of [Map]) { const b = a; hand(b); } }'],
  ['awaited member escapes', 'async function expose() { for await (const a of [{ value: Map }]) hand(a.value); }'],
  ['awaited pattern alias escapes', 'async function expose() { for await (const a of [{ value: Map }]) { const { value: b } = a; hand(b); } }'],
  ['nested opaque iterations escape', 'async function expose() { for await (const a of [[Map]]) for (const b of a) hand(b); }'],
  ['awaited static is held only in pure', 'async function expose() { for await (const a of [Map]) a.groupBy([], x => x); }', true, false, false],
  ['awaited nested static is held only in pure', 'async function expose() { for await (const a of [{ value: Map }]) a.value.groupBy([], x => x); }', true, false, false],
  [
    'awaited destructured static is held only in pure',
    'async function expose() { for await (const a of [Map]) { const { groupBy } = a; groupBy([], x => x); } }',
    true,
    false,
    false,
  ],
  ['awaited dynamic read keeps the whole family', 'async function expose() { for await (const a of [Map]) hand(a[key]); }'],
  ['unused member head stays local', 'function expose() { const box = {}; for (box.value of [Map]) {} }', false],
  ['unused pattern member head stays local', 'function expose() { const box = {}; for ({ value: box.value } of [{ value: Map }]) {} }', false],
  ['member head static is held only in pure', 'function expose() { const box = {}; for (box.value of [Map]) {} box.value.groupBy([], x => x); }', true, false, false],
  // a slot write through a plain alias lands on the container its source holds - and the alias class
  // ties bindings, so namesakes in other functions bridge nothing. an alias of a parameter writes into
  // the object a caller passes, which pure keeps as it keeps a write spelled through the parameter, while
  // the global flavor sees no escape through the namesake handout
  ['write through an alias reaches its source', 'function expose() { const o = {}; const a = o; a.g = Map; hand(o); }'],
  [
    'namesakes bridge no alias class',
    'function f(p) { const q = p; return q; } function g(q) { const r = q; r.g = Map; } function expose(p) { hand(p); }',
    true,
    false,
    false,
  ],
  [
    'namesake locals bridge no alias class',
    'function f(p) { const q = p; return q; } function g() { const q = {}; const r = q; r.g = Map; } function expose(p) { hand(p); }',
    false,
  ],
  // ... a parameter records no value of its own, and its declaration still makes it a binding apart
  ['namesake parameters bridge no alias class', 'function install(p) { const q = p; q.g = Map; } function expose(p) { hand(p); }', true, false, false],
  // a write through an alias takes the verdict of the name it lands under: an object no declaration of
  // this file reaches hands the value out, a container read back keeps it, one nothing reads drops it
  ['write through an alias of an export object escapes', 'var e = module.exports; e.store = Map;'],
  ['write through an alias of an alias of a global member escapes', 'const v = sink.inner; const w = v; w.store = Map;'],
  ['unknown-key write through a member-path alias is kept by the read', 'const box = { inner: {} }; const b = box.inner; b[k] = Map; void box.inner.g;', true, false, false],
  ['unknown-key write through a plain alias is kept by the read', 'const box = {}; const b = box; b[k] = Map; void box.g;', true, false, false],
  ['write through an alias of a container nothing reads stays local', 'const box = {}; const b = box; b.g = Map;', false],
  // a write through a selection arm, a member path or a pattern binding unseats the constructor the container's
  // slot holds whatever it stores, so pure keeps the statics read back off that slot; another key unseats nothing.
  // a container stored that way hands its constructors out with its host
  [
    'write through an arm unseats the constructor the slot holds',
    'const box = { C: Map }; const spare = {}; const via = c ? box : spare; via.C = user; box.C.groupBy([], x => x);',
    true,
    false,
    false,
  ],
  [
    'write through a member path unseats the constructor the slot holds',
    'const box = { inner: { C: Map } }; const v = box.inner; v.C = Object; box.inner.C.groupBy([], x => x);',
    true,
    false,
    false,
  ],
  [
    'write through a pattern binding unseats the constructor the slot holds',
    'const box = { inner: { C: Map } }; const { inner: v } = box; v.C = user; box.inner.C.groupBy([], x => x);',
    true,
    false,
    false,
  ],
  [
    'write through an arm holding a plain alias unseats the constructor the slot holds',
    'const box = { C: Map }; const alias = box; const spare = {}; const via = c ? alias : spare; via.C = user; box.C.groupBy([], x => x);',
    true,
    false,
    false,
  ],
  [
    'write through an arm under another key leaves the slot served',
    'const box = { C: Map }; const spare = {}; const via = c ? box : spare; via.D = user; box.C.groupBy([], x => x);',
    false,
  ],
  [
    'container written through an arm hands its constructors out with its host',
    'const box = {}; const spare = {}; const via = c ? box : spare; via.C = { D: Map }; hand(box);',
  ],
  [
    'container written through an arm of a host nothing reads stays local',
    'const box = {}; const spare = {}; const via = c ? box : spare; via.C = { D: Map };',
    false,
  ],
];
const orders = [
  () => [escapedCtorReferencesReducer()],
  () => [escapedCtorReferencesReducer(), mutationShapesReducer()],
  () => [mutationShapesReducer(), escapedCtorReferencesReducer()],
];
let checked = 0;
for (const adapter of adapters) {
  for (const [name, code, mapEscapes = true, setEscapes = false, globalMap = mapEscapes] of rows) for (const [order, reducers] of orders.entries()) {
    const program = adapter.parseAndScope(`${ code } ${ sibling }`).node;
    const { escapedCtorNames } = collectFileCensus(program, reducers());
    const label = `${ adapter.name }: ${ name }: order ${ order }`;
    check(`${ label }: Map escape`, escapedCtorNames.has('Map', true), mapEscapes);
    check(`${ label }: Set escape`, escapedCtorNames.has('Set', true), setEscapes);
    check(`${ label }: global Map escape`, escapedCtorNames.has('Map'), globalMap);
    checked++;
  }

  // a parameter holds its own default; what the calls pass is not followed
  for (const [name, code, expected, absent = []] of [
    ['parameter default without callers', 'function f(a = Object) { a.x = 0; } f(Array);', ['Object'], ['Array']],
  ]) {
    const program = adapter.parseAndScope(code).node;
    const { mutationRoots } = collectFileCensus(program, [mutationShapesReducer()]);
    const label = `${ adapter.name }: ${ name }`;
    check(`${ label }: opacity`, mutationRoots.open, expected === null);
    if (expected) for (const root of expected) checkTruthy(`${ label }: keeps ${ root }`, mutationRoots.names.has(root));
    for (const root of absent) check(`${ label }: excludes ${ root }`, mutationRoots.names.has(root), false);
    checked++;
  }
}
check('all rows were checked', checked, adapters.length * (rows.length * orders.length + 1));
checkTruthy('coverage floor', checked >= 96);

// Speculatively asking which families an opaque head may hold must not make its source escape.
for (const parser of adapters) {
  const program = parser.parseAndScope('const values = [Map]; for (const value of values) {}');
  const head = parser.pickPath(program, 'VariableDeclarator', path => path.node.id.name === 'value').node.id;
  const { escapedCtorNames } = collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
  const containers = [...ESCAPED_CONTAINER_NAMES.get(program.node)];
  const query = CENSUS_STATIC_RECEIVERS.get(program.node);
  checkDeep(`${ parser.name }: opaque head's possible family`, [...query(head)], ['Map']);
  checkDeep(`${ parser.name }: query leaves container escape facts unchanged`, [...ESCAPED_CONTAINER_NAMES.get(program.node)], containers);
  check(`${ parser.name }: query leaves global family narrow`, escapedCtorNames.has('Map'), false);
  check(`${ parser.name }: query leaves pure family narrow`, escapedCtorNames.has('Map', true), false);
}

// A possible native namespace becomes an identity guard, never an unconditional static rewrite.
for (const parser of adapters) for (const [name, source, capture, mutated = false, candidate = true] of [
  ['awaited binding', 'async function f() { for await (const value of [Array]) value.of(3); }', false],
  ['member target', 'const box = {}; for (box.value of [Array]) {} box.value.of(3);', true],
  ['foreign alternative', 'async function f() { for await (const value of [Array, custom]) value.of(3); }', false],
  ['patched static', 'async function f() { for await (const value of [Array]) value.of(3); }', false, true, false],
  ['effectful key', 'async function f() { for await (const value of [Array]) value[(effect(), "of")](3); }', false, false, false],
]) {
  const program = parser.parseAndScope(source);
  collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
  const usage = parser.pickPath(program, 'MemberExpression', path => path.parentPath?.node.type === 'CallExpression');
  const adapter = parser.name === 'babel' ? createBabelAdapter({ method: 'usage-pure' }) : createEstreeAdapter({ method: 'usage-pure' });
  adapter.isMutatedStatic = (object, key) => mutated && object === 'Array' && key === 'of';
  const meta = handleMemberExpressionNode({
    node: usage.node,
    path: usage,
    scope: usage.scope,
    adapter,
    resolvePure: resolve,
    handledObjects: new WeakSet(),
    suppressProxyGlobals: new WeakSet(),
  });
  check(`${ parser.name }: ${ name }: guarded candidate`, meta?.guardedAliasHint === 'Array', candidate);
  if (!candidate) continue;
  const plan = planGuardedStaticNarrow({
    memberNode: usage.node,
    parent: usage.parentPath.node,
    meta,
    path: usage,
    adapter,
    resolvePure: resolve,
  });
  check(`${ parser.name }: ${ name }: captured receiver`, Boolean(plan.captureReceiver), capture);
  check(`${ parser.name }: ${ name }: one identity test`, plan.branches.length, 1);
}

// ... where the family is a constructor core-js ships no whole-value replacement of - its statics' own owner,
// `Number` as much as `Array` - and never one it replaces whole (`Map`)
for (const parser of adapters) for (const [owner, key, candidate] of [['Number', 'isInteger', true], ['Map', 'groupBy', false]]) {
  const program = parser.parseAndScope(`async function f() { for await (const value of [${ owner }]) value.${ key }(3); }`);
  collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
  const usage = parser.pickPath(program, 'MemberExpression', path => path.parentPath?.node.type === 'CallExpression');
  const adapter = parser.name === 'babel' ? createBabelAdapter({ method: 'usage-pure' }) : createEstreeAdapter({ method: 'usage-pure' });
  const meta = handleMemberExpressionNode({
    node: usage.node,
    path: usage,
    scope: usage.scope,
    adapter,
    resolvePure: resolve,
    handledObjects: new WeakSet(),
    suppressProxyGlobals: new WeakSet(),
  });
  check(`${ parser.name }: opaque head of ${ owner }: guarded candidate`, meta?.guardedAliasHint === owner, candidate);
}

// ... and so does a SELECTION's native-owner arm read straight off it - unless the file writes that static or
// the global's slot, where the arm may hold the user's value; an arm swapped whole reads its own statics
for (const parser of adapters) for (const [name, source, owner, mutated, candidate] of [
  ['owner arm', 'function f(shim) { return (shim || Array).of(3); }', 'Array', null, true],
  ['patched static', 'function f(shim) { return (shim || Array).of(3); }', 'Array', ['Array', 'of'], false],
  ['written slot', 'function f(shim) { return (shim || Array).of(3); }', 'Array', ['globalThis', 'Array'], false],
  ['swapped arm', 'function f(shim) { return (shim || Map).groupBy([], x => x); }', 'Map', null, false],
]) {
  const program = parser.parseAndScope(source);
  const usage = parser.pickPath(program, 'MemberExpression', path => path.parentPath?.node.type === 'CallExpression');
  const adapter = parser.name === 'babel' ? createBabelAdapter({ method: 'usage-pure' }) : createEstreeAdapter({ method: 'usage-pure' });
  adapter.isMutatedStatic = (object, key) => !!mutated && object === mutated[0] && key === mutated[1];
  const meta = handleMemberExpressionNode({
    node: usage.node,
    path: usage,
    scope: usage.scope,
    adapter,
    resolvePure: resolve,
    handledObjects: new WeakSet(),
    suppressProxyGlobals: new WeakSet(),
  });
  check(`${ parser.name }: selection ${ name }: guarded candidate`, meta?.guardedWriteObjects?.includes(owner) ?? false, candidate);
}

// Only a possible static key needs the opaque family's walk. Unknown and branching global keys
// retain it, while ordinary instance and user keys must not pay for a query whose result is unused.
for (const parser of adapters) for (const method of ['usage-global', 'usage-pure']) {
  for (const [member, key, globalQuery, pureQuery] of [
    ['at', 'at', false, false],
    ['custom', 'custom', false, false],
    ['of', 'of', true, true],
    ['[flag ? "at" : "of"]', null, true, false],
    ['[key]', null, true, false],
  ]) {
    const spelling = member.startsWith('[') ? member : `.${ member }`;
    const program = parser.parseAndScope(`async function f() { for await (const value of [Array]) value${ spelling }(0); }`);
    collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
    const usage = parser.pickPath(program, 'MemberExpression', path => path.parentPath?.node.type === 'CallExpression');
    const query = CENSUS_STATIC_RECEIVERS.get(program.node);
    let queries = 0;
    CENSUS_STATIC_RECEIVERS.set(program.node, receiver => {
      queries++;
      return query(receiver);
    });
    const adapter = parser.name === 'babel' ? createBabelAdapter({ method }) : createEstreeAdapter({ method });
    if (method === 'usage-global') {
      collectMemberUnionCandidates({
        objectNode: usage.node.object,
        computedKeyNode: usage.node.computed ? usage.node.property : null,
        primaryObject: null,
        primaryKey: key,
        scope: usage.scope,
        adapter,
        path: usage,
      });
    } else {
      handleMemberExpressionNode({
        node: usage.node,
        path: usage,
        scope: usage.scope,
        adapter,
        resolvePure: resolve,
        handledObjects: new WeakSet(),
        suppressProxyGlobals: new WeakSet(),
      });
    }
    check(`${ parser.name }: ${ method }: ${ member }: needs family query`, queries > 0, method === 'usage-global' ? globalQuery : pureQuery);
  }
}
for (const parser of adapters) {
  const program = parser.parseAndScope('const box = {}; export const result = Object.assign(box, { M: Map });').node;
  const { escapedCtorNames } = collectFileCensus(program, [escapedCtorReferencesReducer()]);
  check(`${ parser.name }/retained mutator result carries installed statics`, escapedCtorNames.has('Map', true), true);
}

// One unknown alias disproves a builtin callee. Expanding later cyclic alternatives
// eagerly turns this small graph into an exponential walk before the depth limit.
for (const parser of adapters) {
  const program = parser.parseAndScope('let fn = unknown; fn = fn.next; fn = fn.other; fn(Map);');
  let reads = 0;
  for (const path of parser.collectPaths(program, 'Identifier')) {
    const { name } = path.node;
    Object.defineProperty(path.node, 'name', { configurable: true, get() {
      if (++reads > 2000) throw new Error('Cyclic builtin candidates expanded after an unknown alternative');
      return name;
    } });
  }
  const { escapedCtorNames } = collectFileCensus(program.node, [escapedCtorReferencesReducer()]);
  check(`${ parser.name }/unknown cyclic callee keeps argument escape`, escapedCtorNames.has('Map', true), true);
  checkTruthy(`${ parser.name }/builtin candidate walk stays bounded`, reads < 2000);
}

// Known property-writing builtins retain exactly the same constructor values as assignment.
for (const parser of adapters) for (const store of [
  'box.M = Map',
  'Object.defineProperty(box, "M", { value: Map })',
  'Object.defineProperties(box, { M: { value: Map } })',
  'Object.assign(box, { M: Map })',
  'Reflect.defineProperty(box, "M", { value: Map })',
  'Reflect.set(box, "M", Map)',
  'Reflect.set({}, "M", Map, box)',
  'Object.defineProperty.call(null, box, "M", { value: Map })',
  'Reflect.apply(Object.assign, null, [box, { M: Map }])',
  'const install = Object.defineProperty; install(box, "M", { value: Map })',
]) for (const reducers of orders) {
  const program = parser.parseAndScope(`function swap(box) { ${ store }; return box; } swap({}).M.groupBy;`).node;
  const { escapedCtorNames } = collectFileCensus(program, reducers());
  check(`${ parser.name }/${ store } carries installed statics`, escapedCtorNames.has('Map', true), true);
}
// The container census files an explicit store through every spelling the callee canon resolves,
// a pure import included: the stored value becomes the slot's write, and the target it owns keeps no
// wildcard escape. A local namesake is no store, and a Reflect receiver is the target the store owns.
const storeSpellings = [
  'Object.assign(box, { M: Map })',
  'const { assign } = Object; assign(box, { M: Map })',
  'globalThis.Reflect.set(box, "M", Map)',
  'Reflect["defineProperty"](box, "M", { value: Map })',
  'Object.defineProperty.call(null, box, "M", { value: Map })',
  'Reflect.apply(Reflect.set, null, [box, "M", Map])',
  'import set from "@core-js/pure/actual/reflect/set"; set(box, "M", Map)',
  'var _set = _interopRequireDefault(require("@core-js/pure/actual/reflect/set")); (0, _set.default)(box, "M", Map)',
];
function boxSlots(parser, source, reducers) {
  const { writtenContainerSlots } = collectFileCensus(parser.parseAndScope(source).node, reducers());
  const slots = {};
  for (const [key, values] of writtenContainerSlots) {
    const { name, slot } = /^(?<name>box|src)#\d+\.(?<slot>.+)$/.exec(key)?.groups ?? {};
    if (name) slots[`${ name }.${ slot }`] = values.map(value => value?.name ?? value?.type);
  }
  return slots;
}
for (const parser of adapters) for (const reducers of orders.slice(1)) {
  for (const store of storeSpellings) {
    checkDeep(
      `${ parser.name }/${ store } writes the slot it stores`,
      boxSlots(parser, `const box = { M: Math }; ${ store };`, reducers),
      { 'box.M': ['Map'] },
    );
  }
  checkDeep(
    `${ parser.name }/a local Object.assign namesake is no store`,
    boxSlots(parser, 'const Object = { assign() {} }; const box = { M: Math }; Object.assign(box, { M: Map });', reducers),
    { 'box.*': [] },
  );
  checkDeep(
    `${ parser.name }/a Reflect.set receiver is the target the store owns`,
    boxSlots(parser, 'const src = { M: Math }; const box = { M: Math }; Reflect.set(src, "M", Map, box);', reducers),
    { 'box.M': ['Map'], 'src.*': [] },
  );
  checkDeep(
    `${ parser.name }/calls through the same builtin keep their own arguments`,
    boxSlots(
      parser,
      'const box = {}, src = {}; const put = Object.assign;'
      + ' put(box, { M: Map }); put(...unknown); put.apply(null, unknown); put(...[src, { M: Set }]);',
      reducers,
    ),
    { 'box.M': ['Map'], 'src.M': ['Set'] },
  );
}

// A pattern read of a written slot holds each value a write that may run ahead of it put there, and
// none a write it runs ahead of: the read captured the slot before that write landed
for (const parser of adapters) for (const [name, source, expected] of [
  ['write before the read', 'const h = { a: Object }; h.a = Map; const { a: v } = h;', ['Map']],
  ['write after the read', 'const h = { a: Object }; const { a: v } = h; h.a = Map;', []],
  ['write in a function the file may call first', 'const h = { a: Object }; function swap() { h.a = Map; } const { a: v } = h;', ['Map']],
  ['write after the read in a loop', 'const h = { a: Object }; for (;;) { const { a: v } = h; h.a = Map; }', ['Map']],
]) {
  const program = parser.parseAndScope(source);
  const census = collectFileCensus(program.node, [mutationShapesReducer()]);
  const options = {
    method: 'usage-global',
    getWrittenContainerSlots: () => census.writtenContainerSlots,
    getContainerSlotIndex: () => census.containerSlotIndex,
  };
  const adapter = parser.name === 'babel' ? createBabelAdapter(options) : createEstreeAdapter(options);
  const declaration = parser.pickPath(program, 'VariableDeclarator', path => path.node.id.type === 'ObjectPattern');
  const written = writtenPatternSlotValues({
    pattern: declaration.node.id,
    init: declaration.node.init,
    name: 'v',
    ctx: { scope: declaration.scope, adapter, path: declaration },
  });
  checkDeep(`${ parser.name }/pattern read of a written slot: ${ name }`, written.map(value => value.name), expected);
}

// A write through a SELECTING target lands on one of its arms: it is filed under each, and proves
// none of them replaced - the same standing an aliased write has. a sequence or a literal read in
// place names one target, whose write stays the definite one
for (const parser of adapters) for (const [target, definite] of [
  ['(flag ? a : b).P', false],
  ['(b ?? a).P', false],
  ['[flag ? a : b][0].P', false],
  ['a.P', true],
  ['(0, a).P', true],
  ['[a][0].P', true],
]) {
  const program = parser.parseAndScope(`const a = { P: Promise }; const b = { P: Map }; ${ target } = Set; a.P.try(fn);`).node;
  const { containerSlotIndex } = collectFileCensus(program, [mutationShapesReducer()]);
  let write = null;
  walkAstNodes({ root: program, visit: node => {
    if (node.type === 'AssignmentExpression') write = node;
    return !write;
  } });
  check(`${ parser.name }/a write through ${ target } is definite`, !containerSlotIndex.aliasedWrites.has(write), definite);
}

for (const parser of adapters) for (const call of [
  'Object.keys(Map)',
  'Object.is(Map, Map)',
  'Object.assign({}, { M: Map })',
  'Object.defineProperty({}, "M", { value: Map })',
  'const box = {}; Object.assign(box, { M: Map })',
  'const box = {}; Object.defineProperty(box, "M", { value: Map })',
  'import set from "@core-js/pure/actual/reflect/set"; set({}, "M", Map)',
]) {
  const program = parser.parseAndScope(`${ call };`).node;
  const { escapedCtorNames } = collectFileCensus(program, [escapedCtorReferencesReducer()]);
  check(`${ parser.name }/${ call } does not retain a namespace`, escapedCtorNames.has('Map', true), false);
}

// A mixed selection owns its fresh literal arm. Indexing only its named arm loses a write when the
// source decision selects the fresh arm, while a namesake's write still belongs to its own binding.
for (const parser of adapters) for (const [name, init] of [
  ['named first', 'flag ? listed : { C: Set }'],
  ['literal first', 'flag ? { C: Set } : listed'],
  ['opaque first', 'flag ? opaque : { C: Set }'],
]) {
  const program = parser.parseAndScope(`const listed = { C: Object }; const either = ${ init }; either.C = Map;`);
  const census = collectFileCensus(program.node, [mutationShapesReducer()]);
  const declaration = parser.pickPath(program, 'VariableDeclarator', path => path.node.id.name === 'either');
  const key = census.containerSlotIndex.owners.get(nodePositionKey(declaration.node) ?? declaration.node);
  check(`${ parser.name }/${ name } owns its literal`, !!key, true);
  checkDeep(
    `${ parser.name }/${ name } retains its slot write`,
    census.writtenContainerSlots.get(`${ key }.C`)?.map(value => value?.name),
    ['Map'],
  );
}
for (const parser of adapters) {
  const program = parser.parseAndScope(`const listed = { C: Object }; const either = flag ? listed : { C: Set };
    function other() { const either = { C: Object }; either.C = Map; } use(either.C);`);
  const census = collectFileCensus(program.node, [mutationShapesReducer()]);
  const declaration = parser.pickPath(program, 'VariableDeclarator', path => path.node.id.name === 'either');
  const key = census.containerSlotIndex.owners.get(nodePositionKey(declaration.node) ?? declaration.node);
  check(`${ parser.name }/mixed owner exists`, !!key, true);
  check(`${ parser.name }/a namesake writes its own slot`, census.writtenContainerSlots.has(`${ key }.C`), false);
}

// A declaration without a recorded value still owns its aliases. An outer literal must not
// turn a parameter's or catch binding's arbitrary key into a known static name.
for (const parser of adapters) for (const kind of ['const', 'let', 'var']) for (const [name, code, unnamed] of [
  ['parameter shadows a literal', "const key = 'name'; export function read(key) { const alias = key; return Array[alias]; }", true],
  ['catch shadows a literal', "const key = 'name'; try { work(); } catch (key) { const alias = key; use(Array[alias]); }", true],
  ['inner literal keeps its own value', "const key = 'name'; function read() { const key = 'of'; const alias = key; return Array[alias]; }", false],
  ['outer alias ignores a parameter shadow', "const key = 'from'; const alias = key; export function read(key) { return Array[alias]; }", false],
]) {
  const program = parser.parseAndScope(code.replaceAll('const ', `${ kind } `));
  const { escapedCtorNames } = collectFileCensus(program.node, [mutationShapesReducer(), escapedCtorReferencesReducer()]);
  check(`${ parser.name }/${ kind }/${ name }/unnamed static`, escapedCtorNames.readsUnnamedStatic('Array'), unnamed);
}

// An unrelated member key cannot name a realm constructor. Its receiver still belongs
// to the ordinary escape census, but must not be expanded again for each stored slot.
for (const parser of adapters) for (const size of [16, 64]) {
  const stores = Array.from({ length: size }, (_, index) => `holder.slot${ index } = receiverMarker.unrelated;`);
  const program = parser.parseAndScope(`function expose(source) {
    const receiverMarker = source; const holder = {};
    ${ stores.join('\n') }
    hand(holder); hand(Map);
  }`).node;
  const original = Map.prototype.get;
  let lookups = 0;
  let census;
  const label = `${ parser.name }/unrelated key/${ size }`;
  try {
    // eslint-disable-next-line no-extend-native -- Count only the synchronous census; restore in finally.
    Map.prototype.get = function (key) {
      if (key === 'receiverMarker' || typeof key === 'string' && key.startsWith('receiverMarker\u0000')) lookups++;
      return original.call(this, key);
    };
    new Map([['receiverMarker', 1]]).get('receiverMarker');
    check(`${ label }/counter control`, lookups, 1);
    lookups = 0;
    census = collectFileCensus(program, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
  } finally {
    // eslint-disable-next-line no-extend-native -- Restore the exact original lookup.
    Map.prototype.get = original;
  }
  check(`${ label }/escape control`, census.escapedCtorNames.has('Map', true), true);
  checkTruthy(`${ label }/receiver lookup budget`, lookups > size && lookups <= 64 + 6 * size, `${ lookups } lookups`);
}

for (const [name, source, trusted] of [
  ['label', 'label: var { Map: M } = globalThis;', true],
  ['labelled block', 'label: { var { Map: M } = globalThis; }', true],
  ['conditional label', 'if (flag) { label: var { Map: M } = globalThis; }', false],
]) runBoth(`alias placement/${ name }`, source, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const recorded = [];
  const result = registerDeclAliasIfSound({
    kind: 'var',
    localName: 'M',
    hint: 'Map',
    stmtPath: path,
    bindingNode: path.node,
    adapter,
    injector: { registerGlobalAlias(...args) { recorded.push(args); } },
  });
  check(`${ label }/placement decision`, result, trusted);
  check(`${ label }/registered once`, recorded.length, 1);
  check(`${ label }/runtime guard`, recorded[0]?.[2].guarded === true, !trusted);
});

finish();
