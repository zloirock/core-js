// Decision tests for the wrapper-peel canon. Both plugins used to carry their own climb through
// the transparent wrappers an expression wears, and the two parsers spell those wrappers
// differently - babel strips source parens and folds `?.` into Optional* nodes, oxc keeps a
// ParenthesizedExpression and a ChainExpression. That is exactly the dialect gap a peel has to
// close, so the rule belongs to the core and is locked here for both parsers at once rather than
// in one leg's unit suite
import {
  aliasDeclScope,
  CHAIN_HOP_WRAPPER_TYPES,
  isDestructurePattern,
  peelParenAndTSParentPath,
  peelParenAndTSSlotChild,
  peelParenAndTSSlotPath,
  peelSkippableWrapperPath,
  peelTransparentExpr,
  precedesOrUnordered,
  provablyPrecedes,
  sequenceTailRunAbove,
  SKIPPABLE_WRAPPER_TYPES,
  unwrapRuntimeExpr,
} from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { deleteGuardKeepingHop, unbackedRealmHopFoldAbove } from '../../packages/core-js-polyfill-provider/detect-usage/resolve.js';
import { createChecker } from './harness.mjs';

const { check, checkTruthy, finish, runBoth } = createChecker('wrapper-peels');

function identPath(adapter, prog, name) {
  return adapter.pickPath(prog, 'Identifier', p => p.node.name === name);
}

// The sequence climb collects only value-tail prefixes, in execution order.
for (const [source, prefixes] of [
  ['(a(), (b(), root as any))?.window;', ['a()', 'b()']],
  ['((root as any)).window;', []],
  ['(root, other).window;', null],
  ['(held = root).window;', null],
  ['(a(), root)();', null],
]) {
  runBoth(`sequence reader/${ source }`, source, (adapter, program, label) => {
    const path = identPath(adapter, program, 'root');
    const before = JSON.stringify(program.node);
    const result = sequenceTailRunAbove(path);
    check(`${ label }/reader`, result?.member.property?.name ?? null, prefixes ? 'window' : null);
    if (prefixes) {
      check(`${ label }/slot`, result.top.node, result.member.object);
      check(`${ label }/path`, result.memberPath.node, result.member);
      check(`${ label }/order`, JSON.stringify(result.prefixes.map(node => source.slice(node.start, node.end))), JSON.stringify(prefixes));
    }
    check(`${ label }/read only`, JSON.stringify(program.node), before);
  }, ['typescript']);
}

// --- the PARENT answer is dialect-independent ---

// each wrapper spelling puts a different node above `arr`, and on the two parsers a different
// NUMBER of them; the climb has to end at the node that consumes the value either way
const RECEIVER_FORMS = [
  ['paren', '(arr).at(0);'],
  ['ts-as', '(arr as any).at(0);'],
  ['non-null', 'arr!.at(0);'],
  ['satisfies', '(arr satisfies any[]).at(0);'],
  ['nested paren over cast', '((arr as any)).at(0);'],
  ['cast over paren', '((arr) as any).at(0);'],
];

for (const [name, code] of RECEIVER_FORMS) {
  runBoth(`parent/${ name } climbs to the consuming member`, code, (adapter, prog, lbl) => {
    check(lbl, peelParenAndTSParentPath(identPath(adapter, prog, 'arr'))?.node?.type, 'MemberExpression');
  }, ['typescript']);

  // ... and the PAIR agrees: what the climb answers is the parent OF the node it hands back,
  // which is the identity every position question compares against
  runBoth(`pair/${ name } slot child fills the parent's slot`, code, (adapter, prog, lbl) => {
    const path = identPath(adapter, prog, 'arr');
    checkTruthy(lbl, peelParenAndTSParentPath(path).node.object === peelParenAndTSSlotChild(path));
  }, ['typescript']);
}

