// Decision tests for the guard render canon: the two null-test spellings and the shapes built on
// them. Both were written twice - once per binding - and the corpus only proves the two agreed on
// the shapes it happens to carry; these lock the rule itself, element-wise over its domain
import {
  callExpression,
  composeNullGuardTest,
  HOST_SLOT,
  hostSlot,
  nullFirstGuardTest,
  nullGuardTest,
  renderAliasHeldProbeRead,
  renderBoundRawBranch,
  renderCtorIdentityNarrow,
  renderInExpressionPlan,
  renderGuardedChainTail,
  renderNavCollapseTail,
  renderNavGuardTestBase,
  renderKeptSequenceTail,
  renderShortCircuitGuard,
} from '../../packages/core-js-polyfill-provider/render.js';
import { planSynthReceiverGuard } from '../../packages/core-js-polyfill-provider/detect-usage/destructure.js';
import { planGuardedStaticNarrow, planProxyReceiver } from '../../packages/core-js-polyfill-provider/detect-usage/members.js';
import {
  inlineCallHasObservableEffects,
  inlineCallReturnExpression,
  moduleDefaultSource,
  resolveInlineCalleeFunction,
  seBearingChainRootCall,
  navRootPrefixNodes,
  planKeptSequenceTail,
  planProvenNavGuardCollapse,
} from '../../packages/core-js-polyfill-provider/detect-usage/resolve.js';
import {
  nodeSpan,
  walkAstNodes,
  withCanonQuestion,
  unwrapRuntimeExpr,
  wrapScopeBindingLookup,
  peelParenAndTSSlotPath,
  paramReboundInBody,
  trustedIdentifierAliasWrite,
  calleeYieldedContainer,
} from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { createChecker } from './harness.mjs';
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { createUsageHandlerCore } from '../../packages/core-js-polyfill-provider/detect-usage/visitors.js';

const { check, checkTruthy, finish, runBoth } = createChecker('guard-canon');

runBoth('alias write read anchors', 'let realm; realm = globalThis; const value = realm;', (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'value');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const write = parser.pickPath(program, 'AssignmentExpression').node;
  const options = { scope: path.scope, name: 'realm', adapter, path: null };
  check(`${ label }/absent anchor`, trustedIdentifierAliasWrite(options), null);
  check(`${ label }/positionless anchor`, trustedIdentifierAliasWrite({ ...options, readNode: { type: 'Identifier', name: 'realm' } }), null);
  check(`${ label }/earlier anchor`, trustedIdentifierAliasWrite({ ...options, readNode: { ...path.node.init, start: write.start } }), null);
  check(`${ label }/later anchor`, trustedIdentifierAliasWrite({ ...options, readNode: path.node.init }), write);
});

for (const [source, collapses] of [
  ['const value = globalThis.window?.self;', true],
  ['const value = globalThis.window?.["self"];', true],
  ['const key = "self"; const value = globalThis.window?.[key];', true],
  ['const value = globalThis[(effect(), "window")]?.self;', false],
  ['const value = globalThis.window?.[(effect(), "self")];', false],
  ['const value = globalThis.window?.[(effect(), "se") + "lf"];', false],
  // eslint-disable-next-line no-template-curly-in-string -- source parsed by both adapters
  ['const value = globalThis.window?.[`s${ (effect(), "e") }lf`];', false],
  ['const value = globalThis.window?.[key()];', false],
  ['let held; const value = (held = globalThis.window)?.[(effect(), "self")];', false],
  ['function read(globalThis) { const value = globalThis.window?.self; }', false],
]) runBoth(`realm collapse admission/${ source }`, source, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'value');
  const node = unwrapRuntimeExpr(path.node.init);
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const original = JSON.stringify(node);
  const plan = planProvenNavGuardCollapse({
    rootNode: node,
    scope: path.scope,
    adapter,
    path,
    resolvePure: ({ name }) => name === 'self' || name === 'globalThis' ? { entry: name, hintName: name } : null,
  });
  check(`${ label }/admission`, !!plan, collapses);
  check(`${ label }/source remains live`, JSON.stringify(node), original);
});

for (const source of [
  'const value = (first(), (second(), globalThis));',
  'const value = (first(), ((second(), (third(), globalThis))));',
]) runBoth(`navigation prefix/${ source }`, source, (adapter, program, label) => {
  const root = unwrapRuntimeExpr(adapter.pickPath(program, 'VariableDeclarator').node.init);
  const prefixes = navRootPrefixNodes({ seqRoot: true, rootValueNode: root }, node => node.callee.name);
  check(`${ label }/source order`, prefixes.join(','), source.includes('third') ? 'first,second,third' : 'first,second');
});

// A generated single-element sequence must not hide a deeper prefix.
const nestedPrefix = identifier('prefix');
const nestedSequence = { type: 'SequenceExpression', expressions: [
  { type: 'SequenceExpression', expressions: [nestedPrefix, identifier('receiver')] },
] };
check(
  'navigation prefix/single-element intermediate sequence',
  navRootPrefixNodes({ seqRoot: true, rootValueNode: nestedSequence }, node => node)[0],
  nestedPrefix,
);

for (const [source, expected] of [
  ['const value = (d++, (c++, globalThis.window.self));', 'guard'],
  ['const value = (d++, (c++, globalThis["window"].self));', 'guard'],
  ['const value = (d++, (c++, globalThis[(effect(), "window")].self));', null],
  ['const value = (d++, (c++, globalThis.self));', 'value'],
  ['const value = (d++, (c++, window.self));', 'value'],
  ['const value = (d++, (c++, globalThis.self.window));', null],
  ['const value = (d++, (c++, globalThis.custom.self));', null],
  ['function read(globalThis) { const value = (d++, (c++, globalThis.window.self)); }', null],
]) runBoth(`kept sequence tail/${ source }`, source, (adapter, program, label) => {
  const path = adapter.pickPath(program, 'VariableDeclarator');
  const node = unwrapRuntimeExpr(path.node.init);
  const bindingAdapter = { ...adapter, getBinding: wrapScopeBindingLookup((scope, name) => scope.getBinding(name)) };
  const plan = planKeptSequenceTail(node, {
    adapter: bindingAdapter,
    aliasCtx: { scope: path.scope, adapter: bindingAdapter, path },
    resolveGlobalPolyfill: name => name === 'window' ? null : { entry: name, hintName: name },
  });
  check(`${ label }/decision`, plan ? plan.probe ? 'guard' : 'value' : null, expected);
  if (!plan) return;
  const rendered = renderKeptSequenceTail(plan, { injectImport });
  check(`${ label }/render`, rendered.type, expected === 'guard' ? 'ConditionalExpression' : 'Identifier');
  check(`${ label }/source slot is retained until insertion`, plan.holder[plan.key].type, 'MemberExpression');
});

function identifier(name) {
  return { type: 'Identifier', name };
}
function assign(name, value) {
  return { type: 'AssignmentExpression', operator: '=', left: identifier(name), right: value };
}
function injectImport(entry, hintName) {
  return `_${ hintName ?? entry }`;
}
// `null == x` reads as the pair (left type, right type) - which side the literal sits on IS the rule
function sides(test) {
  return `${ test.left.type === 'Literal' ? 'null' : test.left.type }/${ test.right.type === 'Literal' ? 'null' : test.right.type }`;
}

// --- the shape rule: which side the literal takes ---

