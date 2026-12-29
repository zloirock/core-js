import { collectPrePassSites as collectBabelPrePassSites, createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { collectPrePassSites, createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import {
  buildNestedParamSynthPlan,
  decidingFallbackLeft,
  flattenFallbackBranches,
  importedReceiverSource,
  walkStaticReceiverChain,
} from '../../packages/core-js-polyfill-provider/detect-usage/destructure.js';
import {
  presenceDecision,
  realmSelectingHostCollapses,
  inlineCallReturnExpression,
  resolveKey,
  resolveObjectName,
  withFreshPresenceQuestion,
} from '../../packages/core-js-polyfill-provider/detect-usage/resolve.js';
import { escapedCtorReferencesReducer, mutationShapesReducer } from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';
import { createUsageHandlerCore } from '../../packages/core-js-polyfill-provider/detect-usage/visitors.js';
import {
  allProxySelectingInit,
  CENSUS_KEY_NAMES,
  collectFileCensus,
  findNearestVarScopeOwner,
  memberChainKeys,
  memberKeyNamesReducer,
  runtimeChainRoot,
  withCanonQuestion,
  withReentrantQuestion,
  withinAliasWalkBudget,
  withTraversalCaches,
} from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { adapters, createChecker, resolvePure } from './harness.mjs';

const { check, checkDeep, checkTruthy, finish } = createChecker('proxy-chain-complexity');

function detectionAdapter(parser, method = 'usage-global', options = {}) {
  return parser.name === 'babel' ? createBabelAdapter({ method, ...options }) : createEstreeAdapter({ method, ...options });
}

// Count source-edge reads, not elapsed time. Querying every prefix must not re-walk
// every suffix. Instrument after parsing so scope construction is outside the budget.
for (const parser of adapters) for (const depth of [8, 64, 128, 256]) {
  const program = parser.parseAndScope(`globalThis${ '.self'.repeat(depth) }.Array;`);
  const paths = parser.collectPaths(program, 'MemberExpression');
  const counter = countReads(paths.map(path => path.node), 'object');
  const label = `${ parser.name }/${ depth }`;
  const adapter = detectionAdapter(parser);
  const proxySegments = new WeakMap();
  for (const path of paths) check(`${ label }/receiver ${ path.node.property.name }`, resolveObjectName({
    objectNode: path.node,
    scope: path.scope,
    adapter,
    path,
    proxySegments,
  }), path.node.property.name);
  checkTruthy(`${ label }/linear proxy resolution`, counter.reads > 0 && counter.reads <= 12 * paths.length, `${ counter.reads } edge reads`);

  counter.reads = 0;
  const roots = new WeakMap();
  for (const path of paths) check(`${ label }/root`, runtimeChainRoot(path.node, roots).name, 'globalThis');
  checkTruthy(`${ label }/linear root index`, counter.reads > 0 && counter.reads <= 2 * paths.length, `${ counter.reads } edge reads`);

  counter.reads = 0;
  const reducer = memberKeyNamesReducer();
  for (const path of paths) reducer.visit(path.node);
  checkDeep(`${ label }/reserved keys`, [...reducer.result().memberKeyNames].sort(), ['Array', 'self']);
  checkTruthy(`${ label }/linear key census`, counter.reads > 0 && counter.reads <= 3 * paths.length, `${ counter.reads } edge reads`);

  counter.reads = 0;
  let claims = 0;
  const core = createUsageHandlerCore({ adapter, method: 'usage-global', onUsage() { claims++; } });
  for (const path of paths) core.emitMemberUsage(path);
  check(`${ label }/all live members claim`, claims, paths.length);
  checkTruthy(`${ label }/handler shares the index`, counter.reads > 0 && counter.reads <= 32 * paths.length, `${ counter.reads } edge reads`);
}

// the build serving every global and static it is asked for
function servedEverywhere(meta) {
  return meta.kind === 'global' ? { kind: 'global', entry: 'x', hintName: meta.name }
    : { kind: 'static', entry: 'x/y', hintName: `${ meta.object }$${ meta.key }` };
}

// A static read off the end of such a run, every hop backed: a member over an unresolved receiver peels the hops
// below it to the binding a guard tests (`realmHopRunBase`), and a member whose receiver resolves asks nothing -
// asked of every member, the peel walked every hop below each of them
for (const parser of adapters) for (const depth of [64, 128, 256]) {
  const program = parser.parseAndScope(`globalThis${ '.self'.repeat(depth) }.Array.from([1]);`);
  const paths = parser.collectPaths(program, 'MemberExpression');
  const counter = countReads(paths.map(path => path.node), 'object');
  let claims = 0;
  const core = createUsageHandlerCore({
    adapter: detectionAdapter(parser),
    method: 'usage-global',
    resolvePure: servedEverywhere,
    onUsage() { claims++; },
  });
  withTraversalCaches(true, () => {
    for (const path of paths) core.emitMemberUsage(path);
  });
  const label = `${ parser.name }/served run/${ depth }`;
  check(`${ label }/all live members claim`, claims, paths.length);
  checkTruthy(`${ label }/linear hop peels`, counter.reads > 0 && counter.reads <= 32 * paths.length, `${ counter.reads } edge reads`);
}

for (const parser of adapters) {
  const adapter = detectionAdapter(parser);
  const program = parser.parseAndScope('globalThis.self.window.Array; function shadow(globalThis) {}');
  const path = parser.pickPath(program, 'MemberExpression');
  const proxySegments = new WeakMap();
  function resolve(extra = {}) {
    return resolveObjectName({ objectNode: path.node, scope: path.scope, adapter, path, proxySegments, ...extra });
  }
  check(`${ parser.name }/warm segment`, resolve(), 'Array');
  const shadow = parser.pickPath(program, 'FunctionDeclaration');
  check(`${ parser.name }/scope is not cached`, resolve({ scope: shadow.scope, path: shadow }), null);
  check(`${ parser.name }/original scope`, resolve(), 'Array');
  const originalMutation = adapter.isMutatedStatic;
  for (const name of ['self', 'window', 'globalThis', 'Array']) {
    adapter.isMutatedStatic = (object, key) => object === 'globalThis' && key === name;
    check(`${ parser.name }/live mutation ${ name }`, resolve(), null);
  }
  adapter.isMutatedStatic = originalMutation;
  check(`${ parser.name }/mutation cleared`, resolve(), 'Array');

  // Computed keys and terminal values keep their live resolver context across hits.
  for (const [source, expected] of [
    ['globalThis.self.window.Array', 'Array'],
    ['globalThis?.self?.window.Array', 'Array'],
    ['(globalThis as any).self.window.Array', 'Array'],
    ['(effect(), globalThis).self.window.Array', 'Array'],
    ['(() => globalThis)().self.window.Array', 'Array'],
    ['globalThis["self"].window.self.Array', 'Array'],
    ['globalThis.unknown.self.window.Array', null],
    ['({ self: globalThis }).self.window.Array', null],
    ['foreign.self.window.Array', null],
  ]) {
    const parsed = parser.parseAndScope(`const value = ${ source };`);
    const use = parser.pickPath(parsed, 'VariableDeclarator').get('init');
    // Oxc wraps optional chains, while Babel exposes the optional member directly.
    const node = use.node.type === 'ChainExpression' ? use.node.expression : use.node;
    const context = { objectNode: node, scope: use.scope, adapter, path: use };
    check(`${ parser.name }/${ source }/uncached`, resolveObjectName(context), expected);
    const cache = new WeakMap();
    for (let pass = 0; pass < 2; pass++) {
      check(`${ parser.name }/${ source }/${ pass }`, resolveObjectName({ ...context, proxySegments: cache }), expected);
    }
  }

  // A reused handler drops the index between files/passes. Pure never indexes the tree
  // it rewrites, so a changed inner hop is visible even without a reset.
  for (const method of ['usage-global', 'usage-pure']) {
    const parsed = parser.parseAndScope('globalThis.self.self.Array.from([]);');
    const members = parser.collectPaths(parsed, 'MemberExpression');
    const [use] = members;
    const metas = [];
    const core = createUsageHandlerCore({ adapter: detectionAdapter(parser, method), method, onUsage: meta => metas.push(meta) });
    core.emitMemberUsage(use);
    check(`${ parser.name }/${ method }/before edit`, metas[0].object, 'Array');
    members.at(-1).node.property.name = 'Math';
    if (method === 'usage-global') core.reset();
    core.emitMemberUsage(use);
    check(`${ parser.name }/${ method }/after edit`, metas.at(-1).object, null);

    const effectful = parser.parseAndScope('(tick(), globalThis).self.Array.from([]);');
    core.reset();
    core.emitMemberUsage(parser.pickPath(effectful, 'MemberExpression'));
    checkDeep(
      `${ parser.name }/${ method }/receiver effects for substitution`,
      (metas.at(-1).sideEffects ?? []).map(effect => effect.callee?.name),
      method === 'usage-pure' ? ['tick'] : [],
    );
  }

  // Root-only queries must not inspect keys; keyed queries retain root-first order and
  // unreadable slots, including the parser-specific wrappers around optional/TS syntax.
  const parsed = parser.parseAndScope('(source as any).first?.[opaque].last;');
  const expr = parser.pickPath(parsed, 'ExpressionStatement').node.expression;
  const chain = memberChainKeys(expr);
  checkDeep(`${ parser.name }/key order`, chain.keys, ['first', null, 'last']);
  check(`${ parser.name }/same root`, runtimeChainRoot(expr), chain.root);
  const sequence = parser.parseAndScope('(effect(), source).first.last;');
  check(
    `${ parser.name }/sequence is a root`,
    runtimeChainRoot(parser.pickPath(sequence, 'ExpressionStatement').node.expression).type,
    'SequenceExpression',
  );
}

// A presence test reads its operand without deciding or walking the selections below it: aliases each
// testing the one before - two chains testing each other, `||` and `&&` spellings alike - would otherwise
// resolve every level twice. Count binding lookups; the depths stay small enough that a doubling walk
// fails rather than hangs.
for (const parser of adapters) for (const depth of [8, 16]) for (const [shape, level] of [
  ['or', i => `const a${ i } = a${ i - 1 } || 0;`],
  ['and', i => `const a${ i } = typeof a${ i - 1 } !== 'undefined' && a${ i - 1 };`],
  ['chain', i => `const a${ i } = typeof a${ i - 1 } !== 'undefined' ? a${ i - 1 } : 0;`],
  ['crossed', i => `const a${ i } = typeof b${ i - 1 } !== 'undefined' ? a${ i - 1 } : 0;
    const b${ i } = typeof a${ i - 1 } !== 'undefined' ? b${ i - 1 } : 0;`],
  // ... and a `||` / `??` over the alias before it: the value canon decides such a fallback only off a global
  // (`decidedSelection` on the adapter), or every level would walk the rest of the chain again - a walk that
  // grows by a power of the depth, so these run at the smaller depth alone
  ['fallback or', i => `const a${ i } = a${ i - 1 } || Set;`],
  ['fallback nullish', i => `const a${ i } = a${ i - 1 } ?? Set;`],
]) {
  if (shape.startsWith('fallback') && depth > 8) continue;
  const levels = Array.from({ length: depth - 1 }, (unused, i) => level(i + 2)).join('\n');
  const program = parser.parseAndScope(`const a1 = typeof Promise !== 'undefined' ? Promise : 0; const b1 = a1;
    ${ levels }\na${ depth }.resolve;\na1.resolve;`);
  const [last, first] = parser.collectPaths(program, 'MemberExpression', p => p.node.property.name === 'resolve');
  // a build guaranteeing every entry, so the tests decide
  const adapter = detectionAdapter(parser, 'usage-pure', { isEntryAvailable: () => true });
  const counter = countLookups(adapter);
  const label = `${ parser.name }/decided ${ shape }/${ depth }`;
  check(
    `${ label }/the first level decides`,
    resolveObjectName({ objectNode: first.node.object, scope: first.scope, adapter, path: first }),
    'Promise',
  );
  counter.lookups = 0;
  resolveObjectName({ objectNode: last.node.object, scope: last.scope, adapter, path: last });
  checkTruthy(`${ label }/linear lookups`, counter.lookups > 0 && counter.lookups <= 4 * depth, `${ counter.lookups } lookups`);
}

// the binding lookups an adapter makes from here on
function countLookups(adapter) {
  const { getBinding } = adapter;
  const counter = { lookups: 0 };
  adapter.getBinding = (...args) => {
    counter.lookups++;
    return getBinding.apply(adapter, args);
  };
  return counter;
}

// the reads of one property of these nodes from here on - the walks' source edges
function countReads(nodes, key) {
  const counter = { reads: 0 };
  for (const node of nodes) {
    const value = node[key];
    Object.defineProperty(node, key, {
      configurable: true,
      enumerable: true,
      get() {
        counter.reads++;
        return value;
      },
    });
  }
  return counter;
}

// Two live arms may read the same alias. Doubling the source depth must not
// expand all paths to the realm at its root.
for (const parser of adapters) for (const depth of [4, 8]) {
  const sources = ['const g0 = globalThis;'];
  for (let at = 1; at <= depth; at++) sources.push(`const g${ at } = flag ? g${ at - 1 } : g${ at - 1 };`);
  const tree = parser.parseAndScope(`${ sources.join('\n') } g${ depth }.Array;`);
  const use = parser.pickPath(tree, 'MemberExpression');
  const adapter = detectionAdapter(parser);
  const counter = countLookups(adapter);
  const value = resolveObjectName({ objectNode: use.node, scope: use.scope, adapter, path: use });
  check(`${ parser.name }/shared alias arms/${ depth }`, value, 'Array');
  checkTruthy(`${ parser.name }/shared alias cost/${ depth }`, counter.lookups <= 20 * depth * depth, `${ counter.lookups } lookups`);
}

// A static presence test can reach the same selection through the receiver,
// a check for undefined or the computed key that names the constructor.
for (const parser of adapters) for (const depth of [4, 6]) for (const shape of ['plain', 'member', 'key']) {
  const sources = [shape === 'key' ? "const g0 = 'Array';" : 'const g0 = globalThis;'];
  const hop = shape === 'member' ? '.self' : '';
  for (let i = 1; i <= depth; i++) sources.push(`const g${ i } = (flag ? g${ i - 1 } : g${ i - 1 })${ hop };`);
  if (shape === 'key') sources.push(`const ctor = globalThis[g${ depth }];`);
  const receiver = shape === 'key' ? 'ctor' : `g${ depth }.Array`;
  const tree = parser.parseAndScope(`${ sources.join('\n') } typeof ${ receiver }.from === 'function' && hit();`);
  const path = parser.pickPath(tree, 'LogicalExpression');
  const adapter = detectionAdapter(parser);
  adapter.served = () => ({ substituted: false });
  const counter = countLookups(adapter);
  const label = `${ parser.name }/presence test/${ shape }/${ depth }`;
  const decision = withCanonQuestion(() => presenceDecision(path.node, { adapter, scope: path.scope, path }));
  check(label, decision?.fold, 'right');
  checkTruthy(`${ label }/binding lookups`, counter.lookups > 0 && counter.lookups <= 24 * depth, String(counter.lookups));
}

// The same key can be queried outside a static read, including the prototype
// fallback and a second test inside the receiver's initializer.
for (const parser of adapters) for (const method of ['usage-global', 'usage-pure']) for (const depth of [4, 6]) {
  const sources = ["const k0 = 'Array';"];
  for (let i = 1; i <= depth; i++) sources.push(`const k${ i } = flag ? k${ i - 1 } : k${ i - 1 };`);
  sources.push(`const ctor = globalThis[k${ depth }]; const r = typeof ctor === 'function' ? ctor : {};`);
  for (const test of [
    "typeof ctor === 'function'",
    'ctor',
    "'from' in ctor",
    "typeof ctor.prototype.at === 'function'",
    "'at' in ctor.prototype",
    "typeof r.from === 'function'",
  ]) {
    const tree = parser.parseAndScope(`${ sources.join('\n') } ${ test } && hit();`);
    const path = parser.pickPath(tree, 'LogicalExpression');
    const adapter = detectionAdapter(parser, method);
    adapter.served = () => ({ substituted: false });
    const counter = countLookups(adapter);
    const label = `${ parser.name }/${ method }/${ test }/${ depth }`;
    const decision = withCanonQuestion(() => presenceDecision(path.node, { adapter, scope: path.scope, path }));
    check(label, decision?.fold, 'right');
    checkTruthy(`${ label }/binding lookups`, counter.lookups > 0 && counter.lookups <= 28 * depth, String(counter.lookups));
  }
}

// A wrapper copies a property in one arm and keeps its container in the other.
// Both reach the same earlier selection through different member histories.
for (const parser of adapters) for (const method of ['usage-global', 'usage-pure']) for (const depth of [8, 12]) {
  const sources = ['const c0 = { G: Array };'];
  for (let i = 1; i <= depth; i++) sources.push(`const c${ i } = flag ? { G: c${ i - 1 }.G } : c${ i - 1 };`);
  const tree = parser.parseAndScope(`${ sources.join('\n') } c${ depth }.G;`);
  const path = parser.collectPaths(tree, 'MemberExpression').at(-1);
  const adapter = detectionAdapter(parser, method);
  const counter = countLookups(adapter);
  const unionSink = method === 'usage-global' ? [] : null;
  const result = withCanonQuestion(() => walkStaticReceiverChain({
    receiverNode: path.node.object,
    walkPath: ['G'],
    scope: path.scope,
    path,
    adapter,
    unionSink,
  }));
  const label = `${ parser.name }/${ method }/copied property/${ depth }`;
  checkDeep(label, [result, unionSink], unionSink ? [null, ['Array']] : ['Array', null]);
  checkTruthy(`${ label }/binding lookups`, counter.lookups > 0 && counter.lookups <= 2 * depth ** 3, String(counter.lookups));
}

// A guard settled from a computed key must ask afresh even at the same
// reentry depth. The inner fallback has already been checked by the outer one.
for (const parser of adapters) {
  const tree = parser.parseAndScope('list[Symbol.iterator || fallback || other];');
  const path = parser.pickPath(tree, 'MemberExpression');
  const adapter = detectionAdapter(parser, 'usage-pure');
  const { property } = path.node;
  function read(node, depth) {
    return resolveKey({ node, computed: true, scope: path.scope, path, adapter, depth });
  }
  let fresh = false;
  let nested;
  let calls = 0;
  adapter.decidedSelection = () => null;
  adapter.served = () => {
    if (fresh) return null;
    if (++calls === 2) {
      fresh = true;
      nested = withFreshPresenceQuestion(() => read(property.left, 1));
      fresh = false;
    }
    return { substituted: false };
  };
  const key = withCanonQuestion(() => withReentrantQuestion(() => read(property, 0), 'census'));
  checkDeep(`${ parser.name }/fresh key during census`, [key, nested], ['Symbol.iterator', null]);
}

// Different calls can reach the same return expression. Count binding lookups
// for both equal branches and branches that reach a shared node at different depths.
for (const parser of adapters) for (const depth of [6, 10]) for (const effect of ['', 'log();']) {
  for (const shape of ['addition', 'template', 'uneven']) {
    const calls = [`function k0() { ${ effect } return ""; }`];
    for (let i = 1; i <= depth; i++) {
      const prev = `k${ i - 1 }()`;
      const other = shape === 'uneven' && i > 1 ? `k${ i - 2 }()` : prev;
      const pair = shape === 'template' ? `\`\${${ prev }}\${${ other }}\`` : `${ prev } + ${ other }`;
      calls.push(`function k${ i }() { ${ effect } return ${ pair }; }`);
    }
    const program = parser.parseAndScope(`${ calls.join('\n') } M["group" + k${ depth }() + "By"] ??= f;`);
    const path = parser.pickPath(program, 'MemberExpression');
    const adapter = detectionAdapter(parser, 'usage-pure');
    const counter = countLookups(adapter);
    const label = `${ parser.name }/computed install/${ depth }/${ effect }/${ shape }`;
    check(label, resolveKey({ member: path.node, scope: path.scope, path, adapter, keepsKeyNode: 'whole' }), 'groupBy');
    const limit = shape === 'uneven' ? 4 * depth ** 2 : 12 * depth;
    checkTruthy(`${ label }/binding lookups`, counter.lookups > 0 && counter.lookups <= limit, String(counter.lookups));
  }
}

// A number stays numeric inside another addition. Only a retained key can
// include the call, and a depth cutoff cannot decide a shallower question.
for (const parser of adapters) {
  const tree = parser.parseAndScope('function k() { log(); return 2; } M[1 + k()] ??= f;');
  const path = parser.pickPath(tree, 'MemberExpression');
  const adapter = detectionAdapter(parser, 'usage-pure');
  const args = { member: path.node, adapter, path, scope: path.scope, keepsKeyNode: 'whole' };
  const values = withCanonQuestion(() => [
    resolveKey({ ...args, depth: 64 }),
    resolveKey(args),
    resolveKey({ ...args, plusOperand: true }),
    resolveKey({ ...args, keepsKeyNode: true }),
    resolveKey({ ...args, depth: 64 }),
  ]);
  checkDeep(`${ parser.name }/shared operands`, values, [null, '3', 3, null, null]);
}

// Lookup and decision-root questions need a private answer per key. A cached
// answer for one argument cannot name a slot in the next argument.
for (const parser of adapters) for (const depth of [6, 10]) {
  const calls = ['function k0() { return ""; }'];
  for (let i = 1; i <= depth; i++) {
    const prev = `k${ i - 1 }`;
    calls.push(`function k${ i }() { return ${ prev }() + ${ prev }(); }`);
  }
  const program = parser.parseAndScope(`${ calls.join('\n') }
    const pick = ({ m }) => m;
    pick({ ["m" + k${ depth }()]: Map }).groupBy(x, f);
    pick({ ["m" + k${ depth }()]: Array }).from(x);`);
  const adapter = detectionAdapter(parser, 'usage-pure');
  const counter = countLookups(adapter);
  const label = `${ parser.name }/shared key/${ depth }`;
  const paths = parser.collectPaths(program, 'MemberExpression');
  const owners = withCanonQuestion(() => paths.map(path => inlineCallReturnExpression({
    node: path.node.object,
    ctx: { scope: path.scope, path, adapter, resolveKey },
  })?.node?.name));
  checkDeep(`${ label }/paired arguments`, owners, ['Map', 'Array']);
  checkTruthy(`${ label }/paired lookups`, counter.lookups > 0 && counter.lookups <= 24 * depth, String(counter.lookups));

  const key = parser.collectPaths(program, 'BinaryExpression').at(-1);
  const args = { node: key.node, computed: true, scope: key.scope, path: key, adapter };
  for (const kind of ['lookup', 'root']) withCanonQuestion(() => {
    for (let i = 0; i < 2; i++) withReentrantQuestion(() => {
      counter.lookups = 0;
      check(`${ label }/${ kind } key`, resolveKey(args), 'm');
      checkTruthy(`${ label }/${ kind } private lookups`, counter.lookups > 0 && counter.lookups <= 12 * depth, String(counter.lookups));
    }, kind);
  });
}

// A write can reach a repeated binding under different sets of active aliases.
// Crossed aliases above a cycle and a depth cutoff must not expand every route.
for (const parser of adapters) for (const shape of ['addition', 'cycle', 'depth', 'uneven']) {
  const keys = [shape === 'cycle' ? 'var k0 = "", b = ""; k0 = b + "x"; b = k0 + "y";' : 'const k0 = "";'];
  if (shape === 'depth') for (let i = 1; i <= 58; i++) keys.push(`const k${ i } = k${ i - 1 };`);
  const root = shape === 'depth' ? 'k58' : 'k0';
  keys.push(`const a0 = ${ root }, b0 = ${ root };`);
  const depth = shape === 'uneven' ? 14 : 10;
  for (let i = 1; i <= depth; i++) {
    const left = `a${ i - 1 }`;
    const right = shape === 'uneven' && i > 1 ? `a${ i - 2 }` : `b${ i - 1 }`;
    if (shape === 'depth') keys.push(`const a${ i } = c ? ${ left } : ${ right }, b${ i } = c ? ${ right } : ${ left };`);
    else keys.push(`const a${ i } = ${ left } + ${ right }, b${ i } = ${ right } + ${ left };`);
  }
  const program = parser.parseAndScope(`${ keys.join('\n') } h[a${ depth }] = f;`);
  const { property } = parser.pickPath(program, 'MemberExpression').node;
  collectFileCensus(program.node, [escapedCtorReferencesReducer()]);
  const names = CENSUS_KEY_NAMES.get(program.node);
  const choice = shape === 'depth';
  const paths = parser.collectPaths(program, choice ? 'ConditionalExpression' : 'BinaryExpression');
  const count = countReads(paths.map(path => path.node), choice ? 'consequent' : 'left');
  const label = `${ parser.name }/write key/${ shape }`;
  checkDeep(label, names(property, false, { knownArms: true }), choice || shape === 'cycle' ? [] : ['']);
  checkTruthy(`${ label }/reads`, count.reads > 0 && count.reads <= 2 * depth ** 2, String(count.reads));
}
// A cyclic arm that stops at one incoming binding can still reach it through
// another. Reusing the first partial answer loses two of the four names.
for (const parser of adapters) {
  const program = parser.parseAndScope(`
    var a = "from", b = "fr";
    if (c) a = b + "";
    if (c) b = a + "";
    const q = b, p = q;
    h[a + p] = f;
  `);
  const { property } = parser.pickPath(program, 'MemberExpression').node;
  collectFileCensus(program.node, [escapedCtorReferencesReducer()]);
  const names = CENSUS_KEY_NAMES.get(program.node);
  checkDeep(`${ parser.name }/distinct cycle paths`, names(property, false, { knownArms: true }), ['fromfr', 'fromfrom', 'frfr', 'frfrom']);
  check(`${ parser.name }/fresh write question`, names(property), null);
}

// A template's static text consumes no further depth at the last alias.
for (const parser of adapters) for (const depth of [64, 65]) {
  const keys = ['const k0 = `from`;'];
  for (let i = 1; i < depth; i++) keys.push(`const k${ i } = k${ i - 1 };`);
  const program = parser.parseAndScope(`${ keys.join('\n') } M[k${ depth - 1 }] ??= f;`);
  const { property } = parser.pickPath(program, 'MemberExpression').node;
  collectFileCensus(program.node, [escapedCtorReferencesReducer()]);
  const names = CENSUS_KEY_NAMES.get(program.node);
  checkDeep(`${ parser.name }/template depth ${ depth }`, names(property), depth === 64 ? ['from'] : null);
}

// The same binding can exhaust the depth budget on one arm but fit on the
// other. Only the addition needs to account for the early enum read.
for (const parser of adapters) {
  const keys = ['const k0 = "from";'];
  for (let i = 1; i <= 64; i++) keys.push(`const k${ i } = k${ i - 1 };`);
  for (const [label, code, expected] of [
    ['depth', `${ keys.join('\n') } h[c ? k64 : k1] = f;`, ['from']],
    ['addition', 'function r() { const k = E.A; return Map[c ? (d ? k : k) : k + ""]; } r(); enum E { A = "groupBy" }', null],
  ]) {
    const program = parser.parseAndScope(code);
    const { property } = parser.pickPath(program, 'MemberExpression', path => path.node.computed).node;
    collectFileCensus(program.node, [escapedCtorReferencesReducer({ preserveRealmReads: true })]);
    const names = CENSUS_KEY_NAMES.get(program.node);
    const actual = label === 'depth' ? names(property, false, { knownArms: true }) : names(property, true);
    checkDeep(`${ parser.name }/shared key/${ label }`, actual, expected);
  }
}

// Even a hit must report the names it tested to its caller.
for (const parser of adapters) {
  const program = parser.parseAndScope(`
    var a = b, b = d, c = e;
    if (flag) c = "x";
    var d = c;
    if (flag) d = b + "of";
    var e = b, g = a;
    h[c + g] = f;
  `);
  const { property } = parser.pickPath(program, 'MemberExpression').node;
  collectFileCensus(program.node, [escapedCtorReferencesReducer({ preserveRealmReads: true })]);
  const names = CENSUS_KEY_NAMES.get(program.node);
  checkDeep(`${ parser.name }/nested cycle checks`, names(property, false, { knownArms: true }), ['xx']);
}

// The same source expression can be handed to two bindings through a pattern,
// even when its identifier occurs only once in the file.
for (const parser of adapters) for (const array of [false, true]) {
  const keys = ['const k0 = "";'];
  for (let i = 1; i <= 12; i++) {
    const prev = `k${ i - 1 }`;
    keys.push(
      array
        ? `const o${ i } = [${ prev }], [a${ i }] = o${ i }, [b${ i }] = o${ i };`
        : `const o${ i } = { x: ${ prev } }, { x: a${ i }, x: b${ i } } = o${ i };`,
      `const k${ i } = a${ i } + b${ i };`,
    );
  }
  const program = parser.parseAndScope(`${ keys.join('\n') } h[k12] = f;`);
  const { property } = parser.pickPath(program, 'MemberExpression').node;
  collectFileCensus(program.node, [escapedCtorReferencesReducer()]);
  const names = CENSUS_KEY_NAMES.get(program.node);
  const paths = parser.collectPaths(program, 'BinaryExpression');
  const count = countReads(paths.map(path => path.node), 'left');
  const label = `${ parser.name }/shared pattern key/${ array }`;
  checkDeep(label, names(property), ['']);
  checkTruthy(`${ label }/reads`, count.reads > 0 && count.reads <= 3 * paths.length, String(count.reads));
}

// Doubling a nonempty string can exceed the engine limit in a small source.
// Stop on excessive work before an accidental loss of sharing can hang the test.
for (const parser of adapters) for (const template of [true, false]) {
  const keys = ['const k0 = "x";'];
  for (let i = 1; i <= 29; i++) {
    const prev = `k${ i - 1 }`;
    const pair = template ? `\`\${${ prev }}\${${ prev }}\`` : `${ prev } + ${ prev }`;
    keys.push(`const k${ i } = ${ pair };`);
  }
  const program = parser.parseAndScope(`${ keys.join('\n') } M[k29] ??= f;`);
  const path = parser.pickPath(program, 'MemberExpression');
  const adapter = detectionAdapter(parser, 'usage-pure');
  let visits = 0;
  const leaf = program.node.body[0].declarations[0].init;
  Object.defineProperty(leaf, 'value', {
    configurable: true,
    get() {
      if (++visits > 100) throw new Error('Repeated key expansion');
      return 'x';
    },
  });
  const label = `${ parser.name }/string limit/${ template }`;
  check(`${ label }/read`, resolveKey({ member: path.node, scope: path.scope, path, adapter }) === null, true);
  collectFileCensus(program.node, [escapedCtorReferencesReducer()]);
  check(`${ label }/write`, CENSUS_KEY_NAMES.get(program.node)(path.node.property) === null, true);
}

// A logical key asks for both the name and its symbol source. In a cycle of
// copies, a second visit to the same slot must not enumerate every route to it.
for (const parser of adapters) for (const depth of [4, 5]) {
  const keys = ["const k0 = 'Array';"];
  const symbols = ['const s0 = Symbol.iterator;'];
  const pair = ['let a = { G: Array }, b = { G: Map };'];
  const ring = Array.from({ length: depth }, (_, i) => `let c${ i } = { G: Array };`);
  for (let i = 1; i <= depth; i++) {
    const prev = i - 1;
    keys.push(`const k${ i } = flag ? k${ prev } : k${ prev };`);
    symbols.push(`const s${ i } = s${ prev } || '@@iterator';`);
    pair.push(`if (f${ i }) a = { G: b.G }; if (g${ i }) b = { G: a.G };`);
    ring.push(`if (f${ i }) c${ prev } = flag ? { G: c${ i % depth }.G } : c${ i % depth };`);
  }

  for (const [label, source] of [
    ['symbol', `${ symbols.join('\n') } list[s${ depth }];`],
    ['pair', `${ pair.join('\n') } a.G;`],
    ['ring', `${ ring.join('\n') } c0.G;`],
  ]) {
    const adapter = detectionAdapter(parser);
    adapter.served = () => ({ substituted: false });
    const tree = parser.parseAndScope(source);
    const path = parser.collectPaths(tree, 'MemberExpression').at(-1);
    const counter = countLookups(adapter);
    const unionSink = [];
    const result = withCanonQuestion(() => label === 'symbol'
      ? resolveKey({ node: path.node.property, computed: true, scope: path.scope, path, adapter })
      : walkStaticReceiverChain({ receiverNode: path.node.object, walkPath: ['G'], scope: path.scope, path, adapter, unionSink }));
    const name = `${ parser.name }/${ label }/${ depth }`;
    const expected = label === 'pair' ? ['Array', 'Map'] : ['Array'];
    if (label === 'symbol') check(name, result, 'Symbol.iterator');
    else {
      check(name, result, 'Array');
      checkDeep(`${ name }/reachable owners`, [...new Set([result, ...unionSink])].sort(), expected);
    }
    const limit = label === 'ring' ? 5 * depth ** 3 : 16 * depth ** 2;
    checkTruthy(`${ name }/binding lookups`, counter.lookups > 0 && counter.lookups <= limit, String(counter.lookups));
  }

  // Presence checks inside a computed write must not borrow another site's answer.
  for (const [label, write] of [
    ['computed', `globalThis[k${ depth }].from = shim;`],
    ['tested', `const ctor = globalThis[k${ depth }]; const key = typeof ctor.from === 'function' ? 'from' : 'of'; Array[key] = shim;`],
  ]) {
    const program = parser.parseAndScope(`${ keys.join('\n') } ${ write }`);
    const census = collectFileCensus(program.node, [mutationShapesReducer()]);
    let mutated = null;
    const adapter = detectionAdapter(parser, 'usage-pure', { resolvePure, getMutatedStatics: () => mutated });
    const counter = countLookups(adapter);
    mutated = withTraversalCaches(true, () => (parser.name === 'babel'
      ? collectBabelPrePassSites(program, adapter, census)
      : collectPrePassSites({ ast: program.node, adapter, census, collectMutations: true })).mutated);
    const name = `${ parser.name }/${ label } write/${ depth }`;
    check(name, adapter.isMutatedStatic('Array', 'from'), true);
    checkTruthy(`${ name }/binding lookups`, counter.lookups > 0 && counter.lookups <= 36 * depth, String(counter.lookups));
  }
}

// A receiver that cannot use a second static presence test can still resolve
// outside the first test. Its answer cannot decide a sibling prototype read either.
for (const parser of adapters) {
  const adapter = detectionAdapter(parser, 'usage-pure');
  adapter.served = () => ({ substituted: true });
  const tree = parser.parseAndScope(`
    const g0 = globalThis;
    const g1 = typeof g0.Array == 'function' ? g0 : {};
    const g2 = typeof g1.Array == 'function' ? g1 : {};
    export const out = (typeof g2.Array.from == 'function' ? g2 : g2).Array.from(list);
  `);
  const path = parser.collectPaths(tree, 'ConditionalExpression').at(-1);
  const ctx = { adapter, scope: path.scope, path };
  checkDeep(`${ parser.name }/outer receiver`, withCanonQuestion(() => [
    presenceDecision(path.node, ctx),
    resolveObjectName({ ...ctx, objectNode: path.node }),
  ]), [null, 'globalThis']);

  const sibling = parser.parseAndScope(`
    const g0 = globalThis;
    const g1 = flag ? g0 : g0;
    export const out = (typeof g1.Array.from == 'function' && typeof g1.Promise.prototype.finally == 'function') ? 1 : 2;
  `);
  const test = parser.collectPaths(sibling, 'ConditionalExpression').at(-1);
  const decision = withCanonQuestion(() => presenceDecision(test.node, { adapter, scope: test.scope, path: test }));
  check(`${ parser.name }/sibling prototype`, decision, null);
}

// Looking for the source of a member crosses conditional initializers too. Branches
// of a diamond share the same two bindings at the preceding level.
for (const parser of adapters) for (const depth of [4, 8, 12]) {
  const sources = ['const a0 = globalThis, b0 = a0;'];
  for (let at = 1; at <= depth; at++) {
    sources.push(`const a${ at } = flag ? a${ at - 1 } : b${ at - 1 }, b${ at } = flag ? b${ at - 1 } : a${ at - 1 };`);
  }
  const tree = parser.parseAndScope(`${ sources.join('\n') } a${ depth }.Array;`);
  const path = parser.pickPath(tree, 'MemberExpression');
  const adapter = detectionAdapter(parser);
  const counter = countLookups(adapter);
  const label = `${ parser.name }/shared receiver initializers/${ depth }`;
  check(label, importedReceiverSource(path.node, { adapter, scope: path.scope, path }), 'Array');
  checkTruthy(`${ label }/binding lookups`, counter.lookups > 0 && counter.lookups <= 4 * depth * depth, `${ counter.lookups } lookups`);
}

// The second arm takes an extra alias hop to the same initializer. Its different guard
// size and remaining depth still allow the common part of the proof to be reused.
for (const parser of adapters) for (const depth of [4, 8, 12]) {
  const sources = ['const a0 = globalThis, b0 = a0;'];
  for (let at = 1; at <= depth; at++) {
    sources.push(`const a${ at } = flag ? a${ at - 1 } : b${ at - 1 }, b${ at } = a${ at };`);
  }
  const tree = parser.parseAndScope(`${ sources.join('\n') } a${ depth }.Array;`);
  const path = parser.pickPath(tree, 'MemberExpression');
  const adapter = detectionAdapter(parser);
  const counter = countLookups(adapter);
  const label = `${ parser.name }/unequal alias arms/${ depth }`;
  check(label, resolveObjectName({ objectNode: path.node, adapter, scope: path.scope, path }), 'Array');
  checkTruthy(`${ label }/binding lookups`, counter.lookups > 0 && counter.lookups <= 60 * depth, `${ counter.lookups } lookups`);
}

// These wrappers reach the same selection through different receiver paths.
for (const parser of adapters) for (const [shape, wrap] of [
  ['member', arm => `(${ arm }).self`],
  ['call', arm => `(() => ${ arm })()`],
  ['assignment', arm => `(tmp = ${ arm })`],
]) for (const depth of [3, 6]) {
  const sources = ['let tmp; const a0 = globalThis, b0 = a0;'];
  for (let i = 1; i <= depth; i++) {
    sources.push(`const a${ i } = ${ wrap(`flag ? a${ i - 1 } : b${ i - 1 }`) }, b${ i } = ${ wrap(`flag ? b${ i - 1 } : a${ i - 1 }`) };`);
  }
  const tree = parser.parseAndScope(`${ sources.join('\n') } a${ depth }.Array;`);
  const path = parser.collectPaths(tree, 'MemberExpression').at(-1);
  const adapter = detectionAdapter(parser);
  const counter = countLookups(adapter);
  const label = `${ parser.name }/wrapped selection/${ shape }/${ depth }`;
  check(label, resolveObjectName({ objectNode: path.node, adapter, scope: path.scope, path }), 'Array');
  checkTruthy(`${ label }/binding lookups`, counter.lookups > 0 && counter.lookups <= 60 * depth, String(counter.lookups));
}

// Each consumer folds earlier member initializers. Their source reads must share
// answers without letting a warmed prefix extend the alias budget.
for (const parser of adapters) for (const [depth, shape] of [
  [128, 'plain'],
  [256, 'plain'],
  [128, 'parentheses'],
  [128, 'cast'],
  [128, 'optional'],
  [128, 'optional cast'],
  [256, 'optional'],
]) {
  const access = shape.startsWith('optional') ? '?.self' : '.self';
  const links = Array.from({ length: depth }, (unused, i) => {
    let init = `a${ i }${ access }`;
    if (shape === 'parentheses') init = `((a${ i }).self)`;
    else if (shape.endsWith('cast')) init = `(a${ i } as any)${ access } as any`;
    return `var a${ i + 1 } = ${ init };`;
  }).join('\n');
  const tree = parser.parseAndScope(`var a0 = globalThis; ${ links } a${ depth }.Array;`);
  const paths = parser.collectPaths(tree, parser.name === 'babel' ? 'MemberExpression|OptionalMemberExpression' : 'MemberExpression');
  const adapter = detectionAdapter(parser);
  const counter = countLookups(adapter);
  const results = withCanonQuestion(() => paths.map(path => walkStaticReceiverChain({
    receiverNode: path.node.object,
    walkPath: [path.node.property.name],
    scope: path.scope,
    path,
    adapter,
  })));
  const label = `${ parser.name }/folded initializer/${ depth }/${ shape }`;
  check(`${ label }/visits`, paths.length, depth + 1);
  check(label, results.at(-1), depth === 128 ? 'Array' : null);
  checkTruthy(`${ label }/binding lookups`, counter.lookups > 0 && counter.lookups <= 400 * depth, String(counter.lookups));
}

// Each half fits the alias budget. A deep read cannot poison a shorter one, and
// warming a shared initializer must not buy a deeper read extra steps.
for (const parser of adapters) {
  function chain(name, root) {
    return Array.from({ length: 36 }, (unused, i) => `const ${ name }${ i } = ${ i ? name + (i - 1) : root };`).join('\n');
  }
  const adapter = detectionAdapter(parser);
  for (const init of ['c35', 'flag ? c35 : c35']) {
    const tree = parser.parseAndScope(`${ chain('c', 'globalThis') } const a = ${ init }; ${ chain('d', 'a') } [a, d35];`);
    const path = parser.pickPath(tree, 'ArrayExpression');
    const [short, long] = path.node.elements;
    function read(objectNode) {
      return resolveObjectName({ objectNode, scope: path.scope, path, adapter });
    }
    checkDeep(`${ parser.name }/deep first/${ init }`, withCanonQuestion(() => [read(long), read(short)]), [null, 'globalThis']);
    checkDeep(`${ parser.name }/short first/${ init }`, withCanonQuestion(() => [read(short), read(long)]), ['globalThis', null]);
  }
  const tree = parser.parseAndScope(`${ chain('c', 'globalThis') } const t = c35;
    const k1 = flag1 ? t.Symbol.iterator : t.Symbol.iterator, k2 = flag2 ? t.Symbol.iterator : t.Symbol.iterator; [k1, k2];`);
  const path = parser.pickPath(tree, 'ArrayExpression');
  const [first, second] = parser.collectPaths(tree, 'ConditionalExpression');
  function key({ node }) {
    return resolveKey({ node, computed: true, scope: path.scope, path, adapter });
  }
  function deepKey(depth) {
    return depth ? withinAliasWalkBudget(() => deepKey(depth - 1)) : key(second);
  }
  check(`${ parser.name }/cold key at depth`, deepKey(35), null);
  const warmed = withCanonQuestion(() => [key(first), key(second), deepKey(35)]);
  checkDeep(`${ parser.name }/warm key at depth`, warmed, ['Symbol.iterator', 'Symbol.iterator', null]);
}

// Without a scoped read surface, a failed left operand still decides the whole OR.
for (const parser of adapters) {
  const tree = parser.parseAndScope(`root${ ' || globalThis'.repeat(12) };`);
  const outer = tree.node.body[0].expression;
  let left = outer;
  while (left.left) left = left.left;
  const count = countReads([left], 'name');
  check(`${ parser.name }/unknown realm`, allProxySelectingInit(outer, { adapter: {}, injectorState: {} }), false);
  check(`${ parser.name }/unknown realm reads`, count.reads, 1);
}

// a selection over aliases crossing over each other at every level (`aI = bJ || aJ`, `bI = aJ || bJ`):
// the realm-selection walk of the value canon asks the left whether it is the realm, and a left that
// is not decides the walk on its own. walked into the right as well, every level resolved both
// aliases of the level below, which doubles per level; the depths stay small enough that it fails fast
for (const parser of adapters) for (const method of ['usage-global', 'usage-pure']) for (const depth of [8, 16]) {
  const levels = Array.from({ length: depth - 1 }, (unused, k) => {
    const i = k + 2;
    return `const a${ i } = b${ i - 1 } || a${ i - 1 };\nconst b${ i } = a${ i - 1 } || b${ i - 1 };`;
  }).join('\n');
  const program = parser.parseAndScope(`const a1 = globalThis.Map || globalThis.Set; const b1 = a1;\n${ levels }\na${ depth }.groupBy;`);
  const use = parser.pickPath(program, 'MemberExpression', path => path.node.property.name === 'groupBy');
  const adapter = detectionAdapter(parser, method);
  const counter = countLookups(adapter);
  const label = `${ parser.name }/${ method }/crossed aliases/${ depth }`;
  // neither alias of a crossed level is the realm or one constructor: the build serves neither realm read,
  // so the levels select between two
  check(`${ label }/names nothing`, resolveObjectName({ objectNode: use.node.object, scope: use.scope, adapter, path: use }), null);
  checkTruthy(`${ label }/linear lookups`, counter.lookups > 0 && counter.lookups <= 6 * depth, `${ counter.lookups } lookups`);
}

// ... and the visit of a member read off such an alias, crossed or plain (`aI = aJ || Set`): the meta, the
// union of the values the alias may hold and the constructor candidates each resolve the alias of every
// level, which walks the levels below it, so the value an alias holds is kept per node in a read-only
// traversal (`canonAnswerTable`) and each level is walked once
for (const parser of adapters) for (const [shape, level] of [
  ['crossed', i => `const a${ i } = b${ i - 1 } || a${ i - 1 };\nconst b${ i } = a${ i - 1 } || b${ i - 1 };`],
  ['plain', i => `const a${ i } = a${ i - 1 } || Set;`],
]) for (const depth of [16, 32]) {
  const levels = Array.from({ length: depth - 1 }, (unused, k) => level(k + 2)).join('\n');
  const program = parser.parseAndScope(`const a1 = globalThis.Map || globalThis.Set; const b1 = a1;\n${ levels }\na${ depth }.groupBy;`);
  const use = parser.pickPath(program, 'MemberExpression', path => path.node.property.name === 'groupBy');
  const adapter = detectionAdapter(parser);
  const counter = countLookups(adapter);
  const claims = [];
  const core = createUsageHandlerCore({ adapter, method: 'usage-global', onUsage: meta => claims.push(meta) });
  withTraversalCaches(true, () => core.emitMemberUsage(use));
  const label = `${ parser.name }/alias visit/${ shape }/${ depth }`;
  checkDeep(`${ label }/both constructors`, [...new Set(claims.map(meta => meta.object).filter(Boolean))].sort(), ['Map', 'Set']);
  checkTruthy(`${ label }/linear lookups`, counter.lookups > 0 && counter.lookups <= 200 * depth, `${ counter.lookups } lookups`);
}

// ... and an alias chain whose every left is a realm read the build does not serve (`aI =
// globalThis.WeakRef || aJ`): the transform asks every level, and a level whose left failed the realm
// walk walked the alias on its right - the whole rest of the chain - again. usage-global, where every
// member visit resolves the receiver it reads; both spellings of the fallback
for (const parser of adapters) for (const [shape, level] of [
  ['or', i => `const a${ i } = globalThis.WeakRef || a${ i - 1 };`],
  ['nullish', i => `const a${ i } = globalThis.FinalizationRegistry ?? a${ i - 1 };`],
]) for (const depth of [16, 32]) {
  const levels = Array.from({ length: depth }, (unused, i) => level(i + 1)).join('\n');
  const program = parser.parseAndScope(`const a0 = globalThis.WeakRef || Array;\n${ levels }\nuse(a${ depth }.from(list));`);
  const adapter = detectionAdapter(parser);
  const counter = countLookups(adapter);
  const claims = [];
  const core = createUsageHandlerCore({ adapter, method: 'usage-global', onUsage: meta => claims.push(meta) });
  let missed = 0;
  withTraversalCaches(true, () => {
    for (const path of parser.collectPaths(program, 'MemberExpression')) {
      const before = claims.length;
      core.emitMemberUsage(path);
      if (claims.length === before) missed++;
    }
  });
  const label = `${ parser.name }/realm-left aliases/${ shape }/${ depth }`;
  check(`${ label }/every member claims`, missed, 0);
  checkTruthy(`${ label }/final alias resolves Array.from`, claims.some(meta => meta.object === 'Array' && meta.key === 'from'));
  checkTruthy(`${ label }/linear lookups`, counter.lookups <= 100 * depth, `${ counter.lookups } lookups`);
}

// a `||` chain of realm reads: a level decides by its left, which holds every level below it, and the
// walk answering that is kept per node (`canonAnswerTable`), so a question asking each level in turn
// - the host collapse of usage-pure descending the chain, the visits of usage-global, one per level of
// the read-only traversal and anchored on one left spine (`canonContextPath`) - walks every level once.
// count the left edges the walks read
for (const parser of adapters) for (const depth of [16, 32]) {
  const chain = Array.from({ length: depth }, () => 'globalThis.WeakRef').join(' || ');
  {
    const program = parser.parseAndScope(`const { of, deep: { a } } = ${ chain } || (log(), F);`);
    const host = parser.pickPath(program, 'VariableDeclarator');
    const counter = countReads(parser.collectPaths(program, 'LogicalExpression').map(path => path.node), 'left');
    const adapter = detectionAdapter(parser, 'usage-pure');
    const label = `${ parser.name }/realm-read selection/host/${ depth }`;
    // a read the build does not serve may be undefined, so no level collapses onto the realm
    checkDeep(`${ label }/no collapse`, realmSelectingHostCollapses(host.node, { scope: host.scope, adapter, path: host }), []);
    checkTruthy(`${ label }/linear left reads`, counter.reads <= 10 * depth, `${ counter.reads } reads`);
  }
  // ... and the visits over such a chain, where every right may run, and over one of a global core-js
  // extends in place, which every engine carries: there the left decides every level
  for (const [read, decided] of [[chain, false], [chain.replaceAll('WeakRef', 'Array'), true]]) {
    const program = parser.parseAndScope(`use(${ read } || (log(), F));`);
    const selections = parser.collectPaths(program, 'LogicalExpression');
    const counter = countReads(selections.map(path => path.node), 'left');
    const adapter = detectionAdapter(parser);
    const core = createUsageHandlerCore({ adapter, method: 'usage-global', onUsage() { /* claims are not counted */ } });
    const dead = withTraversalCaches(true, () => selections.map(path => core.deadBranchOf(path)));
    const label = `${ parser.name }/realm-read selection/visits/${ decided ? 'decided' : 'undecided' }/${ depth }`;
    check(`${ label }/dead rights`, dead.filter(branch => branch?.skip === 'right').length, decided ? depth : 0);
    checkTruthy(`${ label }/linear left reads`, counter.reads <= 6 * depth, `${ counter.reads } reads`);
  }
}

// ... and the visit of one level of such a chain in usage-pure, where no traversal keeps an answer: what
// its left decides is read from the chain's root, which keys the answer (`canonContextPath`). anchored at
// the level itself, every lookup of a leaf below it climbed the levels above it again - realm reads the
// build does not serve, an alias, both spellings of the fallback. count the type tests on the levels
for (const parser of adapters) for (const [shape, leaf, operator] of [
  ['realm reads', 'globalThis.WeakRef', '||'],
  ['alias', 'maybe', '||'],
  ['nullish', 'globalThis.Int8Array', '??'],
]) for (const depth of [32, 64]) {
  const chain = Array.from({ length: depth }, () => leaf).join(` ${ operator } `);
  const program = parser.parseAndScope(`const maybe = make(); use(${ chain } ${ operator } F);`);
  const selections = parser.collectPaths(program, 'LogicalExpression');
  const counter = countReads(selections.map(path => path.node), 'type');
  const adapter = detectionAdapter(parser, 'usage-pure');
  const core = createUsageHandlerCore({ adapter, method: 'usage-pure', onUsage() { /* claims are not counted */ } });
  const label = `${ parser.name }/selection level visit/${ shape }/${ depth }`;
  check(`${ label }/the right may run`, core.deadBranchOf(selections[selections.length >> 1]), null);
  checkTruthy(`${ label }/linear type tests`, counter.reads <= 50 * depth, `${ counter.reads } reads`);
}

// ... and the visits of every level in turn, as the traversal makes them: the left operand of a level is
// entered right after the level, with nothing rewritten in between, so the question scope one level asked
// in serves the next (`withCanonQuestion`) and each level is walked once - realm reads the build does not
// serve, and the nullish spelling. count the left edges the questions read
for (const parser of adapters) for (const [shape, leaf, operator, last] of [
  ['realm reads', 'globalThis.WeakRef', '||', 'F'],
  ['nullish', 'globalThis.Int8Array', '??', 'Int8Array'],
]) for (const depth of [32, 64]) {
  const program = parser.parseAndScope(`use(${ Array.from({ length: depth }, () => leaf).join(` ${ operator } `) } ${ operator } ${ last });`);
  const selections = parser.collectPaths(program, 'LogicalExpression');
  const counter = countReads(selections.map(path => path.node), 'left');
  const adapter = detectionAdapter(parser, 'usage-pure');
  const core = createUsageHandlerCore({ adapter, method: 'usage-pure', onUsage() { /* claims are not counted */ } });
  const label = `${ parser.name }/selection level visits/${ shape }/${ depth }`;
  checkDeep(`${ label }/every right may run`, selections.map(path => core.deadBranchOf(path)).filter(Boolean), []);
  checkTruthy(`${ label }/linear left reads`, counter.reads <= 10 * depth, `${ counter.reads } reads`);
}

// ... and a level visited after another entry, which may have rewritten what the level decides by, asks
// in a fresh scope: a member visit of usage-pure rewrites the tree, here the level's left in place - a
// global name every engine carries turned into an unknown one
for (const parser of adapters) {
  const program = parser.parseAndScope('use((Array || x) || F); globalThis.Map;');
  const [outer, inner] = parser.collectPaths(program, 'LogicalExpression');
  const member = parser.pickPath(program, 'MemberExpression', path => path.node.property.name === 'Map');
  const adapter = detectionAdapter(parser, 'usage-pure');
  const core = createUsageHandlerCore({ adapter, method: 'usage-pure', onUsage() { /* claims are not counted */ } });
  const label = `${ parser.name }/selection level after another entry`;
  check(`${ label }/the outer left decides`, core.deadBranchOf(outer)?.skip, 'right');
  core.emitMemberUsage(member);
  inner.node.left.name = 'unknown';
  check(`${ label }/the inner right may run as rewritten`, core.deadBranchOf(inner), null);
}

// ... and over a SERVED left (`globalThis.Map || ...`) every level is decided: the right of each is dead
// text and the operand a level yields is the one its left decides down the chain (`decidingFallbackLeft`),
// asked by a descent of every level and kept per node too. the branch walk of usage-pure descends the
// chain level by level, and the mirror plan pairs each dead right with the leaves its left holds
for (const parser of adapters) for (const depth of [16, 32]) {
  const chain = Array.from({ length: depth }, () => 'globalThis.Map').join(' || ');
  {
    const program = parser.parseAndScope(`use(${ chain } || F);`);
    const selections = parser.collectPaths(program, 'LogicalExpression');
    const [root] = selections;
    const counter = countReads(selections.map(path => path.node), 'left');
    const adapter = detectionAdapter(parser, 'usage-pure', { isEntryAvailable: () => true });
    const branches = flattenFallbackBranches({ node: root.node, key: 'groupBy', scope: root.scope, adapter, path: root });
    const label = `${ parser.name }/served selection/branches/${ depth }`;
    checkDeep(`${ label }/the leftmost read alone`, branches.map(branch => branch.object), ['Map']);
    checkTruthy(`${ label }/linear left reads`, counter.reads <= 10 * depth, `${ counter.reads } reads`);
    // ... and one ask of the outermost level, outside any descent, follows the decided chain down once
    counter.reads = 0;
    const decided = decidingFallbackLeft(root.node, { scope: root.scope, adapter, path: root });
    check(`${ label }/the leftmost read decides`, decided?.type === 'MemberExpression' && decided.property.name, 'Map');
    checkTruthy(`${ label }/linear deciding left reads`, counter.reads <= 6 * depth, `${ counter.reads } reads`);
  }
  {
    const program = parser.parseAndScope(`const { groupBy, deep: { a } } = ${ chain } || (log(), F);`);
    const leafPatternPath = parser.pickPath(program, 'ObjectPattern', path => path.parentPath.node.type === 'VariableDeclarator');
    const counter = countReads(parser.collectPaths(program, 'LogicalExpression').map(path => path.node), 'left');
    const adapter = detectionAdapter(parser, 'usage-pure', { isEntryAvailable: () => true });
    const plan = buildNestedParamSynthPlan({
      leafPatternPath,
      adapter,
      meta: { kind: 'property', object: 'Map', key: 'groupBy', placement: 'static' },
      resolvePure(meta) {
        if (meta.kind === 'global') return meta.name === 'Map' ? { kind: 'global', entry: 'map', hintName: 'Map' } : null;
        return meta.key === 'groupBy' ? { kind: 'static', entry: 'map/group-by', hintName: 'Map$groupBy' } : null;
      },
    });
    const label = `${ parser.name }/served selection/mirror/${ depth }`;
    check(`${ label }/one target`, plan?.targets?.length, 1);
    check(`${ label }/every right gives way`, plan?.targets?.[0]?.deadFallbacks?.length, depth);
    checkTruthy(`${ label }/linear left reads`, counter.reads <= 6 * depth, `${ counter.reads } reads`);
  }
}

// ... and a chain whose every right a visit reads nothing in - a name no polyfillable global goes by, a plain
// literal: a decision there could only skip what usage-global visits to no effect, so no level is asked
for (const parser of adapters) for (const depth of [16, 32]) {
  const locals = Array.from({ length: depth }, (unused, k) => `var p${ k } = [${ k }];`).join('\n');
  const chain = Array.from({ length: depth }, (unused, k) => `p${ k }`).join(' || ');
  const program = parser.parseAndScope(`${ locals }\nuse(${ chain } || 0);`);
  const selections = parser.collectPaths(program, 'LogicalExpression');
  const counter = countReads(selections.map(path => path.node), 'left');
  const core = createUsageHandlerCore({
    adapter: detectionAdapter(parser),
    method: 'usage-global',
    onUsage() { /* claims are not counted */ },
  });
  const dead = withTraversalCaches(true, () => selections.map(path => core.deadBranchOf(path)));
  const label = `${ parser.name }/selection of plain rights/${ depth }`;
  check(`${ label }/nothing skipped`, dead.filter(Boolean).length, 0);
  check(`${ label }/no level asked`, counter.reads, 0);
}

// a binding lookup from every level of a nested selection climbs to its scope owner, and the operands
// and parens of a selection open no scope: a read-only traversal shares the climb through them like a
// member run (`memberContextPath`). count the type tests the climbs make on the selection's nodes
for (const parser of adapters) for (const depth of [32, 64]) {
  let selection = 'Array';
  for (let i = 0; i < depth; i++) selection = `(globalThis.WeakRef || ${ selection })`;
  const program = parser.parseAndScope(`use(${ selection }.from(list));`);
  const members = parser.collectPaths(program, 'MemberExpression');
  const links = [...parser.collectPaths(program, 'LogicalExpression'), ...parser.collectPaths(program, 'ParenthesizedExpression')];
  const counter = countReads(links.map(path => path.node), 'type');
  const owners = withTraversalCaches(true, () => new Set(members.map(path => findNearestVarScopeOwner(path)?.node.type)));
  const label = `${ parser.name }/nested selection climbs/${ depth }`;
  checkDeep(`${ label }/program owner`, [...owners], ['Program']);
  checkTruthy(`${ label }/linear type tests`, counter.reads <= 40 * depth, `${ counter.reads } reads`);
}

// ... and outside such a traversal, the type of a call over a long selection - left- or right-nested -
// is one question (`withCanonQuestion`), which shares the climbs as well: the union over the branches
// looks every branch up from its own place in the selection, and each lookup climbed the selection again
for (const parser of adapters) for (const [shape, build] of [
  ['left', depth => `(${ Array.from({ length: depth }, () => 'globalThis.Map').join(' || ') } || F)`],
  ['right', depth => Array.from({ length: depth }).reduce(selection => `(globalThis.Map || ${ selection })`, 'Set')],
]) for (const depth of [32, 64]) {
  function callType(levels, counted = false) {
    const program = parser.parseAndScope(`use(${ build(levels) }.groupBy(list, key));`);
    const call = parser.pickPath(program, 'CallExpression', path => path.node.callee.property?.name === 'groupBy');
    const counter = counted ? countReads(parser.collectPaths(program, 'LogicalExpression').map(path => path.node), 'type') : null;
    return { type: parser.makeResolver().resolveNodeType(call), counter };
  }
  const { type, counter } = callType(depth, true);
  const label = `${ parser.name }/selection call type/${ shape }/${ depth }`;
  // a level repeating the operand beside it selects the same value, so the depth changes no type
  checkDeep(`${ label }/the type of one level`, type, callType(1).type);
  checkTruthy(`${ label }/linear type tests`, counter.reads <= 500 * depth, `${ counter.reads } reads`);
}

// the branches the usage-global union dispatches for the receiver `use` reads
function aliasUnion(parser, use) {
  return flattenFallbackBranches({
    node: use.node.object,
    key: 'groupBy',
    scope: use.scope,
    adapter: detectionAdapter(parser),
    path: use,
    followAliasLeaves: true,
    includeUnresolved: true,
  });
}

// the usage-global union of a receiver follows alias leaves into the values they select, and aliases
// crossing over each other - over two realm reads the build does not serve, so every right may run -
// reach every value once per path: one arm flattened is the whole of its branches for the union, which
// reads them as a set. count the branches handed to dispatch, and the same set through a cycle the walk cuts
for (const parser of adapters) {
  for (const depth of [6, 10]) {
    const levels = Array.from({ length: depth - 1 }, (unused, k) => {
      const i = k + 2;
      return `const a${ i } = b${ i - 1 } || a${ i - 1 };\nconst b${ i } = a${ i - 1 } || b${ i - 1 };`;
    }).join('\n');
    const program = parser.parseAndScope(`const a1 = globalThis.Map || globalThis.Set; const b1 = a1;\n${ levels }\na${ depth }.groupBy;`);
    const use = parser.pickPath(program, 'MemberExpression', path => path.node.property.name === 'groupBy');
    const branches = aliasUnion(parser, use);
    const label = `${ parser.name }/crossed alias union/${ depth }`;
    checkDeep(`${ label }/both constructors`, [...new Set(branches.map(branch => branch.object))].sort(), ['Map', 'Set']);
    checkTruthy(`${ label }/each branch once`, branches.length <= 4, `${ branches.length } branches`);
  }
  for (const [name, source, expected] of [
    // the read of `q` ahead of its own initializer is the cycle's unresolved arm, kept for its instance cover
    ['cyclic', 'var p = q || Map; var q = p || Set; const r = p || q; r.groupBy;', ['Map', 'Set', 'unresolved']],
    ['shared arm', 'const a = c ? Map : Set; const b = c ? a : WeakMap; const d = a || b; d.groupBy;', ['Map', 'Set', 'WeakMap']],
  ]) {
    const program = parser.parseAndScope(source);
    const use = parser.pickPath(program, 'MemberExpression', path => path.node.property.name === 'groupBy');
    const branches = aliasUnion(parser, use);
    const objects = branches.map(branch => branch.object ?? 'unresolved');
    checkDeep(`${ parser.name }/${ name } alias union`, [...new Set(objects)].sort(), expected);
    check(`${ parser.name }/${ name } alias union/each branch once`, objects.length, expected.length);
  }
}

finish();