// the callee slot is the same question against a different slot name
runBoth('pair/callee slot child fills the callee', '(fn as any)(0);', (adapter, prog, lbl) => {
  const path = identPath(adapter, prog, 'fn');
  const parent = peelParenAndTSParentPath(path);
  check(`${ lbl } type`, parent?.node?.type, 'CallExpression');
  checkTruthy(`${ lbl } identity`, parent.node.callee === peelParenAndTSSlotChild(path));
}, ['typescript']);

// a bare node wears nothing: both peels answer with the node itself, and the climb with its parent
runBoth('pair/unwrapped node is its own slot child', 'arr.at(0);', (adapter, prog, lbl) => {
  const path = identPath(adapter, prog, 'arr');
  check(`${ lbl } slot path`, peelParenAndTSSlotPath(path), path);
  check(`${ lbl } slot child`, peelParenAndTSSlotChild(path), path.node);
  check(`${ lbl } parent`, peelParenAndTSParentPath(path)?.node?.type, 'MemberExpression');
}, ['typescript']);

// the pair's contract is about EVERY slot a parent can hold a child in, not only a receiver: each
// of these hosts matches its child by identity, and a wrapper the source wrote is what it holds
const SLOTS = [
  ['assignment left', '(arr as any) = 1;', 'AssignmentExpression', 'left'],
  ['assignment right', 'x = (arr as any);', 'AssignmentExpression', 'right'],
  ['tagged template tag', '(arr as any)`t`;', 'TaggedTemplateExpression', 'tag'],
  ['for-of right', 'for (const v of (arr as any)) void v;', 'ForOfStatement', 'right'],
  ['unary argument', 'void (arr as any);', 'UnaryExpression', 'argument'],
  ['spread argument', 'f(...(arr as any));', 'SpreadElement', 'argument'],
  ['await argument', 'async () => await (arr as any);', 'AwaitExpression', 'argument'],
  ['binary left', '(arr as any) + 1;', 'BinaryExpression', 'left'],
  // the STATEMENT is a host too: a wrapper in expression-statement position is what the statement
  // holds, and a discard question asked with the inner node finds it in no slot at all
  ['expression statement', '(arr as any);', 'ExpressionStatement', 'expression'],
  ['declarator init', 'const v = (arr as any);', 'VariableDeclarator', 'init'],
];

for (const [name, code, hostType, slot] of SLOTS) {
  runBoth(`slots/${ name } holds the wrapper, not the inner node`, code, (adapter, prog, lbl) => {
    const path = identPath(adapter, prog, 'arr');
    const parent = peelParenAndTSParentPath(path);
    check(`${ lbl } host`, parent?.node?.type, hostType);
    checkTruthy(`${ lbl } identity`, parent.node[slot] === peelParenAndTSSlotChild(path));
  }, ['typescript']);
}

// --- the optional-chain marker is where the two wrapper sets part ---

// a SEAL over an optional chain: asking for the POSITION must stop at the marker (the
// short-circuit is part of the value being judged), while asking what the outer member reads
// through has to pass it - and only one parser HAS the marker, which is why the answer is
// pinned through the wrapper SET rather than through a node type
runBoth('sets/skippable climb passes the chain marker', '(a?.b).at(0);', (adapter, prog, lbl) => {
  const inner = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === 'b')
    ?? adapter.pickPath(prog, 'OptionalMemberExpression', p => p.node.property?.name === 'b');
  check(lbl, peelParenAndTSParentPath(inner, SKIPPABLE_WRAPPER_TYPES)?.node?.type, 'MemberExpression');
}, ['typescript']);

// ... and the DEFAULT set is the transparent one: a caller that names no set is asking a POSITION
// question, and the marker is the short-circuit that position belongs to. widening the default
// silently turns every such caller into a value question, which is the one thing the pair may not
// do on its own - so each of the three forms is asked with a marker in its way
runBoth('sets/default parent climb stops at the chain marker', '((a?.b)).at(0);', (adapter, prog, lbl) => {
  const inner = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === 'b')
    ?? adapter.pickPath(prog, 'OptionalMemberExpression', p => p.node.property?.name === 'b');
  const parent = peelParenAndTSParentPath(inner);
  // babel spells the same source without a marker node at all, so the climb reaches the member
  check(lbl, parent?.node?.type, adapter.name === 'babel' ? 'MemberExpression' : 'ChainExpression');
}, ['typescript']);