// only an identifier-like check heads a test bare; everything else takes the literal first, which
// is what keeps a replacement safe as a statement-leading token
check('shape/identifier reads ident-first', sides(nullGuardTest(identifier('x'))), 'Identifier/null');
check('shape/host identifier reads ident-first', nullGuardTest(hostSlot(identifier('x'))).left.type, HOST_SLOT);
check('shape/this reads ident-first', sides(nullGuardTest({ type: 'ThisExpression' })), 'ThisExpression/null');
check('shape/assignment takes the literal first', sides(nullGuardTest(assign('_ref', identifier('x')))), 'null/AssignmentExpression');
check(
  'shape/member takes the literal first',
  sides(nullGuardTest({ type: 'MemberExpression', object: identifier('a'), property: identifier('b'), computed: false })),
  'null/MemberExpression',
);
check(
  'shape/sequence takes the literal first',
  sides(nullGuardTest({ type: 'SequenceExpression', expressions: [identifier('a'), identifier('b')] })),
  'null/SequenceExpression',
);
check(
  'shape/call takes the literal first',
  sides(nullGuardTest({ type: 'CallExpression', callee: identifier('f'), arguments: [] })),
  'null/CallExpression',
);

// ... and the operator is `==` on both sides of the rule - `===` would miss `undefined`
check('shape/loose equality, ident-first', nullGuardTest(identifier('x')).operator, '==');
check('shape/loose equality, literal-first', nullGuardTest(assign('r', identifier('x'))).operator, '==');

// --- the literal-first rule as its own form ---

// the nav-guard channels take it even for a bare identifier: their test is built to be JOINABLE,
// and a chain that mixed the two forms printed two spellings for one rule
check('literal-first/identifier still takes the literal first', sides(nullFirstGuardTest(identifier('x'))), 'null/Identifier');
check('literal-first/assignment', sides(nullFirstGuardTest(assign('r', identifier('x')))), 'null/AssignmentExpression');

// --- the disjunct chain ---

check('chain/no checks yields no test', composeNullGuardTest([]), null);
check('chain/undefined list yields no test', composeNullGuardTest(undefined), null);
// ONE check keeps the shape rule - it is not part of a chain
check('chain/single identifier keeps the shape rule', sides(composeNullGuardTest([identifier('x')])), 'Identifier/null');
check('chain/two checks fold with ||', composeNullGuardTest([identifier('a'), identifier('b')]).operator, '||');
check(
  'chain/every member spells the literal first',
  (() => {
    const chain = composeNullGuardTest([identifier('a'), identifier('b'), identifier('c')]);
    // `((a || b) || c)` - the fold is left-associative, so the deepest left is the first check
    return [sides(chain.left.left), sides(chain.left.right), sides(chain.right)].join(',');
  })(),
  'null/Identifier,null/Identifier,null/Identifier',
);
check(
  'chain/order is the caller order',
  (() => {
    const chain = composeNullGuardTest([identifier('a'), identifier('b')]);
    return `${ chain.left.right.name }${ chain.right.right.name }`;
  })(),
  'ab',
);

// --- the short circuit itself ---

check(
  'guard/nullish answers void 0',
  (() => {
    const guard = renderShortCircuitGuard(nullGuardTest(identifier('x')), identifier('live'));
    return `${ guard.type }:${ guard.consequent.type }:${ guard.consequent.operator }:${ guard.alternate.name }`;
  })(),
  'ConditionalExpression:UnaryExpression:void:live',
);

// --- the ctor-identity narrow ---

const NARROW_PLAN = {
  recvIdent: identifier('M'),
  branches: [
    { ctorPure: { entry: 'actual/map/constructor', hintName: 'Map' }, staticPure: { entry: 'actual/map/group-by', hintName: 'Map$groupBy' } },
    { ctorName: 'Weak', staticPure: { entry: 'actual/weak-map/constructor', hintName: 'WeakMap' } },
  ],
};
function narrow() {
  return renderCtorIdentityNarrow(NARROW_PLAN, identifier('raw'), {
    injectImport,
    spellRecv: () => identifier('M'),
  });
}

// innermost-LAST: the first branch tests first, and a receiver matching none keeps the raw read
check('narrow/first branch tests first', narrow().test.right.name, '_Map');
check('narrow/first branch yields its static', narrow().consequent.name, '_Map$groupBy');
check('narrow/second branch nests in the alternate', narrow().alternate.test.right.name, 'Weak');
check('narrow/raw read is the innermost alternate', narrow().alternate.alternate.name, 'raw');
// identity, not truthiness: a subclass or a foreign realm's ctor must NOT take the pure branch
check('narrow/tests by identity', narrow().test.operator, '===');
// a ctor with no pure entry is spelled by NAME - there is nothing to import for it
check('narrow/nameless ctor reads its own binding', narrow().alternate.test.right.type, 'Identifier');
check(
  'narrow/no branches keeps the raw read',
  renderCtorIdentityNarrow({ branches: [] }, identifier('raw'), { injectImport, spellRecv: () => identifier('M') }).name,
  'raw',
);

const capturedNarrow = renderCtorIdentityNarrow(NARROW_PLAN, identifier('raw'), {
  injectImport,
  spellRecv: () => identifier('M'),
  captureReceiver: identifier('source'),
});
check('narrow/captures before testing identity', capturedNarrow.expressions[0].type, 'AssignmentExpression');
check('narrow/captures the source once', capturedNarrow.expressions[0].right.name, 'source');
check('narrow/tests the captured value', capturedNarrow.expressions[1].test.left.name, 'M');

for (const isCallee of [false, true]) {
  const result = renderCtorIdentityNarrow({
    ...NARROW_PLAN,
    isCallee,
    instanceFallback: { kind: 'instance', entry: 'actual/instance/entries', hintName: 'entries' },
  }, identifier('raw'), { injectImport, spellRecv: () => identifier('M') });
  const fallback = result.alternate.alternate;
  const read = isCallee ? fallback.callee.object : fallback;
  check(`narrow/instance fallback ${ isCallee }/dispatcher`, read.callee.name, '_entries');
  check(`narrow/instance fallback ${ isCallee }/receiver`, read.arguments[0].name, 'M');
  if (isCallee) check('narrow/instance call fallback retains this', fallback.arguments[0].name, 'M');
}

runBoth('guarded static keeps the instance fallback', 'receiver.entries;', (adapter, program, label) => {
  const path = adapter.pickPath(program, 'MemberExpression');
  const plan = planGuardedStaticNarrow({
    memberNode: path.node,
    parent: path.parentPath.node,
    path,
    meta: { key: 'entries', guardedAliasHint: 'Object' },
    resolvePure: meta => meta.placement === 'prototype'
      ? { kind: 'instance', entry: 'actual/instance/entries', hintName: 'entries' }
      : meta.kind === 'property' ? { kind: 'static', entry: 'actual/object/entries', hintName: 'Object$entries' } : null,
  });
  check(`${ label }/unknown receiver retains dispatch`, plan.instanceFallback.kind, 'instance');
});

// a captured static whose key other receivers carry as an instance method absorbs the call too: the raw
// branch invokes the instance dispatch's method through `.call`, the captured receiver leading the
// arguments, as the ordinary dispatch invokes it. Its call renderer preserves observable arguments
// before rejection, and an absorbed `?.()` asks the method itself. A tagged template keeps that dispatch
for (const [source, expected] of [
  ['held.Object.entries(effect());', 'call'],
  ['held.Object.entries?.(effect());', 'call'],
  ['held.Object.entries`value`;', 'dispatch'],
]) runBoth(`captured static with instance fallback/${ source }`, source, (adapter, program, label) => {
  const path = adapter.pickPath(program, 'MemberExpression', candidate => candidate.node.property?.name === 'entries');
  const plan = planGuardedStaticNarrow({
    memberNode: path.node,
    parent: path.parentPath.node,
    path,
    meta: { key: 'entries', guardedAliasHint: 'Object', captureGuardReceiver: true },
    resolvePure: meta => meta.placement === 'prototype'
      ? { kind: 'instance', entry: 'actual/instance/entries', hintName: 'entries' }
      : meta.placement === 'static' ? { kind: 'static', entry: 'actual/object/entries', hintName: 'Object$entries' } : null,
  });
  check(`${ label }/route`, plan === null ? 'dispatch' : plan.bail ? 'bail' : plan.callInBranches ? 'call' : 'read', expected);
  if (!plan?.callInBranches) return;
  const rendered = renderCtorIdentityNarrow(plan, identifier('raw'), {
    injectImport,
    spellRecv: () => identifier('ref'),
    call: { ...path.parentPath.node, arguments: [identifier('argument')] },
  });
  check(`${ label }/pure call`, rendered.consequent.callee.name, '_Object$entries');
  const rawCall = unwrapRuntimeExpr(rendered.alternate);
  check(`${ label }/raw optional flag`, rawCall.callee.optional, !!path.parentPath.node.optional);
  const dispatch = rawCall.callee.object;
  if (path.parentPath.node.optional) check(`${ label }/optional dispatcher`, dispatch.callee.name, '_entries');
  else {
    check(`${ label }/argument runs before a non-callable error`, dispatch.operator, '||');
    check(`${ label }/non-callable fallback`, dispatch.right.value, 0);
    check(`${ label }/ordinary dispatcher`, dispatch.left.callee.name, '_entries');
  }
  check(`${ label }/raw invokes through call`, rawCall.callee.property.name, 'call');
  check(`${ label }/raw receiver leads the arguments`, rawCall.arguments.map(node => node.name).join(','), 'ref,argument');
});

// WHICH invocation a captured receiver may move into the guard's branches: an ordinary call and a
// this-preserving wrapper over one, and an optional call, whose `?.` the RAW branch keeps - the pure
// entry is always callable. A continuation above an absorbed `?.()` stays inside each branch;
// a tagged template is no call this render spells. the SEALED callee slot - a paren'd member under a live `?.`, whose call runs on
// the short-circuited value and owes its throw - is a whole-emitter shape, locked by its fixture rows
for (const [source, expected] of [
  ['held.Array.of;', 'read'],
  ['held.Array.of(effect());', 'call'],
  ['(held.Array.of)(effect());', 'call'],
  ['held.Array.of?.(effect());', 'call'],
  ['held.Array.of?.(effect())[0];', 'call'],
  ['held.Array.of`value`;', 'bail'],
]) runBoth(`captured static invocation/${ source }`, source, (adapter, program, label) => {
  const path = adapter.pickPath(program, 'MemberExpression', candidate => candidate.node.property?.name === 'of');
  const parent = peelParenAndTSSlotPath(path).parentPath;
  const plan = planGuardedStaticNarrow({
    memberNode: path.node,
    parent: parent.node,
    path,
    meta: { key: 'of', guardedAliasHint: 'Array', captureGuardReceiver: true },
    resolvePure: meta => meta.placement === 'static'
      ? { kind: 'static', entry: 'actual/array/of', hintName: 'Array$of' } : null,
  });
  check(`${ label }/route`, plan.bail ? 'bail' : plan.callInBranches ? 'call' : 'read', expected);
  if (!plan.callInBranches) return;
  const rendered = renderCtorIdentityNarrow(plan, {
    type: 'MemberExpression',
    object: identifier('ref'),
    property: identifier('of'),
    computed: false,
  }, {
    injectImport,
    spellRecv: () => identifier('ref'),
    call: { ...path.parentPath.node, arguments: [identifier('argument')] },
  });
  const tail = source.endsWith('[0];');
  check(`${ label }/branch continuation`, plan.branchTail, tail);
  const pureBranch = rendered.consequent;
  const rawBranch = unwrapRuntimeExpr(rendered.alternate);
  if (tail) {
    check(`${ label }/pure tail`, pureBranch.type, 'MemberExpression');
    check(`${ label }/raw tail`, rawBranch.type, 'MemberExpression');
    check(`${ label }/pure key`, pureBranch.property.value, 0);
    check(`${ label }/raw key`, rawBranch.property.value, 0);
    check(`${ label }/raw chain includes tail`, rendered.alternate.type, 'ChainExpression');
  }
  const pureCall = tail ? pureBranch.object : pureBranch;
  const rawCall = tail ? rawBranch.object : rawBranch;
  check(`${ label }/pure call`, pureCall.type, 'CallExpression');
  check(`${ label }/raw call keeps member receiver`, rawCall.callee.object.name, 'ref');
  check(`${ label }/pure argument`, pureCall.arguments[0].name, 'argument');
  check(`${ label }/raw argument`, rawCall.arguments[0].name, 'argument');
});

// which slot a call hands back is found whatever the parameter LIST looks like - a tagged template
// always spends one on its strings array, a default or a rest element spells a slot nobody returns -
// so the value answer parts from the CALL's fate: the fold names the slot, and a list that RUNS (a
// destructuring pattern, a default initializer with effects) keeps the call through the effect
// channel instead of refusing the value. The two folds themselves part on the WRITE: a callee that
// writes through the slot it returns yields a value its call site's literal no longer describes, and
// only a caller that keeps the call and tests the value at runtime may weigh it
// (`allowMutatingForwarder`). A REBOUND returned slot - from the body or from another slot's default -
// is refused on both, a rebind of ANOTHER slot refuses neither, and an async wrapper returns a promise
for (const [source, proven, guarded, keeps] of [
  ['((value, key) => (value[key] = 1, value))(source, key);', null, 'source', true],
  ['((value, key) => (key = other, value))(source, key);', 'source', 'source', true],
  ['((first, value) => (first = other, value))(source, key);', 'key', 'key', true],
  ['(value => { value = other; return Map; })(source);', 'Map', 'Map', true],
  ['((value, key) => (value = other, value))(source, key);', null, null, null],
  ['((value, key) => key)(source, key);', 'key', 'key', false],
  ['((value, key) => (key = other, key))(source, key);', null, null, null],
  ['((value, key) => { function mutate() { key = other; } mutate(); return key; })(source, key);', null, null, true],
  ['((value, key = fallback()) => value)(source, key);', 'source', 'source', true],
  ['((value, key = 1) => value)(source, key);', 'source', 'source', false],
  ['((value, ...rest) => value)(source, key);', 'source', 'source', false],
  ['((value, { key }) => value)(source, key);', 'source', 'source', true],
  ['((value, key = (value = other)) => value)(source, key);', null, null, true],
  ['((value = other) => value)(source);', null, null, null],
  ['(async (value, key) => value)(source, key);', null, null, null],
]) for (const initialized of [false, true]) runBoth(
  `guarded returned container/${ source }/${ initialized }`,
  initialized ? `var source = {}, key = 'x'; ${ source }` : source,
  (parser, program, label) => {
    const path = parser.pickPath(program, 'CallExpression', candidate => candidate.node.arguments[0]?.name === 'source');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    const callHop = { node: path.node, ctx: { adapter, scope: path.scope, path }, seen: new Set() };
    check(`${ label }/proven fold`, inlineCallReturnExpression(callHop)?.node?.name ?? null, proven);
    check(`${ label }/guard candidate`, inlineCallReturnExpression(callHop, { allowMutatingForwarder: true })?.node?.name ?? null, guarded);
    // With initialized inputs the parameter list and body decide. Without them the first
    // argument can throw before either runs.
    if (keeps !== null) {
      check(
        `${ label }/keeps the call`,
        inlineCallHasObservableEffects({ callNode: path.node, scope: path.scope, adapter, path }),
        keeps || !initialized,
      );
    }
  },
);