runBoth('sets/default slot peel stops at the chain marker', '((a?.b)).at(0);', (adapter, prog, lbl) => {
  const inner = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === 'b')
    ?? adapter.pickPath(prog, 'OptionalMemberExpression', p => p.node.property?.name === 'b');
  // asked through BOTH halves: the node form forwards its own default, so only the path form
  // answers for a caller that reaches the slot peel directly
  const bare = adapter.name === 'babel' ? 'OptionalMemberExpression' : 'MemberExpression';
  check(`${ lbl } slot path`, peelParenAndTSSlotPath(inner)?.node?.type, bare);
  check(`${ lbl } slot child`, peelParenAndTSSlotChild(inner)?.type, bare);
  // ... and the pair still agrees: the parent holds exactly what the slot peel hands back
  const parent = peelParenAndTSParentPath(inner);
  checkTruthy(`${ lbl } pair`, parent.node.expression === peelParenAndTSSlotChild(inner)
    || parent.node.object === peelParenAndTSSlotChild(inner));
}, ['typescript']);

// --- the descent: the node a wrapper stack holds ---

for (const [name, code] of RECEIVER_FORMS) {
  // the path descent and the node peel answer the SAME node - the pair of spellings the two
  // bindings used to keep by hand, one walking paths and one walking nodes
  runBoth(`descent/${ name } reaches the bare receiver`, code, (adapter, prog, lbl) => {
    const member = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === 'at');
    const objectPath = member.get('object');
    check(`${ lbl } path descent`, peelSkippableWrapperPath(objectPath)?.node?.name, 'arr');
    check(`${ lbl } node peel`, unwrapRuntimeExpr(member.node.object)?.name, 'arr');
  }, ['typescript']);
}

// the descent through a chain marker: only the node under it bears the read
runBoth('descent/chain marker is peeled by the runtime peel', '(a?.b).at(0);', (adapter, prog, lbl) => {
  const member = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === 'at');
  const inner = unwrapRuntimeExpr(member.node.object);
  check(lbl, inner?.property?.name, 'b');
}, ['typescript']);

// --- the two wrapper sets, element-wise on their own domain ---

// the whole reason both forms exist: one peels the optional-chain marker, the other must not -
// a caller judging a VALUE reads through it, a caller judging a SHORT-CIRCUIT judges it
const CHAIN = { type: 'ChainExpression', expression: { type: 'Identifier', name: 'x' } };
check('sets/the transparent peel keeps the chain marker', peelTransparentExpr(CHAIN).type, 'ChainExpression');
check('sets/the runtime peel takes it', unwrapRuntimeExpr(CHAIN).type, 'Identifier');
check('sets/the transparent peel is null-safe', peelTransparentExpr(null), null);
check(
  'sets/the transparent peel walks a stack',
  peelTransparentExpr({ type: 'ParenthesizedExpression', expression: { type: 'TSAsExpression', expression: CHAIN } }).type,
  'ChainExpression',
);

// --- the destructure-pattern predicate over its closed domain ---

// the set is enumerable, so the predicate is checked element-wise: both members, a lookalike that
// is NOT one, and the two empty spellings a walk hands it
check('pattern/an object pattern is one', isDestructurePattern({ type: 'ObjectPattern' }), true);
check('pattern/an array pattern is one', isDestructurePattern({ type: 'ArrayPattern' }), true);
check('pattern/an array EXPRESSION is not', isDestructurePattern({ type: 'ArrayExpression' }), false);
check('pattern/null is not', isDestructurePattern(null), false);
check('pattern/a typeless node is not', isDestructurePattern({}), false);

// --- the alias declaration scope, priority-first ---

// the priority IS the rule (the declaration's own path sees the shadows the declaration saw), and
// each arm is asked separately - spelled per site, sites used to drop one arm or the other
check(
  'alias-scope/the declaration path wins',
  aliasDeclScope({ path: { scope: 'path-scope' }, scope: 'binding-scope' }, 'use-scope'),
  'path-scope',
);
check(
  'alias-scope/the binding scope answers when the path carries none',
  aliasDeclScope({ scope: 'binding-scope' }, 'use-scope'),
  'binding-scope',
);
check('alias-scope/the use scope is the floor', aliasDeclScope({}, 'use-scope'), 'use-scope');
check('alias-scope/a missing binding falls to the use scope', aliasDeclScope(null, 'use-scope'), 'use-scope');

// --- textual order, and what an unordered pair means to each caller ---

const A = { start: 0, end: 5 };
const B = { start: 10, end: 20 };
check('order/ordered pair reads the same both ways', `${ precedesOrUnordered(A, B) }${ provablyPrecedes(A, B) }`, 'truetrue');
check('order/reversed pair reads false both ways', `${ precedesOrUnordered(B, A) }${ provablyPrecedes(B, A) }`, 'falsefalse');
// the whole point of two names: a parser without positions gets the answer SAFE for the question
check('order/unordered counts as preceding for the dominance walk', precedesOrUnordered({ end: undefined }, B), true);
check('order/... and is not proof for the gate that needs one', provablyPrecedes({ end: undefined }, B), false);
check('order/touching spans count as preceding', precedesOrUnordered({ start: 0, end: 10 }, B), true);

// --- the peels over their whole wrapper domain ---

// the vocabulary is CLOSED, so the peels are checked over it rather than over examples: every
// stack up to three wrappers, against the contract each peel states. the marker is always the
// LAST wrapper a parser can put on a spine (ESTree marks the chain at its root, and what it wraps
// is the chain - a member or a call), so a stack carrying one anywhere else is not built
const STACK_WRAPPERS = [
  'ParenthesizedExpression',
  'ChainExpression',
  'TSAsExpression',
  'TSSatisfiesExpression',
  'TSTypeAssertion',
  'TSNonNullExpression',
  'TSInstantiationExpression',
  'TypeCastExpression',
];

function * wrapperStacks(depth) {
  if (depth === 0) {
    yield [];
    return;
  }
  for (const rest of wrapperStacks(depth - 1)) {
    yield rest;
    for (const wrapper of STACK_WRAPPERS) yield [wrapper, ...rest];
  }
}

function buildStack(stack, core) {
  let node = core;
  for (const type of [...stack].reverse()) node = { type, expression: node };
  return node;
}

{
  const core = { type: 'MemberExpression', object: { type: 'Identifier', name: 'a' }, property: { type: 'Identifier', name: 'b' } };
  let checked = 0;
  const wrong = [];
  for (const stack of wrapperStacks(3)) {
    const marker = stack.indexOf('ChainExpression');
    if (marker !== -1 && (marker !== stack.length - 1 || stack.lastIndexOf('ChainExpression') !== marker)) continue;
    const node = buildStack(stack, core);
    checked++;
    // the runtime peel takes the whole stack; the transparent one stops where the marker starts
    if (unwrapRuntimeExpr(node) !== core) wrong.push(`runtime/${ stack.join('>') }`);
    let transparentEnd = node;
    while (transparentEnd.type !== 'ChainExpression' && transparentEnd !== core) transparentEnd = transparentEnd.expression;
    if (peelTransparentExpr(node) !== transparentEnd) wrong.push(`transparent/${ stack.join('>') }`);
    // the chain-hop set reads through TS assertions and the marker, and STOPS at a source paren
    const paren = stack.indexOf('ParenthesizedExpression');
    let chainHopEnd = node;
    while (CHAIN_HOP_WRAPPER_TYPES.has(chainHopEnd.type)) chainHopEnd = chainHopEnd.expression;
    if (paren === -1 ? chainHopEnd !== core : chainHopEnd.type !== 'ParenthesizedExpression') {
      wrong.push(`chain-hop/${ stack.join('>') }`);
    }
  }
  checkTruthy(`domain/every wrapper stack up to three deep (${ checked } stacks)`, checked > 100 && !wrong.length);
  if (wrong.length) check('domain/first disagreement', wrong[0], '(none)');
}