// Callee identity does not require scanning an argument's flow through the body.
// Only the later return proof may pay for that walk; repeated speculative queries stay constant.
runBoth(
  'callee lookup does not scan parameter writes',
  `(value => { ${ 'padding;'.repeat(128) } return Map; })(source);`,
  (adapter, program, label) => {
    const path = adapter.pickPath(program, 'CallExpression');
    const padding = adapter.pickPath(program, 'Identifier', candidate => candidate.node.name === 'padding').node;
    let reads = 0;
    Object.defineProperty(padding, 'type', { configurable: true, get() {
      reads++;
      return 'Identifier';
    } });
    const callHop = { node: path.node, ctx: { adapter, scope: path.scope, path }, seen: new Set() };
    for (let i = 0; i < 128; i++) {
      check(
        `${ label }/callee ${ i }`,
        resolveInlineCalleeFunction(callHop, { allowIdentityParam: true })?.node.type,
        'ArrowFunctionExpression',
      );
    }
    check(`${ label }/no speculative body visits`, reads, 0);
    check(`${ label }/return proof stays live`, inlineCallReturnExpression(callHop)?.node.name, 'Map');
    const callee = resolveInlineCalleeFunction(callHop, { allowIdentityParam: true }).node;
    check(`${ label }/explicit write proof`, paramReboundInBody(callee.body, new Set(['value'])), false);
    check(`${ label }/body counter is live`, reads > 0, true);
  },
);