// --- the wrapper a call site does NOT have to peel ---

// the plugin-shaped adapter surface the delete canon consults, and a resolver that answers for the
// polyfillable names only - an environment probe (`window`, `self`, `chrome`) resolves to nothing,
// which is what makes its `?.` a live one
function guardAdapter(adapter) {
  return {
    ...adapter,
    method: 'usage-global',
    isStringLiteral(node) { return node.type === 'StringLiteral' || (node.type === 'Literal' && typeof node.value === 'string'); },
    getStringValue(node) { return node.value; },
    hasBinding({ scope, name }) { return !!scope?.getBinding?.(name); },
    getBinding({ scope, name }) { return scope?.getBinding?.(name) ?? null; },
    isMutatedStatic() { return false; },
  };
}

const POLYFILLABLE = new Set(['Array', 'Map', 'Promise', 'Set']);
function guardResolvePure(meta) {
  return meta?.kind === 'global' && POLYFILLABLE.has(meta.name)
    ? { entry: `actual/${ meta.name.toLowerCase() }/constructor`, hintName: meta.name }
    : null;
}

// `deleteGuardKeepingHop` is the delete fold's one exception, and every channel hands it whatever
// the span it walked ended on - a chain marker, a source paren, a TS cast, and a different one per
// parser off the same source. it opens on `unwrapRuntimeExpr` and reads the argument through
// nothing else, so its answer is INVARIANT under the wrapper stack above it. that invariant is what
// a call site leans on when it passes its raw top: a peel re-spelled at the call site covers a
// SUBSET of this set at best, and the one that stood in the unplugin's delete question covered the
// marker alone while the climb feeding it ran through the whole skippable set
const DELETE_GUARD_ARGUMENTS = [
  ['a live probe guard over a call root is kept', 'delete ut().window?.self.chrome;', true],
  ['a plain nav keeps nothing', 'delete globalThis.window.self.chrome;', false],
];

for (const [name, code, keeps] of DELETE_GUARD_ARGUMENTS) {
  runBoth(`argument/${ name } through every wrapper stack`, code, (adapter, prog, lbl) => {
    const argument = adapter.pickPath(prog, 'UnaryExpression', p => p.node.operator === 'delete').get('argument');
    const ctx = { scope: argument.scope, adapter: guardAdapter(adapter), path: argument };
    const bare = deleteGuardKeepingHop(argument.node, guardResolvePure, ctx);
    // a row that answered null for every input would pass each stack while locking nothing
    check(`${ lbl } bare answer`, !!bare, keeps);
    const wrong = [];
    let checked = 0;
    for (const stack of wrapperStacks(3)) {
      const marker = stack.indexOf('ChainExpression');
      if (marker !== -1 && (marker !== stack.length - 1 || stack.lastIndexOf('ChainExpression') !== marker)) continue;
      checked++;
      if (deleteGuardKeepingHop(buildStack(stack, argument.node), guardResolvePure, ctx) !== bare) {
        wrong.push(stack.join('>'));
      }
    }
    checkTruthy(`${ lbl } invariant over ${ checked } stacks`, checked > 100 && !wrong.length);
    if (wrong.length) check(`${ lbl } first disagreement`, wrong[0], '(none)');
  }, ['typescript']);
}

// --- the wrapper a fold's REFUSAL may not step over ---

// the other side of the same hop: a live `?.` ABOVE an unbacked realm hop TESTS that hop's value,
// so the run folds nowhere - and the reader stands behind whatever wrappers the source wrote
// between them. read through a fixed parent step the layer answers "nothing reads this hop" for
// every wrapped spelling and folds the hop away, which under a mutating consumer drops the very
// `?.` deciding whether the act lands. the paren spelling is the one this suite cannot reach (babel
// drops it), and the emitters run against each other on it
const POLYFILLABLE_REALM = new Set(['globalThis', 'self']);
function foldResolvePure(meta) {
  return meta?.kind === 'global' && POLYFILLABLE_REALM.has(meta.name)
    ? { entry: `actual/${ meta.name === 'self' ? 'self' : 'global-this' }`, hintName: meta.name } : null;
}

const FOLD_READER_FORMS = [
  // the `?.` TESTING the hop refuses the fold - and stands behind whatever the source wrote
  ['tested hop, bare reader', 'globalThis.self.window?.deleteBox;', false, false],
  ['tested hop, cast between them', '(globalThis.self.window as any)?.deleteBox;', false, false],
  [
    'tested hop, non-null between them',
    '// @ts-expect-error a realm member the lib does not declare stands for any global the user adds\n'
    + 'globalThis.self.window!?.deleteBox;',
    false,
    false,
  ],
  [
    'tested hop, satisfies between them',
    '// @ts-expect-error a realm member the lib does not declare stands for any global the user adds\n'
    + '(globalThis.self.window satisfies any)?.deleteBox;',
    false,
    false,
  ],
  ['tested hop, two casts between them', '((globalThis.self.window as any) as any)?.deleteBox;', false, false],
  // NEGATIVES: nothing TESTS the hop - the run folds onto the ponyfill below it either way
  ['no reader above the hop', 'globalThis.self.window.deleteBox;', true, false],
  ['a PLAIN reader through the same cast', '(globalThis.self.window as any).deleteBox;', true, false],
  // a LITERAL-keyed hop is the dotted one in disguise: this walk answers by the hop's NAME, and the
  // positional half - which hops stand over a ponyfill, and whether the run is the value the source
  // reads - is the caller's, so the two spellings answer alike in every position, TERMINAL included
  ['literal-keyed hop, bare reader', "globalThis.self['window'].deleteBox;", true, false],
  ['literal-keyed hop, cast between them', "(globalThis.self['window'] as any).deleteBox;", true, false],
  ['dotted hop standing terminal', 'globalThis.self.window;', true, false],
  ['literal-keyed hop standing terminal', "globalThis.self['window'];", true, false],
  // the DELETED flavor stops at the operator, which the same wrappers hide from a fixed parent step
  ['deleted slot, bare', 'delete globalThis.self.window;', false, true],
  ['deleted slot, sealed', 'delete (globalThis.self.window);', false, true],
  ['deleted slot, cast', '// @ts-expect-error deleting through a cast is the shape under test\ndelete (globalThis.self.window as any);', false, true],
  // NEGATIVE: a hop the delete NAVIGATES rather than names still folds under the operator
  ['deleted slot one hop up', 'delete globalThis.self.window.deleteBox;', true, true],
  ['deleted conditional is not a carrier', 'delete (choice ? globalThis.self : other).window.deleteBox;', false, true],
  ['deleted null test is not a carrier', 'delete (globalThis.self == null).window.deleteBox;', false, true],
  ['deleted optional above a sequence', 'delete (effect(), globalThis.self.window)?.deleteBox;', false, true],
  ['deleted sequence navigates', 'delete (effect(), globalThis.self).window.deleteBox;', true, true],
];

for (const [name, code, folds, deleted] of FOLD_READER_FORMS) {
  runBoth(`fold-refusal/${ name }`, code, (adapter, prog, lbl) => {
    const base = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === 'self' || p.node.property?.value === 'self');
    const ctx = { adapter: guardAdapter(adapter), resolvePure: foldResolvePure };
    check(lbl, !!unbackedRealmHopFoldAbove(base, base.node, ctx, { deleted }), folds);
  }, ['typescript']);
}

finish();