// The binding record already carries its declaration. Following a callee alias must
// not repeat scope searches just to ask whether that record exists or is a declarator.
runBoth(
  'callee aliases reuse their binding records',
  'const first = () => Map; const second = first; second();',
  (adapter, program, label) => {
    const path = adapter.pickPath(program, 'CallExpression');
    const reader = (adapter.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    let extraLookups = 0;
    let bindingReads = 0;
    let unrelatedReads = 0;
    let firstAvailable = true;
    const counted = {
      ...reader,
      get unrelatedFact() { unrelatedReads++; return null; },
      getBinding({ scope, name, path: readPath }) {
        bindingReads++;
        return name === 'first' && !firstAvailable ? null : reader.getBinding({ scope, name, path: readPath });
      },
      hasBinding(...args) { extraLookups++; return reader.hasBinding(...args); },
    };
    const callHop = { node: path.node, ctx: { adapter: counted, scope: path.scope, path }, seen: new Set() };
    const resolved = resolveInlineCalleeFunction(callHop);
    check(`${ label }/resolved body`, resolved?.node.body.name, 'Map');
    check(`${ label }/no repeated existence searches`, extraLookups, 0);
    check(`${ label }/module and callee share each binding read`, bindingReads, 2);
    check(`${ label }/lookup does not read unrelated adapter facts`, unrelatedReads, 0);
    check(`${ label }/returned context keeps the original adapter`, resolved?.ctx.adapter, counted);
    firstAvailable = false;
    check(`${ label }/the next query sees an unavailable binding`, resolveInlineCalleeFunction(callHop), null);
  },
);

// Opaque bindings repeat within one receiver question after lowering. Reuse only that
// terminal refusal; another question must read the binding again, including after a throw.
for (const source of [
  'import f from "opaque"; f();',
  'import * as f from "opaque"; f();',
  'import { f } from "opaque"; f();',
  'function host(f) { f(); }',
]) runBoth(`opaque callee question/${ source }`, source, (parser, program, label) => {
  const path = parser.pickPath(program, 'CallExpression');
  const reader = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  let reads = 0;
  const counted = { ...reader, getBinding(ask) {
    reads++;
    return reader.getBinding(ask);
  } };
  const callHop = { node: path.node, ctx: { adapter: counted, scope: path.scope, path }, seen: new Set() };
  let firstReads;
  withCanonQuestion(() => {
    check(`${ label }/first refusal`, resolveInlineCalleeFunction(callHop), null);
    firstReads = reads;
    checkTruthy(`${ label }/real binding proof`, firstReads > 0);
    for (let i = 0; i < 8; i++) check(`${ label }/repeat ${ i }`, resolveInlineCalleeFunction(callHop, {
      allowIdentityParam: true,
      allowAsync: true,
      allowUninitializedCallee: true,
    }), null);
    check(`${ label }/same absent read anchor`, resolveInlineCalleeFunction({ ...callHop, readNode: null }), null);
    check(`${ label }/callee span owns the read`, resolveInlineCalleeFunction({ ...callHop, readNode: path.node }), null);
    check(`${ label }/one proof per question`, reads, firstReads);
  });
  withCanonQuestion(() => check(`${ label }/fresh question`, resolveInlineCalleeFunction(callHop), null));
  check(`${ label }/fresh binding proof`, reads, firstReads * 2);
  const sentinel = {};
  let caught = null;
  try {
    withCanonQuestion(() => {
      resolveInlineCalleeFunction(callHop);
      throw sentinel;
    });
  } catch (error) {
    caught = error;
  }
  check(`${ label }/question forwards the exception`, caught, sentinel);
  resolveInlineCalleeFunction(callHop);
  check(`${ label }/exception released the answers`, reads, firstReads * 4);
});

// An opaque callee is not a pure call. A discard consumer must keep the source
// call even after another question established that its body cannot be inlined.
runBoth('opaque callee still owes its source call', 'import f from "opaque"; f().Array;', (parser, program, label) => {
  const path = parser.pickPath(program, 'MemberExpression');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const ctx = { adapter, scope: path.scope, path };
  withCanonQuestion(() => {
    check(`${ label }/no local body`, resolveInlineCalleeFunction({ node: path.node.object, ctx, seen: new Set() }), null);
    check(`${ label }/discard keeps the call`, seBearingChainRootCall({ node: path.node, ...ctx }), path.node.object);
  });
});

// The same call node can be queried from another binding context. Keep the scope,
// adapter and path in the key rather than treating a node as an immutable answer.
runBoth('opaque callee context keys', 'import f from "opaque"; f(); function local() { return Map; }', (parser, program, label) => {
  const path = parser.pickPath(program, 'CallExpression');
  const local = parser.pickPath(program, 'FunctionDeclaration');
  const reader = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const adapter = { ...reader, getBinding(ask) {
    const useLocal = ask.scope === local.scope || ask.path === local;
    return reader.getBinding(useLocal && ask.name === 'f' ? { ...ask, name: 'local' } : ask);
  } };
  const replacement = { ...reader, getBinding(ask) {
    return reader.getBinding(ask.name === 'f' ? { ...ask, name: 'local' } : ask);
  } };
  const callHop = { node: path.node, ctx: { adapter, scope: path.scope, path }, seen: new Set() };
  withCanonQuestion(() => {
    check(`${ label }/original import`, resolveInlineCalleeFunction(callHop), null);
    for (const [key, value] of [['scope', local.scope], ['adapter', replacement], ['path', local]]) {
      check(
        `${ label }/${ key } changes the proof`,
        resolveInlineCalleeFunction({
          ...callHop,
          ctx: { ...callHop.ctx, [key]: value },
        })?.node.type,
        'FunctionDeclaration',
      );
    }
  });
});

// A spanless callee uses the explicit read node to decide whether a parameter write
// has run. Both reads share the call node, scope, adapter and path.
runBoth('opaque callee read anchor', 'function host(f) { f(); f = () => Map; f(); }', (parser, program, label) => {
  const calls = parser.collectPaths(program, 'CallExpression');
  const [path] = calls;
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const node = { ...path.node, callee: { ...path.node.callee, start: undefined } };
  const callHop = { node, ctx: { adapter, scope: path.scope, path }, seen: new Set() };
  withCanonQuestion(() => {
    check(`${ label }/before the write`, resolveInlineCalleeFunction({ ...callHop, readNode: path.node }), null);
    check(
      `${ label }/after the write`,
      resolveInlineCalleeFunction({ ...callHop, readNode: calls[1].node })?.node.type,
      'ArrowFunctionExpression',
    );
  });
});

// A refusal from a guard or an option is not an opaque declaration. The next proof
// can reach a function in the same question; receiver invokers still pair their target.
for (const [source, first, second, expected] of [
  ['async function f() {} f();', {}, { allowAsync: true }, 'FunctionDeclaration'],
  ['function f(value) {} f(1);', {}, { allowIdentityParam: true }, 'FunctionDeclaration'],
  ['if (condition) { var f = function () {}; } f();', {}, { allowUninitializedCallee: true }, 'FunctionExpression'],
  ['const first = () => Map; const f = first; f();', { seen: new Set(['first']) }, {}, 'ArrowFunctionExpression'],
  ['const f = () => Map; f();', { seen: new Set(['f']) }, {}, 'ArrowFunctionExpression'],
]) runBoth(`callee refusal stays live/${ source }`, source, (parser, program, label) => {
  const path = parser.pickPath(program, 'CallExpression');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const callHop = { node: path.node, ctx: { adapter, scope: path.scope, path }, seen: new Set() };
  withCanonQuestion(() => {
    check(`${ label }/first refusal`, resolveInlineCalleeFunction({ ...callHop, seen: first.seen ?? callHop.seen }, first), null);
    check(`${ label }/fresh proof`, resolveInlineCalleeFunction(callHop, second)?.node.type, expected);
  });
});

// The metadata question must finish before the emitter can change the binding view.
// Keeping the scope around onUsage would replay the former opaque verdict here.
runBoth(
  'member question ends before emission',
  'import f from "opaque"; f().from; function local() { return Map; }',
  (parser, program, label) => {
    const path = parser.pickPath(program, 'MemberExpression');
    const reader = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    let replaced = false;
    let emissions = 0;
    let reads = 0;
    const adapter = { ...reader, getBinding(ask) {
      if (ask.name === 'f') reads++;
      return reader.getBinding(replaced && ask.name === 'f' ? { ...ask, name: 'local' } : ask);
    } };
    const core = createUsageHandlerCore({ adapter, method: 'usage-pure', onUsage() {
      emissions++;
      check(`${ label }/metadata shares its receiver proof`, reads, 1);
      replaced = true;
      check(
        `${ label }/emission reads current bindings`,
        resolveInlineCalleeFunction({
          node: path.node.object,
          readNode: null,
          ctx: { adapter, scope: path.scope, path },
          seen: new Set(),
        })?.node.type,
        'FunctionDeclaration',
      );
    } });
    core.emitMemberUsage(path);
    check(`${ label }/emitter was reached`, emissions, 1);
  },
);

// Speculative module lookup must not ask for writes on ordinary local callees.
// A real module binding still owes that proof before its source is returned.
for (const imported of [false, true]) {
  let writeQueries = 0;
  const binding = {
    node: imported ? { type: 'ImportDefaultSpecifier' } : {
      type: 'VariableDeclarator',
      id: identifier('local'),
      init: { type: 'ArrowFunctionExpression', params: [], body: identifier('Map') },
    },
    importSource: imported ? '@core-js/pure/actual/reflect/apply' : null,
    get constantViolations() {
      writeQueries++;
      return [];
    },
  };
  const source = moduleDefaultSource({ node: identifier('local'), adapter: { getBinding: () => binding } });
  check(`module source lookup/${ imported }`, source, binding.importSource);
  check(`module source write proof/${ imported }`, writeQueries > 0, imported);
}

// a leading `this` pseudo-param fills an AST slot and no runtime argument, so the slot the fold
// names is read at the argument position one lower - reading the raw index hands back the NEXT
// argument, which is a different value with the same shape
for (const [source, proven] of [
  ['// @ts-expect-error the extra argument is the value a raw slot index would read, the trap the row sets\n'
    + '(function (this: unknown, value) { return value; })(source, other);', 'source'],
  ['(function (this: unknown, first, value) { return value; })(first, source);', 'source'],
  ['(function (first, value) { return value; })(first, source);', 'source'],
]) runBoth(`this-parameter slot/${ source }`, source, (adapter, program, label) => {
  const path = adapter.pickPath(
    program,
    'CallExpression',
    candidate => (candidate.node.arguments ?? []).some(argument => argument?.name === 'source'),
  );
  const callHop = { node: path.node, ctx: { adapter, scope: path.scope, path }, seen: new Set() };
  check(`${ label }/proven fold`, inlineCallReturnExpression(callHop)?.node?.name ?? null, proven);
});

// the `?.` hops a captured receiver's guard can absorb - one, and only where the test has its value
// at hand: the member's own hop tests the capture (the guard rides inside it), and the receiver's own
// last hop tests that hop's base, which the live branch re-reads while spelling the receiver plain.
// The member's own optional can test the entire captured receiver, retaining any earlier guard.
// Without that final optional, a deeper live hop still needs its own test and remains raw.
for (const [source, expected] of [
  ['source.w.WeakSet;', 'capture'],
  ['(effect(), source.w).WeakSet;', 'capture'],
  ['source?.w.WeakSet;', 'capture'],
  ['source.w?.WeakSet;', 'capture'],
  ['source?.w?.WeakSet;', 'capture'],
  ['source?.x.w.WeakSet;', 'bail'],
]) runBoth(`guarded member capture/${ source }`, source, (adapter, program, label) => {
  const path = adapter.pickPath(program, adapter.name === 'babel' && source.includes('?.')
    ? 'OptionalMemberExpression' : 'MemberExpression', candidate => candidate.node.property?.name === 'WeakSet');
  const plan = planGuardedStaticNarrow({
    memberNode: path.node,
    parent: path.parentPath?.node,
    path,
    meta: { key: 'WeakSet', guardedAliasHint: 'globalThis', captureGuardReceiver: true, guardOnly: true },
    resolvePure: meta => meta.kind === 'global'
      ? { kind: 'global', entry: 'actual/global-this', hintName: 'globalThis' }
      : { kind: 'global', entry: 'actual/weak-set/constructor', hintName: 'WeakSet' },
  });
  check(`${ label }/route`, plan?.bail ? 'bail' : plan?.captureReceiver ? 'capture' : 'none', expected);
});

// the continuation a hoisted chain guard absorbs, counted on BOTH dialects: the walk straddles two
// spellings of an optional chain, so a per-leg answer would print two shapes for one rule. an empty
// tail is the member-level narrow keeping its own `?.`, which is exact where the chain ends, where
// the next step short-circuits too, and where a seal makes the source read the short-circuited value
for (const [source, expected] of [
  ['realm?.Map.groupBy;', 1],
  ['realm?.Map.groupBy(1);', 2],
  ['realm?.Map.groupBy?.(1)?.result;', 2],
  ['realm?.Map.prototype.at;', 2],
  ['realm?.Map;', 0],
  ['realm?.Map?.groupBy;', 0],
  ['(realm?.Map).groupBy;', 0],
]) runBoth(`guarded narrow chain tail/${ source }`, source, (adapter, program, label) => {
  const path = adapter.pickPath(
    program,
    adapter.name === 'babel' ? 'OptionalMemberExpression' : 'MemberExpression',
    candidate => candidate.node.property?.name === 'Map',
  );
  const plan = planGuardedStaticNarrow({
    memberNode: path.node,
    parent: path.parentPath?.node,
    path,
    meta: { key: 'Map', guardedAliasHint: 'globalThis' },
    resolvePure: meta => meta.kind === 'global'
      ? { kind: 'global', entry: 'actual/map/constructor', hintName: 'Map' }
      : { kind: 'global', entry: 'actual/global-this', hintName: 'globalThis' },
  });
  check(`${ label }/absorbed steps`, plan?.bail ? 'bail' : plan?.chainTail?.length, expected);
});

for (const [source, expected] of [
  ['ref == null || (ref = ref.self) == null ? undefined : ref.window;', true],
  ['ref != null && (ref = ref.self) != null ? ref.window : undefined;', true],
  ['ref == null ? undefined : ref.self;', false],
  ['ref.self;', false],
]) runBoth(`lowered guard keeps environment probe/${ source }`, source, (adapter, program, label) => {
  const path = adapter.pickPath(program, 'MemberExpression', candidate => candidate.node.property?.name === 'self');
  const plan = planGuardedStaticNarrow({
    memberNode: path.node,
    parent: path.parentPath?.node,
    path,
    meta: { key: 'self', guardedAliasHint: 'globalThis' },
    resolvePure: () => ({ kind: 'global', entry: 'actual/global-this', hintName: 'globalThis' }),
  });
  check(`${ label }/preserves the probe`, Boolean(plan?.bail), expected);
});

runBoth('guarded candidate keeps instance dispatch', 'source.w.at;', (adapter, program, label) => {
  const path = adapter.pickPath(program, 'MemberExpression', candidate => candidate.node.property?.name === 'at');
  const plan = planGuardedStaticNarrow({
    memberNode: path.node,
    parent: path.parentPath?.node,
    path,
    meta: { key: 'at', guardedAliasHint: 'globalThis', captureGuardReceiver: true },
    resolvePure: () => ({ kind: 'instance', entry: 'actual/instance/at', hintName: 'at' }),
  });
  check(`${ label }/ordinary dispatcher remains available`, plan, null);
});

// --- the nav-guard test a resolvable base supplies ---

const BASE = { basePure: { entry: 'actual/self', hintName: 'self' }, probeName: 'window' };

check(
  'nav-test/probe reads off the ponyfilled base',
  (() => {
    const test = renderNavGuardTestBase(BASE, { injectImport });
    return `${ test.object.name }.${ test.property.name }`;
  })(),
  '_self.window',
);

// the kept root WRITE is the source's own first act - it rides ahead of the base, inside the value
check(
  'nav-test/a kept write rides ahead of the base',
  (() => {
    const test = renderNavGuardTestBase(BASE, { prefix: [assign('w', identifier('g'))], injectImport });
    return `${ test.object.type }:${ test.object.expressions[0].type }:${ test.object.expressions[1].name }`;
  })(),
  'SequenceExpression:AssignmentExpression:_self',
);

check(
  'nav-test/retains an embedded prefix write',
  renderNavGuardTestBase(BASE, { prefix: [hostSlot(assign('w', identifier('g')))], injectImport })
    .object.expressions[0].type,
  HOST_SLOT,
);

// --- the alias-held probe read ---

check(
  'probe-read/plain key reads after a dot',
  (() => {
    const read = renderAliasHeldProbeRead({ computed: false, key: 'of' }, identifier('a'));
    return `${ read.computed }:${ read.property.type }:${ read.property.name }`;
  })(),
  'false:Identifier:of',
);

// the SOURCE's own computed flag decides, not the key's validity: the probe reproduces a read the
// source performs, so `a['of']` stays computed where `a.of` stays plain
check(
  'probe-read/computed key keeps its string spelling',
  (() => {
    const read = renderAliasHeldProbeRead({ computed: true, key: 'of' }, identifier('a'));
    return `${ read.computed }:${ read.property.type }:${ read.property.value }`;
  })(),
  'true:Literal:of',
);

// --- the `in`-expression plan render ---

check(
  'in/always-true fold answers a literal',
  renderInExpressionPlan({ kind: 'fold', leadingSe: [] }, { injectImport }).replace.value,
  true,
);

check(
  'in/leading effects ride ahead of the answer',
  (() => {
    const rendered = renderInExpressionPlan({ kind: 'fold', leadingSe: [identifier('e')] }, { injectImport });
    return `${ rendered.replace.type }:${ rendered.replace.expressions[0].name }:${ rendered.replace.expressions[1].value }`;
  })(),
  'SequenceExpression:e:true',
);

// the kept membership test carries the throw, so it stays live and the answer follows it
check(
  'in/fold-after-test keeps the test live',
  (() => {
    const rendered = renderInExpressionPlan(
      { kind: 'fold-after-test', leadingSe: [] },
      { injectImport, cloneSource: () => identifier('sourceTest') },
    );
    return `${ rendered.replace.expressions[0].name }:${ rendered.replace.expressions[1].value }`;
  })(),
  'sourceTest:true',
);

// a symbol WITHOUT a call swaps only the LHS - the RHS keeps the visited state its own traversal
// gave it, so the caller gets a swap instruction rather than a whole replacement
check(
  'in/symbol read swaps only the left',
  (() => {
    const rendered = renderInExpressionPlan({ kind: 'symbol', call: false, entry: 'e', hint: 'S', leadingSe: [] }, { injectImport });
    return `${ rendered.replace === undefined }:${ rendered.swapLeft.name }`;
  })(),
  'true:_S',
);

// ... and WITH a call the helper consumes the operand the way `in` did - it throws on a nullish
// one, which the caller has to know to keep any guard INSIDE the argument
check(
  'in/symbol call consumes the operand',
  (() => {
    const rendered = renderInExpressionPlan({
      kind: 'symbol',
      call: true,
      entry: 'e',
      hint: 'S',
      leadingSe: [],
      right: identifier('o'),
    }, { injectImport });
    return `${ rendered.replace.callee.name }:${ rendered.replace.arguments[0].name }:${ rendered.throwsAtTail }`;
  })(),
  '_S:o:true',
);

// ... and with leading effects the call sits at the TAIL of the sequence - that is where the
// throwing mark has to land, not on the wrapper
check(
  'in/symbol call stays at the tail under leading effects',
  (() => {
    const rendered = renderInExpressionPlan({
      kind: 'symbol',
      call: true,
      entry: 'e',
      hint: 'S',
      leadingSe: [identifier('eff')],
      right: identifier('o'),
    }, { injectImport });
    return `${ rendered.replace.type }:${ rendered.replace.expressions.at(-1).callee.name }:${ rendered.throwsAtTail }`;
  })(),
  'SequenceExpression:_S:true',
);

checkTruthy(
  'in/symbol read hands its leading effects back',
  renderInExpressionPlan(
    { kind: 'symbol', call: false, entry: 'e', hint: 'S', leadingSe: [identifier('x')] },
    { injectImport },
  ).leadingSe.length === 1,
);

// --- the narrow's bound raw branch ---

// a conditional standing in CALLEE position is invoked with `this === undefined`, so the raw arm
// rebinds the receiver the read came off
check(
  'bound-raw/binds the receiver back',
  (() => {
    const bound = renderBoundRawBranch(identifier('read'), identifier('M'));
    return `${ bound.callee.object.name }.${ bound.callee.property.name }(${ bound.arguments[0].name })`;
  })(),
  'read.bind(M)',
);

// --- the nav-collapse leaf and its tail ---

function navPlan(hops, collapseIdx) {
  return { hops, collapseIdx };
}
function hop(name, { computed = false, key = null, optional = false } = {}) {
  return {
    name,
    liveOptional: optional,
    node: { type: 'MemberExpression', computed, property: computed ? key : identifier(name), object: null },
  };
}

check('tail/nothing above the collapse hangs nothing', renderNavCollapseTail(navPlan([hop('self')], 0), identifier('_self')).name, '_self');

check(
  'tail/a named hop reads after a dot',
  (() => {
    const tail = renderNavCollapseTail(navPlan([hop('self'), hop('window')], 0), identifier('_self'));
    return `${ tail.object.name }.${ tail.property.name }:${ tail.computed }`;
  })(),
  '_self.window:false',
);

// the SOURCE's spelling survives: a computed hop stays computed, and its key node is the source's
// own - respelled by name it would read a different property on a non-identifier key
check(
  'tail/a computed hop keeps its key node',
  (() => {
    const key = { type: 'Literal', value: 'window' };
    const tail = renderNavCollapseTail(navPlan([hop('self'), hop('window', { computed: true, key })], 0), identifier('_self'));
    return `${ tail.computed }:${ tail.property === key }`;
  })(),
  'true:true',
);

check(
  'tail/a computed hop clones through cloneHost',
  renderNavCollapseTail(
    navPlan([hop('self'), hop('window', { computed: true, key: identifier('k') })], 0),
    identifier('_self'),
    { cloneHost: hostSlot },
  ).property.type,
  HOST_SLOT,
);

// a live `?.` rides where the source wrote it; a vestigial one (over the always-defined ponyfill)
// is the plan's own verdict and never reaches the render as live
check(
  'tail/a live optional hop keeps its marker',
  renderNavCollapseTail(navPlan([hop('self'), hop('top', { optional: true })], 0), identifier('_self')).optional,
  true,
);

check(
  'tail/hops hang in plan order',
  (() => {
    const tail = renderNavCollapseTail(navPlan([hop('self'), hop('window'), hop('top')], 0), identifier('_self'));
    return `${ tail.property.name }/${ tail.object.property.name }/${ tail.object.object.name }`;
  })(),
  'top/window/_self',
);

// The synth guard partitions by tree position, including when a host removes source spans.
for (const spanless of [false, true]) {
  runBoth(
    `synth/kept probe partitions effects${ spanless ? ' without spans' : '' }`,
    "let held; let before = 0; let after = 0; (before++, held = globalThis.window)?.[(after++, 'self')].Array ?? {};",
    (adapter, program, label) => {
      const receiverPath = adapter.pickPath(program, 'LogicalExpression');
      if (spanless) {
        walkAstNodes({
          root: program.node,
          visit(node) {
            delete node.start;
            delete node.end;
            delete node.loc;
          },
        });
        check(`${ label }/spans stripped`, nodeSpan(receiverPath.node), null);
      }
      const plan = planSynthReceiverGuard({
        receiver: receiverPath.node,
        scope: receiverPath.scope,
        path: receiverPath,
        adapter: { ...adapter, hasBinding: ({ scope, name }) => !!scope.getBinding(name) },
        resolvePure: ({ name }) => name === 'window' ? null : { entry: name },
      });
      check(`${ label }/probe`, plan?.probe.type, 'AssignmentExpression');
      check(`${ label }/write`, plan?.probe.left.name, 'held');
      check(`${ label }/ahead`, plan?.ahead.map(node => node.argument?.name).join(','), 'before');
      check(`${ label }/after`, plan?.after.map(node => node.argument?.name).join(','), 'after');
      check(`${ label }/fallback`, plan?.fallback, receiverPath.node);
      // Child claims replace native slots after the source has supplied the guard proof.
      for (const name of ['before', 'after']) {
        const update = adapter.pickPath(program, 'UpdateExpression', item => item.node.argument.name === name);
        update.container[update.key] = { type: 'Identifier', name: `rewritten_${ name }` };
      }
      const store = adapter.pickPath(program, 'AssignmentExpression');
      store.container[store.key] = { type: 'Identifier', name: 'rewritten_probe' };
      check(`${ label }/live probe`, plan.probe.name, 'rewritten_probe');
      check(`${ label }/live ahead`, plan.ahead[0].name, 'rewritten_before');
      check(`${ label }/live after`, plan.after[0].name, 'rewritten_after');
    },
  );
}
for (const source of ['globalThis.self.Array ?? {};', '(globalThis.window?.self).Array ?? {};']) {
  runBoth('synth/dead and sealed guards stay with their own channels', source, (adapter, program, label) => {
    const receiverPath = adapter.pickPath(program, 'LogicalExpression');
    check(label, planSynthReceiverGuard({
      receiver: receiverPath.node,
      scope: receiverPath.scope,
      path: receiverPath,
      adapter: { ...adapter, hasBinding: ({ scope, name }) => !!scope.getBinding(name) },
      resolvePure: ({ name }) => name === 'window' ? null : { entry: name },
    }), null);
  });
}

// The caller-correct exception follows the receiver's slot, even when a binding supplies
// the pattern property's path. A function called from a default has its own execution boundary.
for (const [source, guarded] of [
  ['function f({ of } = globalThis.window?.self.Array) {}', false],
  ['function f({ of } = (0, globalThis.window?.self.Array)) {}', false],
  ['function f({ x: { of } = globalThis.window?.self.Array } = {}) {}', false],
  ['function f({ of } = (() => globalThis.window?.self.Array)()) {}', true],
  ['(({ of } = {}) => of)(globalThis.window?.self.Array);', true],
  ['function f(C = class { value = (({ of }) => of)(globalThis.window?.self.Array); }) {}', true],
  ['function f(C = class { static value = (({ of }) => of)(globalThis.window?.self.Array); }) {}', false],
  ['function f(C = class { [(({ of }) => of)(globalThis.window?.self.Array)]; }) {}', false],
]) runBoth('synth/caller-correct default boundary', source, (adapter, program, label) => {
  const receiverPath = adapter.pickPath(program, 'Identifier', path => path.node.name === 'Array').parentPath;
  const patternPath = adapter.pickPath(program, 'ObjectPattern');
  const propertyPath = { node: patternPath.node.properties[0], parentPath: patternPath };
  for (const path of [receiverPath, propertyPath]) check(
    `${ label }/${ path === receiverPath ? 'receiver' : 'pattern' }`,
    !!planSynthReceiverGuard({
      receiver: receiverPath.node,
      scope: receiverPath.scope,
      path,
      adapter: { ...adapter, hasBinding: ({ scope, name }) => !!scope.getBinding(name) },
      resolvePure: ({ name }) => name === 'window' ? null : { entry: name },
    }),
    guarded,
  );
});

for (const [source, collapsible] of [
  ['globalThis.window?.self.Object;', true],
  ['globalThis.window?.self.window?.Object;', false],
]) runBoth('synth/established probe is exact and does not prove a second probe', source, (adapter, program, label) => {
  const receiverPath = adapter.pickPath(program, 'ExpressionStatement').get('expression');
  const receiver = unwrapRuntimeExpr(receiverPath.node);
  const aliasCtx = {
    scope: receiverPath.scope,
    path: receiverPath,
    adapter: { ...adapter, hasBinding: ({ scope, name }) => !!scope.getBinding(name) },
  };
  function resolvePure({ name }) {
    return ['globalThis', 'self'].includes(name) ? { entry: name } : null;
  }
  const guard = planSynthReceiverGuard({ receiver, ...aliasCtx, resolvePure });
  check(`${ label }/without proof`, planProxyReceiver(receiver, { aliasCtx, resolvePure }), null);
  check(
    `${ label }/copied probe is not proof`,
    planProxyReceiver(
      receiver,
      { aliasCtx, resolvePure, guardedProbe: { ...guard.probe } },
    ),
    null,
  );
  check(`${ label }/exact proof`, !!planProxyReceiver(receiver, { aliasCtx, resolvePure, guardedProbe: guard.probe }), collapsible);
});

runBoth(
  'returned getter exposes its parameter only to type reads',
  'function wrap(x) { void x; return { data: x, get v() { return x; } }; }',
  (adapter, program, label) => {
    const fn = adapter.pickPath(program, 'FunctionDeclaration').node;
    const storage = calleeYieldedContainer(fn);
    const reads = calleeYieldedContainer(fn, { typeRead: true });
    check(`${ label }/storage keys`, storage.slots.map(([keys]) => keys.join('.')).join(','), 'data');
    check(`${ label }/read keys`, reads.slots.map(([keys]) => keys.join('.')).join(','), 'data,v');
    check(`${ label }/getter still holds a reference outside the data slot`, storage.confined.has(0), false);
    check(`${ label }/both reads forward the same parameter`, reads.confined.has(0), true);
  },
);

// Adding candidate parameters must not repeat the returned-container body's occurrence walk.
for (const literal of ['{ p0 }', '[p0]']) {
  runBoth(`yielded container/one occurrence walk/${ literal }`, 'function seed() {}', (adapter, _program, label) => {
    const counts = [];
    for (const width of [2, 64]) {
      const names = Array.from({ length: width }, (_, index) => `p${ index }`);
      const program = adapter.parseAndScope(`function pack(${ names.join(', ') }) {
        padding; observe(p1); return ${ literal };
      }`);
      const callee = adapter.pickPath(program, 'FunctionDeclaration').node;
      const padding = callee.body.body[0].expression;
      let reads = 0;
      Object.defineProperty(padding, 'type', { configurable: true, get() {
        reads++;
        return 'Identifier';
      } });
      const yielded = calleeYieldedContainer(callee, { unwrap: unwrapRuntimeExpr });
      counts.push(reads);
      checkTruthy(`${ label }/${ width }/counter is live`, reads > 0);
      check(`${ label }/${ width }/returned slot`, yielded?.slots[0][1], 0);
      check(`${ label }/${ width }/confined returned parameter`, yielded?.confined.has(0), true);
      check(`${ label }/${ width }/observed parameter escapes`, yielded?.confined.has(1), false);
      check(`${ label }/${ width }/unused parameters stay confined`, yielded?.confined.size, width - 1);
      check(
        `${ label }/${ width }/whole-callee confinement refuses the observed parameter`,
        calleeYieldedContainer(callee, { confined: true, unwrap: unwrapRuntimeExpr }),
        null,
      );
    }
    check(`${ label }/body walk count is independent of parameter count`, counts[1], counts[0]);
  });
}

for (const [label, source, captured] of [
  ['stable local', 'const Ctor = choose(); Ctor.of(1);', false],
  ['reachable writer', 'let Ctor = choose(); function change() { Ctor = Array; } expose(change); Ctor.of(1);', true],
  ['quiet free name', 'Ctor.of(1);', false],
]) runBoth(`guard receiver reuse/${ label }`, source, (parser, program, name) => {
  const path = parser.pickPath(program, 'MemberExpression', item => item.node.property.name === 'of');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const plan = planGuardedStaticNarrow({
    memberNode: path.node,
    parent: path.parentPath.node,
    path,
    adapter,
    meta: { key: 'of', guardedAliasHint: 'Array', captureGuardReceiver: true },
    resolvePure: meta => meta.kind === 'property' && meta.object === 'Array' && meta.key === 'of'
      ? { kind: 'static', entry: 'array/of', hintName: 'of' } : null,
  });
  checkTruthy(`${ name }/admitted`, plan && !plan.bail);
  check(`${ name }/capture`, !!plan.captureReceiver, captured);
  check(`${ name }/callee stays in its branch`, plan.callInBranches, true);
});

// Ordinary calls with observable arguments must not bind a possibly absent raw method first.
for (const [source, expected] of [
  ['receiver.of(effect());', 'call'],
  ['(receiver.of)(effect());', 'call'],
  ['receiver.of({ value: effect() });', 'call'],
  ['receiver.of(...effect());', 'call'],
  ['receiver.of(value);', 'call'],
  ['const value = 1; receiver.of(value);', 'read'],
  ['receiver.of(-1);', 'read'],
  ['receiver.of(1 + 2);', 'read'],
  ['receiver.of?.(effect());', 'call'],
  ['receiver?.of(effect());', 'call'],
]) runBoth(`uncaptured static argument timing/${ source }`, source, (parser, program, label) => {
  const path = parser.pickPath(program, 'MemberExpression', item => item.node.property.name === 'of')
    ?? parser.pickPath(program, 'OptionalMemberExpression', item => item.node.property.name === 'of');
  const parent = peelParenAndTSSlotPath(path).parentPath;
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const plan = planGuardedStaticNarrow({
    memberNode: path.node,
    parent: parent.node,
    path,
    adapter,
    meta: { key: 'of', guardedAliasHint: 'Array' },
    resolvePure: meta => meta.kind === 'property' && meta.object === 'Array' && meta.key === 'of'
      ? { kind: 'static', entry: 'array/of', hintName: 'of' } : null,
  });
  check(`${ label }/route`, plan?.bail ? 'bail' : plan?.callInBranches ? 'call' : 'read', expected);
  check(`${ label }/no receiver capture`, !!plan?.captureReceiver, false);
});

// Babel's OptionalCallExpression can be a plain in-chain call. Only its optional bit
// creates a new short-circuit; once created, that chain includes every subsequent step.
for (const type of ['CallExpression', 'OptionalCallExpression']) for (const optional of [false, true]) {
  const argument = identifier('argument');
  const built = renderGuardedChainTail([
    { type, optional, arguments: [argument] },
    { type: 'MemberExpression', computed: false, property: identifier('value') },
  ], identifier('method'), {
    cloneCall: (step, callee) => callExpression(callee, step.arguments, { optional: step.optional }),
  });
  const body = optional ? built.expression : built;
  check(`${ type }/${ optional }/chain`, built.type, optional ? 'ChainExpression' : 'MemberExpression');
  check(`${ type }/${ optional }/call`, body.object.optional, optional);
  check(`${ type }/${ optional }/argument`, body.object.arguments[0], argument);
}

// Parentheses around the base do not seal the optional hop after them; a non-null
// assertion inside its continuation erases without moving the tail outside the guard.
for (const [base, tail] of [['realm', '.length'], ['(realm)', '.length'], ['((realm))', '!.length']]) {
  runBoth(`guarded receiver wrapper/${ base }/${ tail }`, `let realm = globalThis; if (flag) realm = null;
    const result = ${ base }?.Array.of(3)${ tail };`, (parser, program, label) => {
    const path = parser.pickPath(program, 'MemberExpression', item => item.node.property.name === 'of')
      ?? parser.pickPath(program, 'OptionalMemberExpression', item => item.node.property.name === 'of');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    const plan = planGuardedStaticNarrow({
      memberNode: path.node,
      parent: path.parentPath.node,
      path,
      adapter,
      meta: { key: 'of', guardedAliasHint: 'Array', captureGuardReceiver: true },
      resolvePure: meta => meta.kind === 'property' && meta.object === 'Array' && meta.key === 'of'
        ? { kind: 'static', entry: 'array/of', hintName: 'of' } : null,
    });
    checkTruthy(`${ label }/admitted`, plan && !plan.bail);
    check(`${ label }/receiver hop`, plan?.receiverHop, path.node.object);
    check(`${ label }/tail belongs to the live branch`, plan?.chainTail?.at(-1)?.property.name, 'length');
  });
}

finish();
