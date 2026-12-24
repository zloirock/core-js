// Decision tests for the destructure pieces the bindings stopped owning: the collapsed
// spelling of a proxy-receiver plan, the memo re-read target, the catch-clause relocation
// gate and the own-output sentinel census. All four were written twice - once per binding -
// and a fixture only proves the two agreed on the shapes the corpus happens to carry
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { planMemoReadTarget } from '../../packages/core-js-polyfill-provider/detect-usage/members.js';
import { buildNestedDestructurePlan, planCatchClauseExtraction, resolvePolyfillableStaticProp } from '../../packages/core-js-polyfill-provider/detect-usage/destructure-plan.js';
import {
  buildDestructureLeafMeta,
  classifyDestructureLeafHost,
  computedRootMemoChain,
  decidedSelection,
  destructurePropLeafMeta,
  destructureRetainsLiteralWrapper,
  destructureSourceIsLiteralWrapper,
  isReReferenceableAcrossReads,
  patternStaticNeedsExtraction,
  patternClaimIsRealmHop,
  residualInitRunsEffects,
  resolveNestedReceiverChain,
  resolvePositionalElementSlot,
  seKeyStaticOwesTheMirror,
} from '../../packages/core-js-polyfill-provider/detect-usage/destructure.js';
import { restSentinelNamesReducer, sentinelAlreadyProcessed } from '../../packages/core-js-polyfill-provider/detect-usage/own-output.js';
import { HOST_SLOT, hostSlot, renderProxyReceiverPlan, callExpression, identifier } from '../../packages/core-js-polyfill-provider/render.js';
import {
  planArrayWrapperCapture,
  planRetainedObjectCapture,
  renderArrayWrapperCapture,
  renderArrayDestructurePlan,
  reusableArrayCaptureReceiver,
} from '../../packages/core-js-polyfill-provider/destructure-host-shape.js';
import { buildOffsetToLine } from '../../packages/core-js-polyfill-provider/helpers/source-scan.js';
import {
  capturedPatternSource,
  collectFileCensus,
  isCapturedKeyedPattern,
  isPropertyNode,
  markCapturedKeyedPattern,
  markCapturedPatternSource,
  patternFullyConsumed,
  walkAstNodes,
} from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { createChecker } from './harness.mjs';

const { check, checkDeep, checkTruthy, finish, runBoth } = createChecker('destructure-collapse');

for (const [name, source, expected, kind = 'static'] of [
  ['literal array', 'const [{ from }] = [Array];', true],
  ['literal object', 'const { w: { from } } = { w: Array };', true],
  ['held array', 'const held = [Array]; const [{ from }] = held;', true],
  ['assignment', 'let from; ({ w: { from } } = { w: Array });', true],
  ['container default', 'function read({ w: { from } } = { w: Array }) {}', true],
  ['inner container default', 'function read({ w: { x: { from } } = { x: Array } }) {}', true],
  ['direct realm', 'const { Array: { from } } = globalThis;', false],
  ['empty default', 'const { Array: { from } = {} } = globalThis;', false],
  ['independent receiver default', 'const [{ from } = Array] = source;', false],
  ['IIFE literal', 'const { w: { from } } = (() => ({ w: Array }))();', true],
  ['array IIFE literal', 'const [{ from }] = (() => [Array])();', true],
  ['async IIFE is not a literal', 'const { C: { from } } = (async () => ({ C: Array }))();', false],
  ['IIFE dependent on a parameter', 'const { C: { from } } = (C => ({ C }))(Array);', false],
  ['function IIFE literal', 'const { w: { from } } = (function () { return { w: Array }; })();', true],
  ['nested IIFE literal', 'const { w: { from } } = (() => (() => ({ w: Array }))())();', true],
  ['held IIFE literal', 'const held = (() => ({ w: Array }))(); const { w: { from } } = held;', true],
  ['IIFE default', 'function read({ w: { from } } = (() => ({ w: Array }))()) {}', true],
  ['IIFE loop element', 'for (const { w: { from } } of [(() => ({ w: Array }))()]) {}', true],
  ['IIFE realm return', 'const { Array: { from } } = (() => globalThis)();', false],
  ['call fallback', 'const { 0: { from } = {} } = make();', false],
  ['loop body after an effect', 'for (const row of [{ C: Array }]) { effect(); const { C: { from } } = row; }', true],
  ['loop body nested block', 'for (const row of [{ C: Array }]) { if (flag) { const { C: { from } } = row; } }', true],
  ['loop body closure', 'for (const row of [{ C: Array }]) { const read = () => { const { C: { from } } = row; }; }', true],
  ['loop body assignment', 'let from; for (const row of [{ C: Array }]) { effect(); ({ C: { from } } = (row)); }', true],
  ['loop body alias', 'for (const row of [{ C: Array }]) { const held = row; const { C: { from } } = held; }', true],
  ['nested loop aliases', 'for (const row of [{ C: Array }]) for (const held of [row]) { const { C: { from } } = held; }', true],
  ['nested loop mixed sources', 'for (const row of [{ C: Array }]) for (const held of [row, source]) { const { C: { from } } = held; }', false],
  ['nested loop source reassigned', 'for (let row of [{ C: Array }]) { row = source; for (const held of [row]) { const { C: { from } } = held; } }', false],
  ['cyclic loop source', 'for (var row of [held]) for (var held of [row]) { const { C: { from } } = held; }', false],
  ['loop source prefix', 'for (const row of [(effect(), { C: Array })]) { const { C: { from } } = row; }', true],
  ['loop mixed sources', 'for (const row of [{ C: Array }, source]) { const { C: { from } } = row; }', false],
  ['loop source reassigned', 'for (let row of [{ C: Array }]) { row = source; const { C: { from } } = row; }', false],
  ['loop shadow', 'for (const row of [{ C: Array }]) { function read(row) { const { C: { from } } = row; } }', false],
  ['IIFE parameter', '(({ C: { from } }) => from)({ C: Array });', true],
  ['IIFE array parameter', '(([{ from }]) => from)([Array]);', true],
  ['IIFE unknown argument', '(({ C: { from } }) => from)(source);', false],
  ['instance sibling', 'const [{ from }] = [Array.prototype];', false, 'instance'],
]) runBoth(`retained literal wrapper/${ name }`, source, (parser, program, label) => {
  const propPath = parser.pickPath(
    program,
    parser.name === 'babel' ? 'ObjectProperty' : 'Property',
    item => item.parentPath.node.type === 'ObjectPattern' && item.node.key.name === 'from',
  );
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const before = JSON.stringify(propPath.node);
  check(label, destructureRetainsLiteralWrapper({ propPath, kind, adapter }), expected);
  check(`${ label }/query keeps source`, JSON.stringify(propPath.node), before);
});

for (const [name, source] of [
  ['declaration', 'const [{ from }] = [flag ? Array : foreign];'],
  ['assignment', 'let from; ([{ from }] = [flag ? Array : foreign]);'],
  ['array parameter', '(([{ from }]) => from)([flag ? Array : foreign]);'],
  ['object parameter', '(({ w: [{ from }] }) => from)({ w: [flag ? Array : foreign] });'],
  ['spread parameter', '(([{ from }]) => from)(...[[flag ? Array : foreign]]);'],
  ['wrapped selection', '(([{ from }]) => from)([(effect(), flag ? Array : foreign)]);'],
  ['logical selection', '(([{ from }]) => from)([foreign || Array]);'],
]) runBoth(`literal wrapper branch admission/${ name }`, source, (parser, program, label) => {
  const propPath = parser.pickPath(
    program,
    parser.name === 'babel' ? 'ObjectProperty' : 'Property',
    item => item.parentPath.node.type === 'ObjectPattern' && item.node.key.name === 'from',
  );
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const meta = buildDestructureLeafMeta({
    descriptor: classifyDestructureLeafHost({ objectPattern: propPath.parentPath }),
    key: 'from',
    adapter,
  });
  check(`${ label }/existing branch proof`, meta?.fromFallback, true);
  check(`${ label }/source remains a literal`, destructureRetainsLiteralWrapper({ propPath, kind: 'static', adapter }), true);
  check(`${ label }/generic route is not forbidden`, destructureRetainsLiteralWrapper({
    propPath,
    kind: 'static',
    adapter,
    meta,
  }), false);
});

runBoth('captured pattern source identity', 'const source = { C: Array }; const { C: { from } } = unknown;', (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ObjectPattern');
  const source = parser.pickPath(program, 'ObjectExpression').node;
  const pattern = path.node.id;
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const ctx = { scope: path.scope, adapter, path };
  const record = { node: source, ctx };
  check(`${ label }/unmarked source`, destructureSourceIsLiteralWrapper(path.node.init, ctx, pattern), false);
  markCapturedPatternSource(pattern, record);
  check(`${ label }/source identity`, capturedPatternSource(pattern), record);
  check(`${ label }/capture preserves source`, destructureSourceIsLiteralWrapper(path.node.init, ctx, pattern), true);
  check(`${ label }/source provenance is not a moved leaf`, isCapturedKeyedPattern(pattern), false);
  check(`${ label }/unregistered clone`, destructureSourceIsLiteralWrapper(path.node.init, ctx, { ...pattern }), false);
  markCapturedKeyedPattern(pattern);
  check(`${ label }/marking a moved leaf keeps source`, capturedPatternSource(pattern), record);
});

for (const [name, source, object, placement] of [
  ['literal default', 'function read([{ entries }] = [Object]) {}', null, null],
  ['selected default', 'function read([{ entries }] = [flag ? Object : {}]) {}', null, null],
  ['inner default', 'function read({ a: { b: { entries } = Map } = { b: undefined } } = { a: undefined }) {}', 'Map', 'static'],
  [
    'imported inner default',
    'import M from "@core-js/pure/actual/map/constructor"; function read({ a: { b: { entries } = M } = { b: undefined } } = { a: undefined }) {}',
    null,
    'prototype',
  ],
]) runBoth(`parameter default receiver/${ name }`, source, (parser, program, label) => {
  const objectPattern = parser.pickPath(program, 'ObjectPattern', path => path.node.properties.some(prop => prop.key?.name === 'entries'));
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const meta = buildDestructureLeafMeta({
    descriptor: classifyDestructureLeafHost({ objectPattern }),
    key: 'entries',
    adapter,
    resolvePure: candidate => candidate.object
      ? candidate.object === 'Object' ? { kind: 'static', entry: 'object/entries' } : null
      : { kind: 'instance', entry: 'instance/entries' },
  });
  check(`${ label }/object`, meta?.object, object);
  check(`${ label }/placement`, meta?.placement, placement);
});

// Plain deep proxy navigation uses the receiver's throw proof; live guards and a
// shadowed host still need the source's runtime selection.
for (const [name, source, folded] of [
  ['deep effect-key namespace stays native', 'let count = 0; const { getOwnPropertyNames } = globalThis.self[(count++, "window")].Object || Object;', false],
  ['quiet namespace collapse', 'const { getOwnPropertyNames } = globalThis.self.window.Object || Object;', true],
  ['live window guard', 'let count = 0; const { getOwnPropertyNames } = globalThis.window?.self[(count++, "window")].Object || Object;', false],
  ['missing optional namespace', 'const { getOwnPropertyNames } = globalThis.window?.Object || Object;', false],
  ['shadowed host', 'function read(globalThis) { let count = 0; const { getOwnPropertyNames } = globalThis.self[(count++, "window")].Object || Object; }', false],
]) runBoth(`logical namespace collapse/${ name }`, source, (parser, program, label) => {
  const path = parser.pickPath(program, 'LogicalExpression');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-pure',
    isEntryAvailable: () => true,
  });
  const original = JSON.stringify(path.node);
  const decision = decidedSelection(path.node, { scope: path.scope, adapter, path });
  check(`${ label }/dead right`, decision?.skip ?? null, folded ? 'right' : null);
  check(`${ label }/running value`, decision?.fold ?? null, folded ? 'left' : null);
  check(`${ label }/source remains live`, JSON.stringify(path.node), original);
});

for (const [name, source, expected, mutations = []] of [
  ['free source identifier', 'const [{ at, keys }] = [arr];', true],
  ['constant source identifier', 'const arr = []; const [{ at, keys }] = [arr];', true],
  ['completed source write', 'let arr = []; arr = other; const [{ at, keys }] = [arr];', true],
  ['getter can rebind source', 'let arr = []; const holder = { get at() { arr = other; } }; const [{ at, keys }] = [arr];', false],
  ['live import', 'import arr from "other"; const [{ at, keys }] = [arr];', false],
  ['written global source', 'arr = other; const [{ at, keys }] = [arr];', false, ['globalThis.arr']],
  ['member source', 'const [{ at, keys }] = [holder.rows];', false],
]) runBoth(`pattern receiver reuse/${ name }`, source, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', p => p.node.id.type === 'ArrayPattern');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-pure',
    getMutatedStatics: () => new Set(mutations),
  });
  check(label, isReReferenceableAcrossReads(path.node.init.elements[0], { path, scope: path.scope, adapter }), expected);
});

for (const [name, declaration, reusable] of [
  ['free name', '', true],
  ['ambient name', 'declare const box: { includes: unknown, y: { at: unknown } };', true],
  ['live import', 'import box from "other";', false],
  ['constant binding', 'const box = {};', true],
  ['completed frame write', 'let box = {}; box = other;', true],
]) runBoth(`nested receiver root/${ name }`, `${ declaration } const { includes, y: { at } } = box;`, (parser, program, label) => {
  const prop = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property', item => item.node.key.name === 'at');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  check(`${ label } shared source requires a reusable root`, !!resolveNestedReceiverChain(prop, { soleSlots: true, adapter }), reusable);
  checkTruthy(`${ label } explicit root capture retains the claim`, resolveNestedReceiverChain(prop, { soleSlots: true, rootMemoized: true, adapter }));
  check(`${ label } shared memo owns an unstable root`, !!computedRootMemoChain(prop, adapter), !reusable);
});

for (const effect of ['', 'effect(); ']) runBoth(
  'nested receiver root/realm call memo retains its spelling',
  `function get() { ${ effect }return globalThis; } const { Array: { prototype: { flat }, isArray } } = get();`,
  (parser, program, label) => {
    const prop = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property', item => item.node.key.name === 'flat');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    const host = parser.pickPath(program, 'VariableDeclarator');
    const original = JSON.stringify(host.node);
    const chain = computedRootMemoChain(prop, adapter);
    check(`${ label }/call retained`, chain?.root.type, 'CallExpression');
    checkDeep(`${ label }/receiver keys`, chain?.keys, ['Array', 'prototype']);
    check(`${ label }/source unchanged`, JSON.stringify(host.node), original);
  },
);

for (const pattern of ['{ list: [{ at }], y }', '{ y, list: [{ at }] }', '{ outer: { list: [{ at }] }, y }']) runBoth(
  'array plan/keyed assignment keeps its sibling slots',
  `let at, y; (${ pattern } = source);`,
  (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'AssignmentExpression');
    const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
    const original = JSON.stringify(arrayPath.node);
    const plan = buildNestedDestructurePlan({
      arrayPath,
      adapter,
      resolvePure: meta => meta.key === 'at' ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null,
    });
    check(`${ label }/ordered capture`, plan?.array.keyedCapture?.splitCapture, true);
    check(`${ label }/one source evaluation`, plan?.array.keyedCapture?.init, arrayPath.node.right);
    check(`${ label }/claims wait for the captured array`, plan?.extractions.length, 0);
    check(`${ label }/source unchanged`, JSON.stringify(arrayPath.node), original);
  },
);

for (const [receiver, globalEntry, expected] of [
  ['Map', 'map', false],
  ['Map', 'map/constructor', true],
  ['Array', null, true],
  ['this', null, false],
]) runBoth('pattern-valued static/namespace ownership', `const { groupBy: { length } } = ${ receiver };`, (parser, program, label) => {
  const prop = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property', item => item.node.key.name === 'groupBy');
  function resolvePure(meta) {
    return meta.kind === 'global' ? globalEntry && { kind: 'global', entry: globalEntry }
      : { kind: 'static', entry: 'map/group-by' };
  }
  check(label, patternStaticNeedsExtraction(prop, { kind: 'property', object: receiver, key: 'groupBy' }, { resolvePure, mode: 'actual' }), expected);
});

for (const [pattern, kind, expected] of [
  ['{ self: { value } }', 'global', true],
  ['{ self: { value } = {} }', 'global', true],
  ['{ self: value }', 'global', false],
  ['{ [key()]: { value } }', 'global', false],
  ['{ self: { value } }', 'instance', false],
]) runBoth('pattern-valued realm hop/anchor ownership', `const ${ pattern } = globalThis;`, (parser, program, label) => {
  const prop = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  check(label, patternClaimIsRealmHop(prop, { key: 'self' }, { adapter, resolvePure: () => ({ kind }) }), expected);
});

// Mirror ownership depends on the key's scoped effects, the constructor hop and the root's throw.
for (const [name, source, expected, kind = 'static', placement = 'static'] of [
  ['effectful declaration', 'const { Array: { [(effect(), "from")]: from } } = globalThis;', true],
  ['effectful assignment', 'let from; ({ Array: { [(effect(), "from")]: from } } = globalThis);', true],
  ['scoped getter key', 'const box = { get key() { effect(); return "from"; } }; '
    + 'const { Array: { [(box.key, "from")]: from } } = globalThis;', true],
  ['scoped data key', 'const box = { key: "from" }; const { Array: { [(box.key, "from")]: from } } = globalThis;', false],
  ['quiet bound key', 'const key = "from"; const { Array: { [key]: from } } = globalThis;', false],
  ['quiet literal key', 'const { Array: { from } } = globalThis;', false],
  ['flat pattern', 'const { [(effect(), "from")]: from } = Array;', false],
  ['unknown constructor', 'const { Foreign: { [(effect(), "from")]: from } } = globalThis;', false],
  ['nullable root', 'const { Array: { [(effect(), "from")]: from } } = globalThis?.window;', false],
  ['instance claim', 'const { Array: { [(effect(), "from")]: from } } = globalThis;', false, 'instance'],
  ['prototype placement', 'const { Array: { [(effect(), "from")]: from } } = globalThis;', false, 'static', 'prototype'],
]) runBoth(`static key mirror/${ name }`, source, (parser, program, label) => {
  const propPath = parser.pickPath(
    program,
    parser.name === 'babel' ? 'ObjectProperty' : 'Property',
    node => node.node.value?.name === 'from',
  );
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  check(label, seKeyStaticOwesTheMirror({
    propPath,
    meta: { placement },
    kind,
    adapter,
    resolvePure: meta => meta.kind === 'global' && meta.name === 'Array' ? { entry: 'array' } : null,
  }), expected);
});

for (const [source, reusable] of [
  ['const [{ at }, tail] = [[1], 2]; use(at, tail);', true],
  ['let [{ at }, tail] = [[1], 2]; use(at, tail);', true],
  ['const [{ at }, [tail]] = [[1], [2]]; use(at, tail);', true],
  ['export const [{ at }, tail] = [[1], 2];', false],
  ['var [{ at }, tail] = [[1], 2]; use(at, tail);', false],
  ['const [{ at }, tail] = [[1], observe(() => tail)]; use(at, tail);', false],
  ['observe(tail); const [{ at }, tail] = [[1], 2];', false],
]) runBoth('array capture/native sibling binding', source, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator');
  const resolver = parser.makeResolver();
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ collectBindingReferences: resolver.collectBindingReferences });
  const original = JSON.stringify(arrayPath.node);
  const plan = planArrayWrapperCapture({ pattern: arrayPath.node.id, init: arrayPath.node.init, force: true, adapter, ctx: { path: arrayPath, scope: arrayPath.scope } });
  checkTruthy(`${ label }/capture retains iteration`, plan);
  const sibling = plan?.elements.find(element => element.pattern.name === 'tail');
  check(`${ label }/closed lexical sibling`, !!sibling?.nativeBinding, reusable);
  let refs = 0;
  const rendered = renderArrayWrapperCapture(plan, { mintRef: () => `_ref${ ++refs }` });
  check(`${ label }/no forwarding declaration`, rendered.elements.find(element => element.pattern.name === 'tail')?.declarator === null, reusable);
  check(`${ label }/source unchanged`, JSON.stringify(arrayPath.node), original);
});

for (const [source, captured] of [
  ['const [{ a, y: { at } }] = [{ a: effect(), y: [1, 2] }, effect()];', true],
  ['const [{ y: { at } }] = [globalThis];', false],
]) runBoth('array plan/nested literal and native global boundary', source, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
  const arrayProp = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property', item => item.node.key.name === 'at');
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    arrayProp,
    adapter,
    resolvePure: meta => meta.kind === 'property' && meta.key === 'at'
      ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null,
  });
  check(`${ label }/admission`, !!plan?.array.capture, captured);
  if (captured) check(`${ label }/statement placement`, plan.array.splitDeclaration, true);
});

for (const [pattern, key] of [
  ['{ y: { at } = [] }', 'at'],
  ['{ y: { ["at"]: at } }', 'at'],
  ['{ a, y: { at } }', 'at'],
  ['{ flat: { at } = [] }', 'flat'],
]) for (const declaration of [
  `const [${ pattern }] = [receiver, effect()];`,
  `export const [${ pattern }] = [receiver, effect()];`,
  `const before = effect(), [${ pattern }] = [receiver, effect()], after = effect();`,
  `for (const [${ pattern }] = [receiver, effect()]; test;) {}`,
]) runBoth('array plan/declined nested read keeps the object route', declaration, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
  const arrayProp = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property', item => (item.node.key.name ?? item.node.key.value) === key);
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    arrayProp,
    adapter,
    resolvePure: meta => meta.kind === 'property' && meta.key === key
      ? { kind: 'instance', entry: `actual/instance/${ key }`, hintName: key } : null,
  });
  checkTruthy(`${ label }/captured`, !!plan?.array.capture);
  check(`${ label }/original pattern`, plan?.pattern, arrayPath.node.id);
  check(`${ label }/one RHS evaluation`, plan?.array.capture?.init, arrayPath.node.init);
  check(`${ label }/source unchanged`, JSON.stringify(arrayPath.node), original);
});

for (const [pattern, captured] of [['{ at }', true], ['{ other, at }', true], ['{ other }', false]]) for (const key of [
  'self',
  'Data',
  captured ? 'at' : 'other',
]) runBoth(
  'array plan/proxy trigger finds its instance leaf',
  `const [{ self: { Data: ${ pattern } = [] } }] = [globalThis, effect()];`,
  (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'VariableDeclarator');
    const arrayProp = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property', item => item.node.key.name === key);
    const original = JSON.stringify(arrayPath.node);
    const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
    const plan = buildNestedDestructurePlan({
      arrayPath,
      arrayProp,
      adapter,
      resolvePure: meta => meta.kind === 'property' && meta.key === 'at'
        ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null,
    });
    check(`${ label }/${ key }/captured`, !!plan?.array.capture, captured);
    if (captured) {
      check(`${ label }/${ key }/original pattern`, plan?.pattern, arrayPath.node.id);
      check(`${ label }/${ key }/one RHS evaluation`, plan?.array.capture?.init, arrayPath.node.init);
    }
    check(`${ label }/${ key }/source unchanged`, JSON.stringify(arrayPath.node), original);
  },
);

for (const [source, kind, captured] of [
  ['const [{ at, ...rest }] = [source];', 'instance', true],
  ['const [{ [(effect(), "at")]: at }] = [source];', 'instance', true],
  ['const [{ [(effect(), "from")]: from }] = [Array];', 'static', false],
  ['const [{ from, ...rest }] = [Array];', 'static', false],
  ['const [{ at }] = [source];', 'instance', false],
  ['const [{ y: { at } }, other] = [make(), effect()];', 'instance', true],
  ['const [{ y: { at } }] = [{ y: make() }];', 'instance', false],
  ['const [{ at }, ...rest] = [source];', 'instance', false],
  ['const [{ at, ...rest }] = [source, ...others];', 'instance', false],
  ['for (const [{ at }] = [make()]; test;) {}', 'instance', true],
  ['for (const [{ at, values }] = [source, effect()]; test;) {}', 'instance', true],
  ['for (const [, { y: { at } }] = [effect(), source]; test;) {}', 'instance', true],
  ['for (const [[{ w: { values }, y: { at } }]] = [[source], effect()]; test;) {}', 'instance', true],
  ['for (const [{ y: { at } }, { other }] = [source, effect()]; test;) {}', 'instance', true],
  ['for (const [{ y: { at } }] = [source, source = other]; test;) {}', 'instance', true],
  ['export const [{ at, ...rest }] = [source];', 'instance', true],
]) runBoth(`array plan/native capture phase ${ source }`, source, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
  const propPath = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property');
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({ arrayPath, adapter, captureFor: { prop: propPath.node, pattern: propPath.parentPath.node, kind } });
  check(`${ label } admission`, !!plan, captured);
  if (plan) {
    check(`${ label } original array pattern`, plan.array.capture.pattern, arrayPath.node.id);
    check(`${ label } original source`, plan.array.capture.init, arrayPath.node.init);
    checkDeep(`${ label } native children retain claims`, plan.extractions, []);
  }
  check(`${ label } source unchanged`, JSON.stringify(arrayPath.node), original);
});

for (const [pattern, init] of [
  ['[{ from, ...rest }]', '[Array]'],
  ['[{ "from": from, ...rest }, other]', '[Array, {}]'],
  ['[{ [Symbol.iterator]: iterator, of, ...rest }]', '[Array]'],
  ['[{ from = fallback(), ...rest }]', '[Array]'],
  ['[{ from, other }, tail]', '[Array, 1]'],
  // Static wrapper leaves stay native with or without rest.
  ['[{ from, other }]', '[Array]'],
  ['[{ at, ...rest }]', '[source]'],
]) runBoth(`array plan/static exclusions ${ pattern }`, `const ${ pattern } = ${ init };`, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator');
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => ['from', 'of', 'at'].includes(meta.key) ? {
      kind: meta.object === 'Array' ? 'static' : 'instance',
      entry: `actual/array/${ meta.key }`,
      hintName: meta.key,
    } : null,
  });
  check(`${ label } wrapper remains native`, plan, null);
  check(`${ label } source unchanged`, JSON.stringify(arrayPath.node), original);
});

for (const [pattern, init, admitted] of [
  ['[{ w: { values }, y: { at } }]', '[source]', true],
  ['[{ w: { values }, y: { at } }]', '[source, effect()]', true],
  ['[, { w: { values }, y: { at } }]', '[effect(), source]', true],
  ['[{ w: { values }, y: { at } }, tail]', '[source, 1]', 'captured-read'],
  ['[head, { w: { values }, y: { at } }]', '[1, source]', 'captured-read'],
  ['[{ w: { values }, y: { at } }]', '[(source)]', true],
  ['[{ w: { values }, y: { at } }]', '[holder.source]', 'captured-read'],
  ['[{ w: { values }, y: { at } }]', '[source, ...others]', 'capture'],
  ['[{ Array: { prototype: { at } } }]', '[globalThis, ...others]', 'captured-read'],
  ['[{ w: { values, includes }, y: { at } }]', '[source]', 'captured-read'],
  ['[{ w: { values }, y: { at }, other }]', '[source]', 'captured-read'],
]) runBoth('array plan/independent nested reads', `const ${ pattern } = ${ init };`, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator');
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => ['values', 'at', 'includes'].includes(meta.key)
      ? { kind: 'instance', entry: `actual/instance/${ meta.key }`, hintName: meta.key } : null,
  });
  check(`${ label } admission`, !!plan, !!admitted);
  if (admitted === 'captured-read' && plan) {
    check(`${ label } capture owns the source`, plan.array.capture.init, arrayPath.node.init);
    check(`${ label } reads stay in the captured element`, plan.array.elements.some(element => element.kind === 'rebuilt'), true);
    check(`${ label } no native re-detection`, !!plan.array.normalize, false);
  } else if (admitted === 'capture' && plan) {
    check(`${ label } spread keeps the native iterator`, plan.array.capture.init, arrayPath.node.init);
    check(`${ label } captured pattern is revisited`, plan.array.normalize, true);
  } else if (admitted && plan) {
    checkDeep(`${ label } source order`, plan.extractions.map(extraction => extraction.localName), ['values', 'at']);
    checkDeep(`${ label } separate hop receivers`, plan.extractions.map(extraction => extraction.receiver.property.name), ['w', 'y']);
    check(`${ label } compact host`, plan.array.dropsResidual, true);
    check(`${ label } no receiver capture`, !!plan.array.capture, false);
  }
  check(`${ label } source unchanged`, JSON.stringify(arrayPath.node), original);
});

// A constant lexical receiver uses the same compact route as an unwritten free identifier.
// Its own declaration supplies the stable binding proof independently of ambient lookup.
for (const init of ['[source]', '[source, effect()]', '[effect(), source]']) runBoth(
  'array plan/closed receiver keeps compact nested reads',
  `const source = { w: [], y: [] }; const ${ init.startsWith('[effect()') ? '[, { w: { values }, y: { at } }]' : '[{ w: { values }, y: { at } }]' } = ${ init };`,
  (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'VariableDeclarator', path => path.node.id.type === 'ArrayPattern');
    const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
    const plan = buildNestedDestructurePlan({
      arrayPath,
      adapter,
      resolvePure: meta => ['values', 'at'].includes(meta.key)
        ? { kind: 'instance', entry: `actual/instance/${ meta.key }`, hintName: meta.key } : null,
    });
    checkDeep(`${ label } ordered claims`, plan?.extractions.map(extraction => extraction.localName), ['values', 'at']);
    check(`${ label } compact source host`, plan?.array.dropsResidual, true);
    check(`${ label } no receiver capture`, !!plan?.array.capture, false);
  },
);

runBoth(
  'array plan/nested same-frame receiver write',
  'let source = first; const [{ w: { values }, y: { at } }] = [source, source = second];',
  (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
    const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
    const plan = buildNestedDestructurePlan({ arrayPath, adapter, resolvePure: meta => ({ kind: 'instance', entry: `actual/instance/${ meta.key }`, hintName: meta.key }) });
    check(`${ label } original receiver needs capture`, plan?.array.capture?.init, arrayPath.node.init);
    checkDeep(`${ label } captured element owns both reads`, plan?.extractions.map(extraction => extraction.localName), ['values', 'at']);
  },
);

for (const [init, capture] of [['[source, effect()]', true], ['[source]', false]]) runBoth(
  'array plan/nested reads beside sibling declarators',
  `const before = first(), [{ w: { values }, y: { at } }] = ${ init }, after = last();`,
  (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
    const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
    const plan = buildNestedDestructurePlan({
      arrayPath,
      adapter,
      resolvePure: meta => ['values', 'at'].includes(meta.key)
        ? { kind: 'instance', entry: `actual/instance/${ meta.key }`, hintName: meta.key } : null,
    });
    checkTruthy(`${ label } owns the original host`, plan);
    if (!plan) return;
    check(`${ label } keeps sibling declarators in order`, plan.array.inDeclaration, true);
    check(`${ label } captures effectful neighbouring element`, !!plan.array.capture, capture);
    checkDeep(`${ label } independent claims`, plan.extractions.map(extraction => extraction.localName), ['values', 'at']);
  },
);

runBoth(
  'array plan/captured surface after a discarded effect',
  'const [, { Array: { prototype: { at } } }] = [effect(), (effect(), globalThis)];',
  (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'VariableDeclarator');
    const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
    const plan = buildNestedDestructurePlan({
      arrayPath,
      adapter,
      resolvePure: meta => meta.key === 'at' ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null,
    });
    check(`${ label } captures the whole source`, plan?.array.capture?.init, arrayPath.node.init);
    checkDeep(`${ label } reads from the second element`, plan?.array.elements.filter(item => item.kind === 'rebuilt')
      .map(item => item.index), [1]);
    checkDeep(`${ label } claims the instance read`, plan?.extractions.map(read => read.localName), ['at']);
  },
);

for (const [source, positions, reads] of [
  ['const [[{ y: { at } }]] = [[receiver]];', [[0, 0]], ['at']],
  ['const [[{ w: { values }, y: { at } }, tail]] = [[receiver, effect()]];', [[0, 0], [0, 1]], ['values', 'at']],
  ['const [[{ y: { toSpliced } }]] = [...[[...[receiver]]]];', [[0, 0]], ['toSpliced']],
]) runBoth('array plan/nested literal capture', source, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => reads.includes(meta.key)
      ? { kind: 'instance', entry: `actual/instance/${ meta.key }`, hintName: meta.key } : null,
  });
  check(`${ label } captures the original nested source`, plan?.array.capture?.init, arrayPath.node.init);
  checkDeep(`${ label } captured positions`, plan?.array.capture?.elements.map(item => item.path), positions);
  checkDeep(`${ label } ordered reads`, plan?.extractions.map(read => read.localName), reads);
});

for (const source of [
  'const rows = [Object, source]; let keys, at; ([{ keys }, { at }] = rows);',
  'const source = { get native() { return 1; } }; const rows = [Object, source]; let keys, native; ([{ keys }, { native }] = rows);',
  'const make = () => [Object, 1]; let keys, tail; ([{ keys }, tail] = make());',
]) runBoth('array plan/positional static retains its native selection', source, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'AssignmentExpression', item => item.node.left.type === 'ArrayPattern');
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => meta.key === 'keys' ? { kind: 'static', entry: 'actual/object/keys', hintName: 'keys' }
      : meta.key === 'at' ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null,
  });
  checkDeep(`${ label } only independent instance extracts`, plan?.extractions.map(read => read.localName) ?? [], source.includes('{ at }') ? ['at'] : []);
});

runBoth(
  'array plan/conditional static neighbour stays native',
  'const [{ at }, { from }] = [source, pick ? Array : other];',
  (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'VariableDeclarator');
    const original = JSON.stringify(arrayPath.node);
    const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
    const plan = buildNestedDestructurePlan({
      arrayPath,
      adapter,
      resolvePure: meta => meta.key === 'from' ? { kind: 'static', entry: 'actual/array/from', hintName: 'from' }
        : meta.key === 'at' ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null,
    });
    checkTruthy(`${ label } capture owns both positions`, plan?.array.capture);
    check(`${ label } static sibling stays native`, plan?.array.elements[1].kind, 'verbatim');
    checkDeep(`${ label } instance decision retained`, plan?.extractions.map(item => item.localName), ['at']);
    check(`${ label } planning does not apply the mirror`, JSON.stringify(arrayPath.node), original);
  },
);

for (const source of [
  'const [{ from, at }] = [pick ? Array : user];',
  'let from, at; ([{ from, at }] = [pick ? Array : user]);',
]) runBoth('array plan/selected static and instance share the original receiver decision', source, (parser, program, label) => {
  const arrayPath = parser.pickPath(
    program,
    source.startsWith('const') ? 'VariableDeclarator' : 'AssignmentExpression',
    item => (item.node.id ?? item.node.left)?.type === 'ArrayPattern',
  );
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => meta.key === 'from' ? { kind: 'static', entry: 'actual/array/from', hintName: 'from' }
      : meta.key === 'at' ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null,
  });
  checkTruthy(`${ label } capture owns original array`, plan?.array.capture);
  const assignment = arrayPath.node.type === 'AssignmentExpression';
  check(`${ label } static slot`, plan?.array.elements[0].children[0].kind, assignment ? 'consumed' : 'verbatim');
  checkDeep(`${ label } claimed properties`, plan?.extractions.map(item => item.localName), assignment ? ['from', 'at'] : ['at']);
  if (assignment) checkTruthy(`${ label } static checks the captured receiver`, plan.extractions[0].narrow);
});

runBoth(
  'array plan/sole static wrapper needs no capture',
  'const [{ from }] = [pick ? Array : user];',
  (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'VariableDeclarator');
    const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
    const plan = buildNestedDestructurePlan({
      arrayPath,
      adapter,
      resolvePure: meta => meta.key === 'from'
        ? { kind: 'static', entry: 'actual/array/from', hintName: 'from' } : null,
    });
    check(`${ label } native fallback preserves the sole read`, plan, null);
  },
);

for (const receiver of ['pick ? globalThis : user', 'user || globalThis', 'pick && globalThis']) {
  runBoth(
    'array plan/selected nested static stays with its source branch',
    `const [, { Array: { from } }] = [0, ${ receiver }];`,
    (parser, program, label) => {
      const arrayPath = parser.pickPath(program, 'VariableDeclarator');
      const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
      const plan = buildNestedDestructurePlan({
        arrayPath,
        adapter,
        resolvePure: meta => meta.key === 'from'
          ? { kind: 'static', entry: 'actual/array/from', hintName: 'from' } : null,
      });
      check(`${ label } no unconditional extraction from one branch`, plan, null);
    },
  );
}

for (const [source, captured] of [
  ['const [{ [(effect(), "at")]: at }] = [Array.prototype, ...tail];', true],
  ['const [{ [key]: at }] = [Array.prototype, ...tail];', false],
  ['const [{ [(effect(), "at")]: at }] = [...tail, Array.prototype];', false],
]) runBoth('array plan/effectful folded key', source, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => meta.key === 'at'
      ? { kind: 'instance', entry: 'actual/array/instance/at', hintName: 'at' } : null,
  });
  check(`${ label } captures before key`, !!plan?.array.capturedKey, captured);
  if (captured) {
    check(`${ label } preserves native key and read`, plan.array.elements[0].children.at(0).sentinel, true);
    checkDeep(`${ label } pure binding`, plan.extractions.map(read => read.localName), ['at']);
  }
});

// Guarded constructors and computed static siblings keep their original per-property owner.
for (const [name, source, expected] of [
  ['constructor guard', 'function read(flag, user) { const [[{ entries }], tail] = [[flag ? Object : user], 0]; return entries; }', false],
  ['nested guard', 'function read(flag, user) { const [{ w: { entries } }] = [{ w: flag ? Object : user }]; return entries; }', false],
  ['static sibling', 'let of, from, length, tail; [{ of, [(effect(), "from")]: from, length }, tail] = [Array, 31];', false],
  ['ordinary static', 'const [{ of }] = [Array];', false],
]) runBoth(`array plan/per-property owner/${ name }`, source, (parser, program, label) => {
  const arrayPath = parser.pickPath(
    program,
    source.startsWith('let') ? 'AssignmentExpression' : 'VariableDeclarator',
    item => item.node.id?.type === 'ArrayPattern' || item.node.left?.type === 'ArrayPattern',
  );
  const prop = parser.pickPath(
    program,
    parser.name === 'babel' ? 'ObjectProperty' : 'Property',
    item => ['of', 'entries'].includes(item.node.key.name),
  );
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const plan = buildNestedDestructurePlan({
    arrayPath,
    arrayProp: prop,
    adapter,
    resolvePure: meta => meta.key === 'entries' ? { kind: 'instance', entry: 'actual/instance/entries', hintName: 'entries' }
      : ['of', 'from'].includes(meta.key) ? { kind: 'static', entry: `actual/array/${ meta.key }`, hintName: meta.key } : null,
  });
  check(`${ label } full array admission`, !!plan, expected);
});

runBoth(
  'array plan/native static cannot cross a missing constructor',
  'const wrapper = [globalThis]; const [{ Promise: { resolve } }] = wrapper;',
  (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
    const original = JSON.stringify(arrayPath.node);
    const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
    const plan = buildNestedDestructurePlan({
      arrayPath,
      adapter,
      resolvePure: meta => meta.kind === 'global' && meta.name === 'Promise'
        ? { kind: 'global', entry: 'actual/promise', hintName: 'Promise' }
        : meta.key === 'resolve' ? { kind: 'static', entry: 'actual/promise/resolve', hintName: 'resolve' } : null,
    });
    check(`${ label } original remains available to mirror`, JSON.stringify(arrayPath.node), original);
    check(`${ label } static wrapper stays native`, plan, null);
  },
);

for (const source of [
  'const { w: [{ at }] } = { w: [[1]] };',
  'const { w: [{ at: method }] } = { w: [[1, 2]] };',
  'export const { w: [{ at }] } = { w: [[1, 2]] };',
  'const before = effect(), { w: [{ at }] } = { w: [[1, 2]] }, after = effect();',
  'for (const { w: [{ at }] } = { w: [[1, 2]] }; test();) {}',
  'const key = "w"; const { [key]: [{ at }] } = { w: [[1]] };',
  'const { [(effect(), "w")]: [{ at }] } = { w: [[1]] };',
  'let at; ({ w: [{ at }] } = { w: [[1]] });',
  'let at; ({ [(effect(), "w")]: [{ at }] } = { w: [[1]] });',
  'let at; if (test) ({ w: [{ at }] } = { w: [[1]] });',
]) runBoth('array plan/object key selects native array', source, (parser, program, label) => {
  const assignment = source.startsWith('let ');
  const arrayPath = parser.pickPath(
    program,
    assignment ? 'AssignmentExpression' : 'VariableDeclarator',
    item => (assignment ? item.node.left : item.node.id).type === 'ObjectPattern',
  );
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => meta.key === 'at'
      ? { kind: 'instance', entry: 'actual/array/instance/at', hintName: 'at' } : null,
  });
  const sourcePattern = assignment ? arrayPath.node.left : arrayPath.node.id;
  check(`${ label } keeps the object key in the native capture`, plan?.array.capture?.pattern, sourcePattern);
  check(`${ label } evaluates the complete source once`, plan?.array.capture?.init, assignment ? arrayPath.node.right : arrayPath.node.init);
  check(`${ label } does not separately store the selected array`, !!plan?.array.objectCapture, false);
  checkTruthy(`${ label } descends through the original object key`, plan?.array.capture?.keyed.has(sourcePattern));
  let minted = 0;
  const rendered = renderArrayWrapperCapture(plan.array.capture, { mintRef: () => `held${ ++minted }` });
  check(`${ label } keeps the native array pattern`, rendered.capture.id.properties[0].value.type, 'ArrayPattern');
  check(`${ label } stores only the method receiver`, minted, 1);
  check(`${ label } retains the original computed key`, rendered.capture.id.properties[0].key, sourcePattern.properties[0].key);
  checkDeep(`${ label } claims one method read`, plan?.extractions.map(read => read.localName), [source.includes('method') ? 'method' : 'at']);
});

for (const source of [
  'const { [key]: [{ at }] } = { w: [[1]] };',
  'const { absent: [{ at }] } = { w: [[1]] };',
  'const { w: [{ at }], other } = { w: [[1]], other: 2 };',
  'const { w: [{ at } = {}] } = { w: [[1]] };',
  'const { w: [{ at }, ...rest] } = { w: [[1]] };',
  // a claim beside the hop belongs to its own route, whichever claim asks first
  'const { keys, w: [{ at }] } = source;',
]) runBoth('array plan/object key capture boundary', source, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ObjectPattern');
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({ arrayPath, adapter, resolvePure: () => ({ kind: 'instance', entry: 'actual/array/instance/at', hintName: 'at' }) });
  check(`${ label } no speculative capture`, plan, null);
  check(`${ label } original host untouched`, JSON.stringify(arrayPath.node), original);
});

// A key the literal cannot pair (an opaque source, a spread that may override it) keeps the keyed
// level native and renames only the element, as the flat twin's positional plan does.
for (const source of [
  'const { w: [{ at }] } = source;',
  'const { w: [{ at }] } = { w: [[1]], ...other };',
]) runBoth('array plan/object key positional rename', source, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ObjectPattern');
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({ arrayPath, adapter, resolvePure: () => ({ kind: 'instance', entry: 'actual/array/instance/at', hintName: 'at' }) });
  check(`${ label } positional plan`, plan?.array.positional, true);
  check(`${ label } keeps the keyed level`, plan?.array.capture.keyed.has(arrayPath.node.id), true);
  checkDeep(`${ label } renames the element only`, plan?.array.capture.elements.map(item => item.pattern), [arrayPath.node.id.properties[0].value.elements[0]]);
  checkDeep(`${ label } claims one method read`, plan?.extractions.map(read => read.localName), ['at']);
  check(`${ label } original host untouched`, JSON.stringify(arrayPath.node), original);
});

for (const source of [
  'let at; const result = ({ w: [{ at }] } = { w: [[1]] });',
  '({ w: [{ at: target.method }] } = { w: [[1]] });',
  'let at; ({ [key]: [{ at }] } = { w: [[1]] });',
]) runBoth('array plan/object key assignment capture boundary', source, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'AssignmentExpression', item => item.node.left.type === 'ObjectPattern');
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({ arrayPath, adapter, resolvePure: () => ({ kind: 'instance', entry: 'actual/array/instance/at', hintName: 'at' }) });
  check(`${ label } no new result or target lowering`, plan, null);
  check(`${ label } original assignment untouched`, JSON.stringify(arrayPath.node), original);
});

for (const source of [
  'const [{ from }] = [Array];',
  'const wrapper = [globalThis]; const [{ Object: { fromEntries } }] = wrapper;',
  'const wrapped = [{ k: [Object] }]; const [{ k: [{ is }] }] = wrapped;',
  'const { w: [{ at }] } = { w: [[1]] };',
  'const [{ at }, other] = [source, 1];',
]) runBoth('array plan/replaced prototype iterator stays native', source, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type.endsWith('Pattern'));
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  let checked = false;
  adapter.isMutatedStatic = (object, key) => {
    checked ||= object === 'Array.prototype' && key === 'Symbol.iterator';
    return object === 'Array.prototype' && key === 'Symbol.iterator';
  };
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => ({ kind: meta.placement === 'static' ? 'static' : 'instance', entry: 'actual/array/from', hintName: meta.key }),
  });
  check(`${ label } no substituted claim`, plan?.extractions.length ?? 0, 0);
  check(`${ label } uses mutation census`, checked, true);
  check(`${ label } original host untouched`, JSON.stringify(arrayPath.node), original);
});

for (const source of [
  'const [{ [Symbol.iterator]: it, Array: { from }, ...rest }] = [globalThis];',
  'const { [key]: value, Array: { from }, ...rest } = globalThis;',
  'let it, from, rest; ([{ [Symbol.iterator]: it, Array: { from }, ...rest }] = [globalThis]);',
]) for (const method of ['usage-pure', 'usage-global']) {
  runBoth(`destructure/native computed rest boundary ${ method }`, source, (parser, program, label) => {
    const propPath = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property', item => item.node.key.name === 'from');
    const adapter = parser.name === 'babel' ? createBabelAdapter({ method }) : createEstreeAdapter({ method });
    const { meta } = destructurePropLeafMeta({ prop: propPath.node, objectPattern: propPath.parentPath, scope: propPath.scope, path: propPath, adapter });
    check(`${ label } global still detects the static`, meta?.object ?? null, method === 'usage-global' ? 'Array' : null);
    const arrayPath = parser.pickPath(
      program,
      source.startsWith('const') ? 'VariableDeclarator' : 'AssignmentExpression',
      item => (item.node.id ?? item.node.left)?.type.endsWith('Pattern'),
    );
    if (method === 'usage-pure') check(`${ label } no competing capture`, buildNestedDestructurePlan({
      arrayPath,
      adapter,
      resolvePure: () => ({ kind: 'static', entry: 'actual/array/from', hintName: 'from' }),
    }), null);
  });
}

runBoth(
  'array plan/iterator mutation does not claim flat object reads',
  'const { from } = Array;',
  (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'VariableDeclarator');
    const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
    adapter.isMutatedStatic = (object, key) => object === 'Array.prototype' && key === 'Symbol.iterator';
    const [propPath] = arrayPath.get('id').get('properties');
    const { meta } = destructurePropLeafMeta({ prop: propPath.node, objectPattern: propPath.parentPath, scope: propPath.scope, path: propPath, adapter });
    check(`${ label } ordinary static still resolves`, meta?.object, 'Array');
  },
);

runBoth(
  'array plan/written nested static slot stays native',
  'const wrapped = [{ k: [Object] }]; wrapped[0].k[0] = {}; const [{ k: [{ is }] }] = wrapped;',
  (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
    const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
    const slotPaths = [];
    adapter.method = 'usage-pure';
    adapter.isWrittenContainerSlot = (_, keys) => {
      slotPaths.push(keys);
      return keys.join('.') === '0.k.0';
    };
    const plan = buildNestedDestructurePlan({
      arrayPath,
      adapter,
      resolvePure: meta => meta.key === 'is'
        ? { kind: 'static', entry: 'actual/object/is', hintName: 'is' } : null,
    });
    check(`${ label } exact slot write queried`, slotPaths.some(keys => keys.join('.') === '0.k.0'), true);
    check(`${ label } native written value`, !!plan?.array.dropsResidual, false);
    check(`${ label } no pure read of the written slot`, plan?.extractions.length ?? 0, 0);
  },
);

for (const [source, assignment] of [
  ['const [{ [(effect(), "w")]: { at } }] = [{ w: [1] }];', false],
  ['export const [{ [(effect(), "w")]: { at } }] = [{ w: [1] }];', false],
  ['let at; ([{ [(effect(), "w")]: { at } }] = [{ w: [1] }]);', true],
]) runBoth('array plan/nested computed key retains its capture', source, (parser, program, label) => {
  const arrayPath = parser.pickPath(
    program,
    assignment ? 'AssignmentExpression' : 'VariableDeclarator',
    item => (assignment ? item.node.left : item.node.id)?.type === 'ArrayPattern',
  );
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => meta.key === 'at'
      ? { kind: 'instance', entry: 'actual/array/instance/at', hintName: 'at' } : null,
  });
  checkTruthy(`${ label } native key capture`, plan?.array.elements[0].children.at(0).keyedCapture);
  checkDeep(`${ label } one independent read`, plan?.extractions.map(read => read.localName), ['at']);
  check(`${ label } no re-detection`, !!plan?.array.normalize, false);
  check(`${ label } original source unchanged`, JSON.stringify(arrayPath.node), original);
  if (source.startsWith('export')) {
    check(`${ label } no exported native fragments`, plan?.array.exportFrom, null);
    checkDeep(`${ label } only source names exported`, plan?.array.exportedSiblings, ['at']);
  }
});

for (const pattern of ['[{ w: { is }, y: { at } }]', '[{ y: { at }, w: { is } }]']) {
  runBoth(
    'array plan/mixed static and instance reads retain their decisions',
    `const known = { w: Object, y: [4, 8] }; const ${ pattern } = [known, effect()];`,
    (parser, program, label) => {
      const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
      const original = JSON.stringify(arrayPath.node);
      const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
      const plan = buildNestedDestructurePlan({
        arrayPath,
        adapter,
        resolvePure: meta => meta.object === 'Object' && meta.key === 'is'
          ? { kind: 'static', entry: 'actual/object/is', hintName: 'is' }
          : meta.key === 'at' ? { kind: 'instance', entry: 'actual/array/instance/at', hintName: 'at' } : null,
      });
      check(`${ label } native positions`, plan?.array.capture?.init, arrayPath.node.init);
      check(`${ label } no re-detection`, !!plan?.array.normalize, false);
      checkDeep(`${ label } source property order`, plan?.extractions.map(read => read.localName), ['at']);
      check(`${ label } static subtree stays native`, plan?.array.elements[0].children.find(child => child.prop.key.name === 'w')?.kind, 'verbatim');
      check(`${ label } original host unchanged`, JSON.stringify(arrayPath.node), original);
    },
  );
}

for (const source of [
  'const [{ w: { values, other }, y: { at } }] = [source, effect()];',
  'const [{ [(effect(), "w")]: { values, other }, y: { at } }] = [source];',
  'const [{ w: { values, other }, y: { at } }] = [{ w: [1], y: [2] }];',
]) runBoth('array plan/shared nested hop retains every property decision', source, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => ['values', 'at'].includes(meta.key)
      ? { kind: 'instance', entry: `actual/instance/${ meta.key }`, hintName: meta.key } : null,
  });
  checkTruthy(`${ label } keeps native iteration`, plan?.array.capture);
  checkDeep(`${ label } both reads planned`, plan?.extractions.map(read => read.localName), ['values', 'at']);
  const shared = plan?.array.elements[0].children.at(0);
  checkTruthy(`${ label } one native hop`, shared?.keyedCapture);
  checkDeep(`${ label } keeps the unclaimed sibling`, shared?.children.map(child => child.kind), ['consumed', 'verbatim']);
});

for (const [source, assignment] of [
  ['let source = first; const [[{ w: { values }, y: { at } }]] = [[source], source = second];', false],
  ['let source = first; const [{ w: { values = fallback() }, y: { at } }] = [source, source = second];', false],
  ['let source = first, values, at; ([{ w: { values }, y: { at } }] = [source, source = second]);', true],
  ['let source = first, values, at; if (test) ([{ w: { values }, y: { at } }] = [source, source = second]);', true],
  ['let source = first; const [{ w: { values, at } }] = [source, source = second];', false],
]) runBoth('array plan/reassigned nested source forms', source, (parser, program, label) => {
  const arrayPath = parser.pickPath(
    program,
    assignment ? 'AssignmentExpression' : 'VariableDeclarator',
    item => (assignment ? item.node.left : item.node.id)?.type === 'ArrayPattern',
  );
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => ['values', 'at'].includes(meta.key)
      ? { kind: 'instance', entry: `actual/instance/${ meta.key }`, hintName: meta.key } : null,
  });
  checkTruthy(`${ label } source snapshot`, plan?.array.capture);
  if (plan) check(`${ label } original iteration`, plan.array.capture.init, assignment ? arrayPath.node.right : arrayPath.node.init);
  if (assignment) checkDeep(`${ label } assignment reads`, plan?.extractions.map(extraction => extraction.localName), ['values', 'at']);
  check(`${ label } source unchanged`, JSON.stringify(arrayPath.node), original);
});

for (const [source, admitted, names] of [
  ['let at; ([{ at }] = [receiver]);', true, ['at']],
  ['let at, tail; ([{ at }, tail] = [receiver, effect()]);', true, ['at']],
  ['let at; if (test) ([{ at }] = [receiver]);', true, ['at']],
  ['let at; const result = ([{ at }] = [receiver]);', false, []],
  ['const target = {}; ([{ at: target.value }] = [receiver]);', false, []],
  ['let at, rest; ([{ at }, ...rest] = [receiver, effect()]);', false, []],
  ['let flatMap; ([{ Array: { prototype: { flatMap } } }] = [globalThis]);', true, ['flatMap']],
]) runBoth('array plan/paired statement assignment', source, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'AssignmentExpression', item => item.node.left.type === 'ArrayPattern');
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => ['at', 'flatMap'].includes(meta.key)
      ? { kind: 'instance', entry: `actual/instance/${ meta.key }`, hintName: meta.key } : null,
  });
  check(`${ label } admission`, !!plan, admitted);
  if (admitted && plan) {
    check(`${ label } native capture`, plan.array.capture.init, arrayPath.node.right);
    check(`${ label } assignment form`, plan.array.assignment, true);
    checkDeep(`${ label } reads`, plan.extractions.map(extraction => extraction.localName), names);
  }
  check(`${ label } source unchanged`, JSON.stringify(arrayPath.node), original);
});

for (const [pattern, names, positions] of [
  ['[{ at }]', ['at'], [[0]]],
  ['[{ at: first }, { includes: second }]', ['first', 'second'], [[0], [1]]],
  ['[[{ at: first }], , [{ includes: second }], ...tail]', ['first', 'second'], [[0, 0], [2, 0], [3]]],
  ['[{ y: { at } }, tail]', ['at'], [[0], [1]]],
  ['[before, { at }, tail]', ['at'], [[1], [2]]],
  ['[before, { native }, { at }, tail]', ['at'], [[2], [3]]],
  ['[{ other, at }]', ['at'], [[0]]],
  ['[{ at, other, includes }]', ['at', 'includes'], [[0]]],
  ['[{ y: { other, at } }]', ['at'], [[0]]],
  ['[{ before, y: { other, at }, after }]', ['at'], [[0]]],
  ['[{ before, y: { z: { at }, innerAfter }, after }]', ['at'], [[0]]],
  ['[{ at: first, at: second }]', ['first', 'second'], [[0]]],
  ['[{ other = fallback(), at }]', ['at'], [[0]]],
  ['[{ [key]: other, at }]', ['at'], [[0]]],
  ['[{ nested: { value }, at }]', ['at'], [[0]]],
  ['[{ includes = fallback(), at }]', ['includes', 'at'], [[0]]],
  ['[{ native }, { at }]', ['at'], [[1]]],
  ['[{ at }, { native }]', ['at'], [[0], [1]]],
  ['[{ at }, tail = effect()]', [], []],
  ['[{ at = fallback() }]', [], []],
]) runBoth('array plan/positional host', `const ${ pattern } = source;`, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator');
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => ['at', 'includes'].includes(meta.key)
      ? { kind: 'instance', entry: `actual/instance/${ meta.key }`, hintName: meta.key } : null,
  });
  checkDeep(`${ label } ordered reads`, plan?.extractions.map(item => item.localName) ?? [], names);
  checkDeep(`${ label } captured positions`, plan?.array.capture.elements.map(item => item.path) ?? [], positions);
  check(`${ label } source unchanged`, JSON.stringify(arrayPath.node), original);
});

runBoth('array plan/positional static sibling ownership', 'const [{ values }, { at }] = rows;', (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator');
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => ({ kind: meta.key === 'values' ? 'static' : 'instance', entry: `actual/instance/${ meta.key }`, hintName: meta.key }),
  });
  checkDeep(`${ label } instance still extracts`, plan?.extractions.map(item => item.localName), ['at']);
  checkDeep(`${ label } captures the instance slot`, plan?.array.capture.elements.map(item => item.path), [[1]]);
  check(`${ label } static slot remains in the pattern`, plan?.array.capture.pattern.elements[0].properties[0].key.name, 'values');
  check(`${ label } source unchanged`, JSON.stringify(arrayPath.node), original);
});

for (const [assignment, names] of [
  ['[{ at }, { includes }] = source;', ['at', 'includes']],
  ['[{ at }] = [...source];', []],
  ['[[{ at }], , [{ includes }], ...tail] = source;', ['at', 'includes']],
  ['([{ at }] = source);', ['at']],
  ['[{ at = fallback() }] = source;', []],
  ['[{ y: { at } }] = source;', []],
  ['[{ at }, { other }] = source;', ['at']],
  ['saved = ([{ at }] = source);', []],
]) runBoth('array plan/positional assignment', `let at, includes, tail, other, saved; ${ assignment }`, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'AssignmentExpression', item => item.node.left.type === 'ArrayPattern');
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => ['at', 'includes'].includes(meta.key)
      ? { kind: 'instance', entry: `actual/instance/${ meta.key }`, hintName: meta.key } : null,
  });
  checkDeep(`${ label } ordered writes`, plan?.extractions.map(item => item.localName) ?? [], names);
  if (names.length) {
    check(`${ label } assignment capture`, plan.array.assignment, true);
    check(`${ label } statement placement`, plan.array.statement.type, 'ExpressionStatement');
  }
  check(`${ label } source unchanged`, JSON.stringify(arrayPath.node), original);
});

for (const [init, captured] of [['[...[, [1]]]', true], ['[, [1]]', false]]) runBoth(
  'array plan/unpaired hole',
  `const [{ at }] = ${ init };`,
  (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'VariableDeclarator');
    const original = JSON.stringify(arrayPath.node);
    const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
    const plan = buildNestedDestructurePlan({
      arrayPath,
      adapter,
      resolvePure: meta => meta.key === 'at' ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null,
    });
    check(`${ label } existing positional admission`, !!plan, captured);
    if (captured) checkDeep(`${ label } capture position`, plan.array.capture.elements.map(item => item.path), [[0]]);
    check(`${ label } source unchanged`, JSON.stringify(arrayPath.node), original);
  },
);

for (const header of [false, true]) runBoth('array plan/positional surface header', header
  ? 'for (const [{ Array: { prototype: { at } } }] = [globalThis, ...tail]; test(););'
  : 'const [{ Array: { prototype: { at } } }] = [globalThis, ...tail];', (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator');
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => meta.key === 'at' ? { kind: 'instance', entry: 'actual/array/instance/at', hintName: 'at' } : null,
  });
  check(`${ label } admits the host`, !!plan, true);
  if (header) checkDeep(`${ label } retained navigation`, plan.array.elements[0].nestedKeys, ['Array', 'prototype']);
  else {
    check(`${ label } fixed prefix capture`, plan.array.capture.init, arrayPath.node.init);
    checkDeep(`${ label } captured instance read`, plan.extractions.map(read => read.localName), ['at']);
  }
});

for (const init of ['source', '[original]']) runBoth(
  'array plan/live host',
  `const [{ at }] = ${ init }, first = [left], second = [right];`,
  (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
    const first = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'first').node.init;
    const second = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'second').node.init;
    const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
    const options = { arrayPath, adapter, resolvePure: meta => meta.key === 'at' ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null };
    const originalPlan = buildNestedDestructurePlan(options);
    check(`${ label } original source admission`, !!originalPlan, true);
    arrayPath.node.init = first;
    const firstPlan = buildNestedDestructurePlan(options);
    checkTruthy(`${ label } replaced source admits`, firstPlan);
    check(`${ label } first receiver`, firstPlan?.extractions[0].receiver, first.elements[0]);
    arrayPath.node.init = second;
    const secondPlan = buildNestedDestructurePlan(options);
    check(`${ label } replacement receiver`, secondPlan?.extractions[0].receiver, second.elements[0]);
    arrayPath.node.id.elements[0].properties.length = 0;
    check(`${ label } consumed pattern declines`, buildNestedDestructurePlan(options), null);
  },
);

// The array branch plans the pristine host once. A discarded neighbour still runs,
// a source-written empty pattern still coerces, and repeated keys remain two claims.
for (const [pattern, init, count, drops, after, effects, capture = false] of [
  ['[{ at, keys }]', '[arr]', 2, true, false, 0],
  ['[{ at }, { keys }]', '[arr, other]', 2, true, false, 2],
  ['[{ at, keys }, other]', '[arr, effect()]', 2, undefined, undefined, 0, true],
  ['[{ at, keys }]', '[arr, effect()]', 2, undefined, undefined, 0, true],
  ['[{ at, keys }, {}]', '[arr, other]', 2, false, false, 0],
  ['[{ at: first, at: second }]', '[arr]', 2, true, false, 0],
  ['[{ other, at }]', '[arr]', 1, undefined, undefined, 0, true],
  ['[{ at = fallback(), other, keys }]', '[arr]', 2, undefined, undefined, 0, true],
]) runBoth('array plan/complete source host', `const ${ pattern } = ${ init };`, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator');
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => ['at', 'keys'].includes(meta.key)
      ? { kind: 'instance', entry: `actual/instance/${ meta.key }`, hintName: meta.key } : null,
  });
  checkTruthy(`${ label } reaches array plan`, plan);
  if (!plan) return;
  check(`${ label } independent reads`, plan.extractions.length, count);
  check(`${ label } captured source positions`, !!plan.array.capture, capture);
  if (capture) checkDeep(
    `${ label } existing capture descriptor`,
    { ...plan.array.capture, elements: plan.array.capture.elements.map(({ receiver, ...element }) => element) },
    planArrayWrapperCapture({ pattern: arrayPath.node.id, init: arrayPath.node.init, force: true }),
  );
  check(`${ label } drops residual`, plan.array.dropsResidual, drops);
  check(`${ label } after residual`, plan.array.after, after);
  check(`${ label } discarded effects`, plan.array.discarded?.length ?? 0, effects);
  check(`${ label } source unchanged`, JSON.stringify(arrayPath.node), original);
  check(`${ label } distinct property occurrences`, new Set(plan.extractions.map(item => item.prop)).size, count);
});

for (const [name, source, reusable] of [
  ['quiet free name', 'const [{ at, keys }, tail] = [arr, effect()];', true],
  ['quiet lexical name', 'const arr = []; const [{ at, keys }, tail] = [arr, effect()];', true],
  ['completed frame write', 'let arr = []; arr = other; const [{ at, keys }, tail] = [arr, effect()];', true],
  ['RHS write', 'let arr = []; const [{ at, keys }, tail] = [arr, arr = other];', false],
  ['getter writer', 'let arr = []; const box = { get at() { arr = other; } }; const [{ at, keys }, tail] = [arr, effect()];', false],
  ['live binding', 'import arr from "other"; const [{ at, keys }, tail] = [arr, effect()];', false],
  ['property read', 'const [{ at, keys }, tail] = [box.rows, effect()];', false],
  ['nested property read', 'const [{ y: { at, keys } }, tail] = [box, effect()];', true],
]) runBoth(`array capture/stable receiver ${ name }`, source, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const plan = buildNestedDestructurePlan({
    arrayPath: path,
    adapter,
    resolvePure: meta => ['at', 'keys'].includes(meta.key)
      ? { kind: 'instance', entry: `actual/instance/${ meta.key }`, hintName: meta.key } : null,
  });
  checkTruthy(`${ label }/ordered capture`, plan?.array.capture);
  if (!plan?.array.capture) return;
  check(`${ label }/reuse verdict`, !!plan.array.capture.elements[0].receiver, reusable);
  let minted = 0;
  const rendered = renderArrayWrapperCapture(plan.array.capture, { mintRef: () => `held${ ++minted }` });
  check(`${ label }/one fewer capture`, minted, reusable ? 1 : 2);
  check(`${ label }/pristine RHS before property reads`, rendered.capture.init, path.node.init);
  check(`${ label }/receiver capture slot`, rendered.capture.id.elements[0]?.type ?? null, reusable ? null : 'Identifier');
  check(`${ label }/sibling binding still follows extracted reads`, rendered.elements[1].declarator.id.name, 'tail');
});

for (const [name, source, reusable] of [
  ['constant source', 'const box = { lead: 0, y: [] }; const [{ lead, y: { at, keep } }] = [box];', true],
  ['constant source prefix', 'const box = { lead: 0, y: [] }; const [{ lead, y: { at, keep } }] = [(before(), box)];', true],
  ['mutable source with getter writer', 'let box = {}; const holder = { get lead() { box = other; } }; const [{ lead, y: { at, keep } }] = [box];', false],
  ['member source', 'const [{ lead, y: { at, keep } }] = [holder.box];', false],
]) runBoth(`normalized array capture/${ name }`, source, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
  const prop = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property', item => item.node.key.name === 'at');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const plan = buildNestedDestructurePlan({
    arrayPath: path,
    arrayProp: prop,
    adapter,
    resolvePure: meta => meta.key === 'at' ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null,
  });
  checkTruthy(`${ label }/normalization plan`, plan?.array.normalize);
  if (!plan?.array.normalize) return;
  check(`${ label }/reuse verdict`, !!plan.array.capture.elements[0].receiver, reusable);
  let minted = 0;
  const output = renderArrayDestructurePlan(plan, { kind: 'const', embed: node => node, mintRef: () => `held${ ++minted }` });
  check(`${ label }/capture count`, minted, Number(!reusable));
  check(`${ label }/capture RHS identity`, output[0].declarations[0].init, path.node.init);
  check(`${ label }/native pattern preserved`, output[1].declarations[0].id, path.node.id.elements[0]);
  check(`${ label }/native pattern receiver`, output[1].declarations[0].init.name, reusable ? 'box' : 'held1');
});

for (const [source, nestedCapture] of [
  ['const [{ y: { at }, z: { keys } }, tail] = [box, effect()];', false],
  ['const [{ y: { at }, z: { keys } }, tail] = [(before(), box), effect()];', false],
  ['const [{ y: { at, keys } }, tail] = [box, effect()];', true],
]) runBoth('array capture/shared nested receiver', source, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath: path,
    adapter,
    resolvePure: meta => ['at', 'keys'].includes(meta.key)
      ? { kind: 'instance', entry: `actual/instance/${ meta.key }`, hintName: meta.key } : null,
  });
  let minted = 0;
  const rendered = renderArrayDestructurePlan(plan, {
    kind: 'const',
    embed: hostSlot,
    retain: hostSlot,
    read: (extraction, receiver) => callExpression(identifier('dispatch'), [receiver]),
    injectImport: () => 'dispatch',
    mintRef: () => `held${ ++minted }`,
    mintDeclaredRef: () => `held${ ++minted }`,
  });
  check(`${ label }/only sibling and shared property captures`, minted, nestedCapture ? 2 : 1);
  check(`${ label }/original RHS still evaluates first`, rendered[0].declarations[0].init.node, path.node.init);
});

runBoth(
  'array capture/outer sequence retains fallback ownership',
  'const [{ y: { at }, z: { keys } }, tail] = (before(), [box, effect()]);',
  (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
    const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
    check(
      label,
      buildNestedDestructurePlan({ arrayPath, adapter, resolvePure: meta => ['at', 'keys'].includes(meta.key)
        ? { kind: 'instance', entry: `actual/instance/${ meta.key }`, hintName: meta.key } : null }),
      null,
    );
  },
);

for (const [pattern, init, accepted, capture = false] of [
  ['[{ y: { at, other } }]', '[box]', true],
  ['[{ y: { at, keys } }]', '[box]', true],
  ['[{ y: { at, keys } }, other]', '[box, 1]', true],
  ['[{ y: { at, other } }]', '[box, effect()]', true, true],
  ['[{ y: { other, at } }]', '[box]', true, true],
  // A sole leaf owns this one receiver read; its live default stays in the capture.
  ['[{ y: { at = fallback() } }]', '[box]', true, true],
  ['[{ [(effect(), "y")]: { at, other } }]', '[box]', true, true],
  ['[{ y: { at, other }, beside }]', '[box]', true, true],
]) runBoth('array plan/nested receiver slot', `const ${ pattern } = ${ init };`, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator');
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => ['at', 'keys'].includes(meta.key)
      ? { kind: 'instance', entry: `actual/instance/${ meta.key }`, hintName: meta.key } : null,
  });
  check(`${ label } source unchanged`, JSON.stringify(arrayPath.node), original);
  check(`${ label } admission`, !!plan, accepted);
  if (!plan) return;
  check(`${ label } receiver member`, plan.extractions[0].receiver.type, 'MemberExpression');
  check(`${ label } capture placement`, !!plan.array.capture, capture);
  check(`${ label } shared memo`, plan.array.memos?.length ?? 0, capture ? 0 : 1);
});

for (const [pattern, init, capture = false] of [
  ['[{ y: { at, other } }]', '[box]'],
  ['[{ y: { at, keys } }]', '[box]'],
  ['[{ y: { at, keys } }, other]', '[box, 1]'],
  ['[{ y: { at, other } }]', '[box, effect()]', true],
  ['[{ y: { other, at } }]', '[box]', true],
  ['[{ y: { at = fallback() } }]', '[box]', true],
]) runBoth('array plan/closed nested receiver slot', `const box = { y: {} }; const ${ pattern } = ${ init };`, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator', path => path.node.id.type === 'ArrayPattern');
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => ['at', 'keys'].includes(meta.key)
      ? { kind: 'instance', entry: `actual/instance/${ meta.key }`, hintName: meta.key } : null,
  });
  checkTruthy(`${ label } plans every original claim`, plan);
  check(`${ label } source property retained`, plan?.extractions[0].receiver.type, 'MemberExpression');
  check(`${ label } capture placement`, !!plan?.array.capture, capture);
  check(`${ label } shared hop memo`, plan?.array.memos?.length ?? 0, capture ? 0 : 1);
});

for (const [code, memoCount, split] of [
  ['const [{ at, keys }] = [choose ? first : second];', 1, false],
  ['const [{ at }] = [read()];', 1, false],
  ['const [{ at }] = [choose ? first : second];', 0, false],
  ['const [{ at, keys }] = [...[receiver]];', 0, false],
  ['const before = read(), [{ at, keys }] = [read()], after = keys;', 1, true],
  ['if (test) var [{ at, keys }] = [read()];', 1, false],
  ['export const [{ at, keys }] = [read()];', 1, false],
  ['export const before = read(), [{ at, keys }] = [read()], after = keys;', 1, false],
]) runBoth('array plan/compact receiver ownership', code, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => ['at', 'keys'].includes(meta.key)
      ? { kind: 'instance', entry: `actual/instance/${ meta.key }`, hintName: meta.key } : null,
  });
  checkTruthy(`${ label } reaches compact plan`, plan?.array.dropsResidual);
  if (!plan) return;
  check(`${ label } shared memo count`, plan.array.memos.length, memoCount);
  check(`${ label } private prefix`, plan.array.exportFrom, memoCount);
  check(`${ label } split source declaration`, plan.array.splitDeclaration, split);
  check(`${ label } source unchanged`, JSON.stringify(arrayPath.node), original);
});

for (const [pattern, init, after, capture = false] of [
  ['[{ at }, other]', '[make(), 2]', false],
  ['[other, { at }]', '[2, make()]', true],
  ['[other, { at }, last]', '[2, make(), 3]', undefined, true],
  ['[{ at }, ...rest]', '[make(), 2, 3]', false],
  ['[other, { at }, ...rest]', '[2, make(), 3]', undefined, true],
  ['[{ at }, ...[first, ...tail]]', '[make(), 2, 3]', false],
]) runBoth(
  'array plan/residual binding order',
  `export const before = 1, ${ pattern } = ${ init }, following = 4;`,
  (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
    const original = JSON.stringify(arrayPath.parentPath.node);
    const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
    const plan = buildNestedDestructurePlan({
      arrayPath,
      adapter,
      resolvePure: meta => meta.key === 'at' ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null,
    });
    checkTruthy(`${ label } plans source host`, plan);
    if (!plan) return;
    check(`${ label } interleaved binding capture`, !!plan.array.capture, capture);
    check(`${ label } reads follow earlier bindings only`, plan.array.after, after);
    if (!capture) {
      check(`${ label } preceding declarator retained`, plan.array.joinResidual.before[0], arrayPath.parentPath.node.declarations[0]);
      check(`${ label } following declarator retained`, plan.array.joinResidual.after[0], arrayPath.parentPath.node.declarations[2]);
      check(`${ label } public source names`, plan.array.joinResidual.exported, true);
    }
    check(`${ label } source unchanged`, JSON.stringify(arrayPath.parentPath.node), original);
  },
);

for (const source of [
  'const [, { at }, other] = [effect(), make(), 1];',
  'export const [, { at }, other] = [effect(), make(), 1];',
  'const before = first(), [, { at }, other] = [effect(), make(), 1], following = last();',
]) runBoth('array plan/leading discarded effects', source, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
  const original = JSON.stringify(arrayPath.parentPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => meta.key === 'at' ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null,
  });
  checkTruthy(`${ label } reaches compact plan`, plan && !plan.array.capture);
  if (!plan) return;
  checkDeep(`${ label } prefix effect identity`, plan.array.leading, [arrayPath.node.init.elements[0]]);
  check(`${ label } lifted slot leaves a hole`, plan.array.initElements[0], null);
  checkDeep(`${ label } receiver memo identity`, plan.array.memos, [arrayPath.node.init.elements[1]]);
  check(`${ label } source unchanged`, JSON.stringify(arrayPath.parentPath.node), original);
});

for (const receiver of ['holder.value', 'choose ? first : second']) {
  runBoth('array plan/retained receiver memo', `const [{ at }, other] = [${ receiver }, 1];`, (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'VariableDeclarator');
    const original = JSON.stringify(arrayPath.node);
    const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
    const plan = buildNestedDestructurePlan({
      arrayPath,
      adapter,
      resolvePure: meta => meta.key === 'at' ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null,
    });
    checkTruthy(`${ label } retained plan`, plan && !plan.array.dropsResidual && !plan.array.capture);
    if (!plan) return;
    check(`${ label } shared source receiver`, plan.array.memos[0], arrayPath.node.init.elements[0]);
    check(`${ label } memo count`, plan.array.memos.length, 1);
    check(`${ label } residual positions`, plan.array.residualPattern.elements.length, 2);
    check(`${ label } source unchanged`, JSON.stringify(arrayPath.node), original);
  });
}

for (const [pattern, init, paired] of [
  ['[{ at }]', '[receiver, ...others]', true],
  ['[{ at }, ...rest]', '[receiver, ...others]', true],
  ['[before, { at }, ...rest]', '[2, receiver, ...others]', true],
  ['[{ at }]', '[...[receiver], ...others]', true],
  ['[, { at }]', '[...others, receiver]', false],
  ['[, [{ at }]]', '[...others, [receiver]]', false],
]) runBoth('array plan/proven prefix before opaque spread', `const ${ pattern } = ${ init };`, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator');
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => meta.key === 'at' ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null,
  });
  checkTruthy(`${ label } reading plan`, plan);
  if (!plan) return;
  check(`${ label } paired prefix only`, !plan.array.positional, paired);
  check(`${ label } source iteration retained`, plan.array.capture.init, arrayPath.node.init);
  check(`${ label } source unchanged`, JSON.stringify(arrayPath.node), original);
});

for (const [code, entries, capture = false] of [
  ['const [{ [Symbol.iterator]: iterator }] = [receiver];', ['get-iterator-method']],
  ['const [{ [Symbol.iterator]: first, [Symbol.iterator]: second }] = [receiver];', ['get-iterator-method', 'get-iterator-method']],
  ['const key = Symbol.iterator; const [{ [key]: iterator, other, at }] = [receiver];', ['get-iterator-method', 'actual/instance/at'], true],
  ['const [{ [Symbol.iterator]: iterator = fallback() }] = [receiver];', null],
  ['const [{ [(effect(), Symbol.iterator)]: iterator }] = [receiver];', null],
  ['const [{ ["Symbol.iterator"]: iterator }] = [receiver];', null],
  ['function read(Symbol) { const [{ [Symbol.iterator]: iterator }] = [receiver]; }', null],
  ['const [{ [Symbol.iterator]: iterator, ...rest }] = [receiver];', null],
]) runBoth('array plan/iterator reads', code, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
  const original = JSON.stringify(arrayPath.node);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => meta.key === 'at' ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null,
  });
  checkDeep(`${ label } entries`, plan ? plan.extractions.map(item => item.entry) : null, entries);
  check(`${ label } ordered capture`, !!plan?.array.capture, capture);
  check(`${ label } source unchanged`, JSON.stringify(arrayPath.node), original);
});

for (const [code, inDeclaration] of [
  ['const [{ other, at = fallback() }] = [arr];', false],
  ['const first = before(), [{ other, at = fallback() }] = [arr], last = after();', true],
  ['for (const [{ other, at = fallback() }] = [arr]; test(); ) use(at, other);', true],
  ['if (test) var [{ other, at = fallback() }] = [arr];', true],
  ['export const [{ other, at = fallback() }] = [arr];', false],
]) runBoth('array plan/ordered declaration hosts', code, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => meta.key === 'at' ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null,
  });
  checkTruthy(`${ label } captures positions`, plan?.array.capture);
  if (!plan) return;
  check(`${ label } insertion within declaration`, plan.array.inDeclaration, inDeclaration);
  check(`${ label } original default`, plan.extractions[0].defaultNode, arrayPath.node.id.elements[0].properties[1].value.right);
  check(`${ label } original residual`, plan.array.elements[0].children.at(0).prop, arrayPath.node.id.elements[0].properties[0]);
});

// Exercise placement through the array host that the emitters actually request.
// Export bookkeeping belongs to that host; sibling declarators remain outside it.
for (const [code, inDeclaration, positional, exportedSiblings] of [
  ['const [{ at }] = rows;', false, true, []],
  ['for (const [{ at }] = rows; test;) use(at);', true, true, []],
  ['if (test) var [{ at }] = rows;', true, true, []],
  ['export const before = 1, [{ at }, other] = rows, after = 2;', true, true, ['at', 'other']],
  ['let at; [{ at }] = rows;', undefined, true, []],
  ['const [{ Array: { at } }] = [globalThis, ...rest];', false, undefined, undefined],
  ['const [{ Array: { prototype: { at } } }] = [globalThis, ...rest];', false, undefined, undefined],
]) runBoth('positional plan/host placement', code, (parser, program, label) => {
  const propPath = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property', item => item.node.key?.name === 'at');
  const original = JSON.stringify(program.node ?? program);
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const slot = resolvePositionalElementSlot(propPath, adapter);
  checkTruthy(`${ label } slot`, slot);
  const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern')
    ?? parser.pickPath(program, 'AssignmentExpression', item => item.node.left.type === 'ArrayPattern');
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => meta.key === 'at' ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null,
  });
  checkTruthy(`${ label } host plan`, plan);
  check(`${ label } declaration placement`, plan?.array.inDeclaration, inDeclaration);
  check(`${ label } positional route`, plan?.array.positional, positional);
  checkDeep(`${ label } host exports`, plan?.array.exportedSiblings, exportedSiblings);
  check(`${ label } original iterator`, plan?.array.capture.init, arrayPath.node.init ?? arrayPath.node.right);
  check(`${ label } source unchanged`, JSON.stringify(program.node ?? program), original);
});

for (const [name, source, inline, list] of [
  ['namespace public extractions', 'const rows = [[1], [2]]; namespace NS { export const [{ at: a }, { at: b }] = rows; }', ['a', 'b'], []],
  ['namespace missing second slot', 'const rows = [[1]]; namespace NS { export const [{ at: a }, { at: b }] = rows; }', null, null],
  ['namespace unknown iterator', 'namespace NS { export const [{ at: a }, { at: b }] = rows; }', null, null],
  ['namespace mixed capture', 'namespace NS { export const [first, { at }] = rows; }', null, null],
  ['module mixed capture', 'export const [first, { at }] = rows;', ['at'], ['first']],
]) runBoth(`positional exports/${ name }`, source, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const options = { arrayPath, adapter, resolvePure: meta => meta.key === 'at'
    ? { kind: 'instance', entry: 'instance/at', hintName: 'at' } : null };
  const before = JSON.stringify(arrayPath.node);
  const plan = buildNestedDestructurePlan(options);
  checkDeep(`${ label } inline declarations`, plan?.array.inlineExports ? [...plan.array.inlineExports] : null, inline);
  checkDeep(`${ label } public list`, plan?.array.exportedSiblings ?? null, list);
  check(`${ label } planning leaves source intact`, JSON.stringify(arrayPath.node), before);
});

// The real array host retains each native property read around the extracted leaf.
// A rest-bearing slot declines this positional route instead of returning an unused flag.
for (const [pattern, keys, memoizeHop, residualCount] of [
  ['{ at: method }', 0, false, 0],
  ['{ at: method, other }', 0, false, 1],
  ['{ at: method, ...rest }', null, null, null],
  ['{ y: { at: method } }', 1, false, 0],
  ['{ y: { at: method, other } }', 1, true, 1],
  ['{ y: { at: method, other: {} } }', 1, true, 1],
  ['{ y: { other: [], at: method } }', 1, true, 1],
  ['{ before, y: { at: method }, after }', 1, true, 0],
]) runBoth('positional plan/source ownership', `const [${ pattern }] = rows;`, (parser, program, label) => {
  const prop = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property', item => item.node.key?.name === 'at');
  const slot = resolvePositionalElementSlot(prop);
  checkTruthy(`${ label } reaches positional slot`, slot);
  const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
  const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
  const original = JSON.stringify(arrayPath.node);
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => meta.key === 'at' ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null,
  });
  check(`${ label } positional admission`, !!plan, keys !== null);
  if (plan) {
    const [element] = plan.array.elements;
    check(`${ label } key depth`, element.positional.keys.length, keys);
    check(`${ label } receiver memo`, element.positional.memoizeHop, memoizeHop);
    check(`${ label } retained property reads`, element.children.filter(child => child.kind === 'verbatim').length, residualCount);
    check(`${ label } occurrence identity`, element.children.find(child => child.kind === 'consumed').prop, prop.node);
    check(`${ label } iterator source`, plan.array.capture.init, arrayPath.node.init);
    checkDeep(`${ label } outer read order`, element.positional.outer, slot.levels.slice(0, -1));
  }
  check(`${ label } source unchanged`, JSON.stringify(arrayPath.node), original);
});

function injectImport(entry, hintName) {
  return `_${ hintName ?? entry }`;
}

function collapsePlan(extra = {}) {
  return {
    kind: 'collapse',
    rootBinding: { pure: { entry: 'actual/global-this', hintName: 'globalThis' } },
    harvestedSE: [],
    property: identifier('Array'),
    computed: false,
    optional: false,
    ...extra,
  };
}

// --- renderProxyReceiverPlan: one spelling for both bindings ---

check(
  'render/pure root swaps to the injected binding',
  renderProxyReceiverPlan(collapsePlan(), { injectImport }).object.name,
  '_globalThis',
);
check('render/pure root keeps the leaf key plain', renderProxyReceiverPlan(collapsePlan(), { injectImport }).property.name, 'Array');
check(
  'render/alias root is spelled verbatim',
  renderProxyReceiverPlan(collapsePlan({ rootBinding: { alias: identifier('g') } }), { injectImport }).object.name,
  'g',
);

// a clone, never the plan's own node: the substrate mutates what it inserts, and the plan is
// re-read by the other routes off the same receiver
checkTruthy('render/alias root is CLONED', (() => {
  const alias = identifier('g');
  return renderProxyReceiverPlan(collapsePlan({ rootBinding: { alias } }), { injectImport }).object !== alias;
})());

// harvested effects ride AHEAD of the root, in the order the plan collected them
check(
  'render/harvested effects prefix the root',
  (() => {
    const rendered = renderProxyReceiverPlan(collapsePlan({
      harvestedSE: [identifier('a'), identifier('b')],
    }), { injectImport });
    return rendered.object.expressions.map(e => e.name).join(',');
  })(),
  'a,b,_globalThis',
);

check(
  'render/a kept root re-hangs its guard on the leaf',
  renderProxyReceiverPlan(collapsePlan({
    rootBinding: { keep: identifier('q') },
    optional: true,
  }), { injectImport }).optional,
  true,
);

check(
  'render/member kind wraps the inner plan',
  (() => {
    const rendered = renderProxyReceiverPlan({
      kind: 'member',
      inner: collapsePlan(),
      property: identifier('from'),
      computed: false,
    }, { injectImport });
    return `${ rendered.property.name }.${ rendered.object.property.name }`;
  })(),
  'from.Array',
);

// `embed` is the seam for a binding whose dialect is NOT canonical: every carried node passes
// through it, and the babel converter reads exactly that wrapper
check(
  'render/embed wraps every carried node',
  (() => {
    const rendered = renderProxyReceiverPlan(collapsePlan({
      rootBinding: { alias: identifier('g') },
      harvestedSE: [identifier('a')],
    }), { injectImport, embed: hostSlot });
    const root = rendered.object.expressions;
    return [root[0].type, root[1].type, rendered.property.type].join(',');
  })(),
  [HOST_SLOT, HOST_SLOT, HOST_SLOT].join(','),
);

// ... and the INJECTED binding is the canon's own node, never host-slotted - the binding name
// comes from the injector, so there is no source node to carry
check(
  'render/an injected root is canonical, not embedded',
  renderProxyReceiverPlan(collapsePlan(), { injectImport, embed: hostSlot }).object.type,
  'Identifier',
);

// --- planMemoReadTarget: what a memoized receiver re-reads ---

function resolvePureGlobals(meta) {
  return meta.kind === 'global' && meta.name === 'globalThis'
    ? { entry: 'actual/global-this', hintName: 'globalThis' } : null;
}

runBoth('memo/proxy chain collapses through the plan', 'var q = globalThis.self.Array;', (adapter, prog, lbl) => {
  const receiver = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === 'Array').node;
  const plan = planMemoReadTarget(receiver, {
    aliasCtx: { adapter: null, scope: null, path: null },
    resolvePure: resolvePureGlobals,
  });
  check(`${ lbl } collapses`, plan?.plan?.kind, 'collapse');
  check(`${ lbl } no ctor swap`, plan?.pure, null);
});

// a receiver nothing resolves for keeps its own spelling: null is what tells the caller to
// re-read it verbatim, and only that remainder does
runBoth('memo/unresolvable receiver declines', 'var q = user.thing.Array;', (adapter, prog, lbl) => {
  const receiver = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === 'Array').node;
  check(lbl, planMemoReadTarget(receiver, {
    aliasCtx: { adapter: null, scope: null, path: null },
    resolvePure: resolvePureGlobals,
  }), null);
});

// the sequence prefix around the receiver is peeled off and handed back separately - it has to
// run once, ahead of the binding, and the collapse target is the tail
runBoth('memo/sequence prefix is peeled off the tail', 'var q = (c++, globalThis.self.Array);', (adapter, prog, lbl) => {
  const receiver = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === 'Array').node;
  const seq = adapter.pickPath(prog, 'SequenceExpression');
  const plan = planMemoReadTarget(seq ? seq.node : receiver, {
    aliasCtx: { adapter: null, scope: null, path: null },
    resolvePure: resolvePureGlobals,
  });
  check(`${ lbl } prefix length`, plan?.prefix?.length, 1);
  check(`${ lbl } tail is the nav`, plan?.tail?.property?.name, 'Array');
});

// --- planCatchClauseExtraction: whether the catch param has to become a `_ref` ---

for (const [receiver, expected, flat = false, leaf = 'is'] of [
  ['(() => { log(); return Object; })()', true],
  ['((label, value) => { log(label); return value; })(1, Object)', true],
  ['((label, value) => { value = {}; return value; })(1, Object)', false],
  ['Object', false],
  ['Object', false, false, '[(effect(), "is")]: is'],
  ['unknown()', false],
  ['({ is: custom })', false],
  ['Object, { is: custom }', false, true],
  ['{ is: custom }, Object', false, true],
]) runBoth(
  `loop capture/a static-only nested claim from ${ receiver }`,
  flat ? `for (const { is } of [${ receiver }]) use(is);`
    : `for (const { w: { ${ leaf } } } of [{ w: ${ receiver } }, { w: ${ receiver } }]) use(is);`,
  (adapter, prog, lbl) => {
    const loop = adapter.pickPath(prog, 'ForOfStatement');
    const plan = planCatchClauseExtraction({
      paramNode: loop.node.left.declarations[0].id,
      bodyNode: loop.node.body,
      scope: loop.scope,
      path: loop.get('left').get('declarations')[0].get('id'),
      iterableNode: loop.node.right,
      mirrorHosts: true,
      adapter: {
        method: 'usage-pure',
        isStringLiteral: () => false,
        getStringValue: node => node.value,
        hasBinding: ({ scope, name }) => !!scope.getBinding(name),
        getBinding: ({ scope, name }) => scope.getBinding(name),
      },
      resolvePure: meta => meta?.object === 'Object' && meta.key === 'is'
        ? { entry: 'actual/object/is', hintName: 'Object$is', kind: 'static' } : null,
      walkNode: (root, visit) => walkAstNodes({ root, visit }),
    });
    check(lbl, !!plan, expected);
  },
);

for (const assignment of [false, true]) runBoth(
  `loop/outside read assignment=${ assignment }`,
  assignment ? 'let at; for ({ at } of [[1]]) {} use(at);' : 'for (const { at } of [[1]]) {}',
  (adapter, prog, lbl) => {
    const loop = adapter.pickPath(prog, 'ForOfStatement');
    const plan = planCatchClauseExtraction({
      paramNode: assignment ? loop.node.left : loop.node.left.declarations[0].id,
      bodyNode: loop.node.body,
      scope: loop.scope,
      path: assignment ? loop.get('left') : loop.get('left').get('declarations')[0].get('id'),
      assignment,
      resolvePure: catchResolvePure,
      walkNode: (root, visit) => walkAstNodes({ root, visit }),
    });
    check(lbl, !!plan, assignment);
  },
);

for (const [target, local, separateBody] of [
  ['box.value', 'box', true],
  ['(box.value)', 'box', true],
  ['box[key]', 'key', true],
  ['box.key', 'key', false],
  ['box.value', 'other', false],
]) runBoth(
  `loop assignment/${ target } beside ${ local }`,
  `for ({ at: ${ target } } of list) { const ${ local } = 1; }`,
  (parser, program, label) => {
    const loop = parser.pickPath(program, 'ForOfStatement');
    const plan = planCatchClauseExtraction({
      paramNode: loop.node.left,
      bodyNode: loop.node.body,
      scope: loop.scope,
      path: loop.get('left'),
      assignment: true,
      resolvePure: catchResolvePure,
      walkNode: (root, visit) => walkAstNodes({ root, visit }),
    });
    check(label, plan?.separateBody, separateBody);
  },
);

// A moved pattern belongs outside the original body when a body lexical shadows a head
// binding or a read. A wholly shadowed method can stay in the head.
for (const [source, separateBody] of [
  ['for (const { at } of list) { use(at); }', false],
  ['for (const { at, flat } of list) { const flat = 1; use(at, flat); }', true],
  ['for (const { at } of list) { class at {} use(at); }', null],
  ['for (const { at } of list) { function at() {} use(at); }', null],
  ['for (const { [key]: m, at } of list) { let key = 1; use(m, at); }', true],
  ['for (const { at = fallback } of list) { let fallback = 1; use(at); }', true],
  ['for (const { at } of list) { { let at = 1; use(at); } use(at); }', false],
]) runBoth(`loop/a body lexical beside the moved head ${ source }`, source, (adapter, prog, lbl) => {
  const loop = adapter.pickPath(prog, 'ForOfStatement');
  const plan = planCatchClauseExtraction({
    paramNode: loop.node.left.declarations[0].id,
    bodyNode: loop.node.body,
    scope: loop.scope,
    path: loop.get('left').get('declarations')[0].get('id'),
    adapter: {
      isStringLiteral: () => false,
      getStringValue: node => node.value,
      hasBinding: ({ scope, name }) => !!scope.getBinding(name),
      getBinding: ({ scope, name }) => scope.getBinding(name),
    },
    resolvePure: catchResolvePure,
    walkNode: (root, visit) => walkAstNodes({ root, visit }),
  });
  checkDeep(lbl, plan, separateBody === null ? null : { unobservable: [], separateBody });
});

function catchResolvePure(meta) {
  return meta.kind === 'property' && meta.key === 'at'
    ? { entry: 'actual/instance/at', hintName: 'at', kind: 'instance' } : null;
}

function planCatch(adapter, prog) {
  const clause = adapter.pickPath(prog, 'CatchClause');
  return planCatchClauseExtraction({
    paramNode: clause.node.param,
    bodyNode: clause.node.body,
    scope: clause.scope,
    adapter: { isStringLiteral: () => false, getStringValue: n => n.value, hasBinding: () => false, getBinding: () => null },
    path: clause.get('param'),
    resolvePure: catchResolvePure,
    walkNode: (root, visit) => {
      const stack = [[root, null]];
      while (stack.length) {
        const [node, parent] = stack.pop();
        if (!node || typeof node !== 'object' || !node.type) continue;
        visit(node, parent);
        for (const value of Object.values(node)) {
          if (Array.isArray(value)) for (const item of value) stack.push([item, node]);
          else stack.push([value, node]);
        }
      }
    },
  });
}

runBoth('catch/a default reads outside the original body', 'try { f(); } catch ({ at = fallback }) { let fallback = 1; use(at); }', (adapter, prog, lbl) => {
  checkDeep(lbl, planCatch(adapter, prog), { unobservable: [], separateBody: true });
});

runBoth('catch/a read resolvable prop relocates', 'try { f(); } catch ({ at }) { use(at); }', (adapter, prog, lbl) => {
  const plan = planCatch(adapter, prog);
  checkTruthy(`${ lbl } plans`, plan);
  check(`${ lbl } nothing skipped`, plan?.unobservable.length, 0);
});

// an UNREAD binding buys an import plus a dead dispatcher call - the pattern stays native
runBoth('catch/an unread resolvable prop declines', 'try { f(); } catch ({ at }) { g(); }', (adapter, prog, lbl) => {
  check(lbl, planCatch(adapter, prog), null);
});

// a name nothing resolves for is not a candidate at all
runBoth('catch/an unresolvable prop declines', 'try { f(); } catch ({ message }) { use(message); }', (adapter, prog, lbl) => {
  check(lbl, planCatch(adapter, prog), null);
});

// positional bindings can't be rewritten by key, so an array pattern is left alone
runBoth('catch/an array pattern declines', 'try { f(); } catch ([at]) { use(at); }', (adapter, prog, lbl) => {
  check(lbl, planCatch(adapter, prog), null);
});

runBoth('catch/a bare param declines', 'try { f(); } catch (e) { use(e); }', (adapter, prog, lbl) => {
  check(lbl, planCatch(adapter, prog), null);
});

// a read prop beside an unread resolvable one relocates for the read one and hands the unread
// resolvable sibling back in `unobservable`, while an unresolvable sibling stays native
runBoth('catch/an unresolvable sibling stays out of unobservable', 'try { f(); } catch ({ at, message }) { use(at); }', (adapter, prog, lbl) => {
  const plan = planCatch(adapter, prog);
  checkTruthy(`${ lbl } plans`, plan);
  check(`${ lbl } skips nothing resolvable`, plan?.unobservable.length, 0);
});
runBoth('catch/an unread resolvable sibling comes back to be skipped', 'try { f(); } catch ({ at, at: unused }) { use(at); }', (adapter, prog, lbl) => {
  const clause = adapter.pickPath(prog, 'CatchClause');
  const plan = planCatch(adapter, prog);
  checkTruthy(`${ lbl } plans`, plan);
  checkDeep(`${ lbl } hands back unread resolvable sibling`, plan?.unobservable.map(prop => prop.value.name), ['unused']);
  check(`${ lbl } preserves sibling identity`, plan?.unobservable[0], clause.node.param.properties[1]);
});

// --- sentinelAlreadyProcessed: our own output, recognised ---

for (const [label, source, adopted] of [
  ['two writes', 'var _unused; ({ from: _unused, of: _unused } = Array);', true],
  ['separate patterns', 'var _unused; ({ from: _unused } = Array); ({ of: _unused } = Array);', true],
  ['a later read', 'var _unused; ({ from: _unused, of: _unused } = Array); use(_unused);', false],
  ['an earlier read', 'var _unused; use(_unused); ({ from: _unused, of: _unused } = Array);', false],
  ['export before writes', 'export var _unused; ({ from: _unused, of: _unused } = Array);', false],
  ['export after writes', 'var _unused; ({ from: _unused, of: _unused } = Array); export { _unused };', false],
  ['an initialized declaration', 'var _unused = value; ({ from: _unused, of: _unused } = Array);', false],
  ['a shorthand target', 'var _unused; ({ from: _unused, of: _unused } = Array); ({ _unused } = value);', false],
]) runBoth(`sentinel/repeated pattern targets/${ label }`, source, (parser, program, lbl) => {
  const { restSentinelNames } = collectFileCensus(program.node, [restSentinelNamesReducer()]);
  check(lbl, restSentinelNames.has('_unused'), adopted);
});

function injectorFor({ generated = [], adopted = [], pureImports = {} } = {}) {
  return {
    hasGeneratedUnusedName: name => generated.includes(name),
    isAdoptedUnusedName: name => adopted.includes(name),
    getPureImport: name => pureImports[name] ?? null,
  };
}

runBoth('sentinel/a user name alone proves nothing', 'const { Array: { missing: _unused } } = globalThis;', (parser, program, label) => {
  const path = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property', item => item.node.key.name === 'missing');
  check(label, sentinelAlreadyProcessed(path, { node: path.node, meta: null, injector: injectorFor() }), false);
});

runBoth('sentinel/our own unused name is processed', 'const { from: _unused } = R;', (adapter, prog, lbl) => {
  const type = adapter.name === 'babel' ? 'ObjectProperty' : 'Property';
  const propPath = adapter.pickPath(prog, type);
  check(lbl, sentinelAlreadyProcessed(propPath, {
    node: propPath.node,
    meta: null,
    injector: injectorFor({ generated: ['_unused'] }),
  }), true);
});

// an ADOPTED name (a prior pass's, or a user's own) only skips while OUR extraction of this key
// stands beside it - here nothing does, so the prop keeps its rewrite
runBoth('sentinel/an adopted name with no extraction sibling is not', 'const { from: _unused } = R;', (adapter, prog, lbl) => {
  const type = adapter.name === 'babel' ? 'ObjectProperty' : 'Property';
  const propPath = adapter.pickPath(prog, type);
  check(lbl, sentinelAlreadyProcessed(propPath, {
    node: propPath.node,
    meta: null,
    injector: injectorFor({ generated: ['_unused'], adopted: ['_unused'] }),
  }), false);
});

runBoth('sentinel/a live binding is not a sentinel', 'const { from: f } = R;', (adapter, prog, lbl) => {
  const type = adapter.name === 'babel' ? 'ObjectProperty' : 'Property';
  const propPath = adapter.pickPath(prog, type);
  check(lbl, sentinelAlreadyProcessed(propPath, {
    node: propPath.node,
    meta: null,
    injector: injectorFor({ generated: ['_unused'] }),
  }), false);
});

// a PATTERN-valued prop has no name to test at all
runBoth('sentinel/a pattern value is not a sentinel', 'const { Array: { from } } = R;', (adapter, prog, lbl) => {
  const type = adapter.name === 'babel' ? 'ObjectProperty' : 'Property';
  const propPath = adapter.pickPath(prog, type, p => p.node.key?.name === 'Array');
  check(lbl, sentinelAlreadyProcessed(propPath, {
    node: propPath.node,
    meta: null,
    injector: injectorFor({ generated: ['_unused'] }),
  }), false);
});

// an ADOPTED sentinel standing in a PARAM pattern is answered by the function's BODY, where
// our own extraction for that key went - reading the list the FUNCTION sits in finds nothing,
// and the next pass re-extracts the sentinel as a live binding
runBoth(
  'sentinel/a param sentinel reads its extraction from the body',
  'function f({ from: _unused, ...rest } = R) { let from = _Array$from; return from([1]); }',
  (adapter, prog, lbl) => {
    const type = adapter.name === 'babel' ? 'ObjectProperty' : 'Property';
    const propPath = adapter.pickPath(prog, type, p => p.node.key?.name === 'from');
    check(lbl, sentinelAlreadyProcessed(propPath, {
      node: propPath.node,
      meta: { key: 'from' },
      injector: injectorFor({
        generated: ['_unused'],
        adopted: ['_unused'],
        pureImports: { _Array$from: { entry: 'actual/array/from' } },
      }),
    }), true);
  },
);

// ... and with no extraction beside it in that body the sentinel is a live binding again
runBoth(
  'sentinel/a param sentinel with no body extraction is not processed',
  'function f({ from: _unused, ...rest } = R) { return 1; }',
  (adapter, prog, lbl) => {
    const type = adapter.name === 'babel' ? 'ObjectProperty' : 'Property';
    const propPath = adapter.pickPath(prog, type, p => p.node.key?.name === 'from');
    check(
      lbl,
      sentinelAlreadyProcessed(propPath, {
        node: propPath.node,
        meta: { key: 'from' },
        injector: injectorFor({
          generated: ['_unused'],
          adopted: ['_unused'],
          pureImports: { _Array$from: { entry: 'actual/array/from' } },
        }),
      }),
      false,
    );
  },
);

// --- buildNestedDestructurePlan: the sole-constructor-hop anchor honours the opt-out ---
// a `{ K: { leaf } }` pattern over the proxy root anchors its residual on K's ponyfill constructor;
// with the directive on the hop line or on a leaf under it the plan has to decline the anchor -
// the static the opt-out kept from being imported is missing on the ponyfill, so the residual
// must stay the raw read off the realm object. the opt-out arrives as the per-prop predicate
{
  const code = 'const {\n  Map: {\n    groupBy,\n  },\n} = globalThis;\nuse(groupBy);';
  const pureStubs = {
    resolvePure: () => ({ entry: 'actual/map/group-by', hintName: 'Map$groupBy' }),
    resolveGlobalPolyfill: name => name === 'Map' ? { entry: 'actual/map/constructor', hintName: 'Map' }
      : name === 'globalThis' ? { entry: 'actual/global-this', hintName: 'globalThis' } : null,
  };
  // the plan asks the adapter the questions of a whole detection run (mutated slots, bindings,
  // shadows); the harness adapters carry none of them, and every one answers "nothing" here.
  // the undirected control below is what proves the shim reaches the anchor at all
  function planFor(adapter, prog, isDisabledProp) {
    const path = adapter.pickPath(prog, 'VariableDeclarator');
    const planAdapter = new Proxy(adapter, { get: (target, key) => key in target ? target[key] : () => null });
    return buildNestedDestructurePlan({ declarator: path.node, scope: path.scope, adapter: planAdapter, path, ...pureStubs, isDisabledProp });
  }
  // babel carries `loc`, oxc offsets only - the same two spellings the directive scan reads
  const offsetToLine = buildOffsetToLine(code);
  function lineOf(node) {
    return node.loc?.start?.line ?? offsetToLine(node.start);
  }
  runBoth('plan/sole ctor hop anchors without an opt-out', code, (adapter, prog, lbl) => {
    check(lbl, planFor(adapter, prog, null)?.anchor, 'Map');
  });
  runBoth('plan/an opt-out on the hop line declines the anchor', code, (adapter, prog, lbl) => {
    check(lbl, planFor(adapter, prog, prop => lineOf(prop) === 2)?.anchor, undefined);
  });
  runBoth('plan/an opt-out on the leaf line declines the anchor', code, (adapter, prog, lbl) => {
    check(lbl, planFor(adapter, prog, prop => lineOf(prop) === 3)?.anchor, undefined);
  });
}

// An anchor must serve a constructor or a pattern claim. A raw, unclaimed hop keeps
// its source, including defaults and effects; importing only the realm is not a claim.
for (const [name, source, supplied, staticEntry, expected, mutated = false] of [
  ['native statics', 'const { Array: { from, name } } = globalThis;', {}, false, false],
  ['realm import alone', 'const { Array: { from, name } } = globalThis;', { globalThis: 'global-this' }, false, false],
  ['native constructor', 'const { Map: { unknown } } = globalThis;', {}, false, false],
  ['static claim', 'const { Array: { from, name } } = globalThis;', { globalThis: 'global-this' }, true, true],
  ['residual instance claim', 'const { Array: { name } } = globalThis;', { globalThis: 'global-this' }, 'instance', true],
  ['ordered instance claim', 'const { Array: { from, name } } = globalThis;', { globalThis: 'global-this' }, 'instance', false],
  ['replaced constructor instance', 'const { Array: { name } } = globalThis;', { globalThis: 'global-this' }, 'instance', true, true],
  ['replaced constructor without a claim', 'const { Array: { unknown } } = globalThis;', { globalThis: 'global-this' }, false, false, true],
  ['prototype claim', 'const { Array: { prototype: { at } } } = globalThis;', { globalThis: 'global-this' }, 'prototype', true],
  ['prototype default owns its claim', 'const { Array: { prototype: { at } = fallback() } } = globalThis;', { globalThis: 'global-this' }, 'prototype', false],
  ['prototype rest keeps its route', 'const { Array: { prototype: { at, ...rest } } } = globalThis;', { globalThis: 'global-this' }, 'prototype', false],
  ['pattern-valued static claim', 'const { Array: { from: [value] = [] } } = globalThis;', { globalThis: 'global-this' }, true, true],
  ['constructor replacement', 'const { Map: { unknown } } = globalThis;', { globalThis: 'global-this', Map: 'map/constructor' }, false, true],
  ['constructor rest', 'const { Map: { ...rest } } = globalThis;', { globalThis: 'global-this', Map: 'map' }, false, true],
  ['default without a claim', 'const { Array: { from } = fallback() } = globalThis;', {}, false, false],
  ['prefix without a claim', 'const { Array: { name } } = (effect(), globalThis);', {}, false, false],
  ['store without a claim', 'let held; const { Array: { name } } = (held = globalThis);', {}, false, false],
  ['guard without a claim', 'let held; const { Array: { name } } = (held = globalThis.window?.self);', {}, false, false],
  ['guarded constructor', 'let held; const { Map: { unknown } } = (held = globalThis.window?.self);', { globalThis: 'global-this', Map: 'map/constructor' }, false, true],
  [
    'prefixed guarded constructor',
    'let held; const { Map: { name } } = (effect(), held = globalThis.window?.self);',
    { globalThis: 'global-this', Map: 'map/constructor' },
    false,
    true,
  ],
  [
    'nested prefix guarded constructor',
    'let held; const { Map: { name } } = (effect(), (other(), held = globalThis.window?.self));',
    { globalThis: 'global-this', Map: 'map/constructor' },
    false,
    true,
  ],
  [
    'defaulted guarded constructor',
    'let held; const { Map: { name } = fallback() } = (held = globalThis.window?.self);',
    { globalThis: 'global-this', Map: 'map/constructor' },
    false,
    true,
  ],
  ['unknown slot', 'const { Other: { name } } = globalThis;', { globalThis: 'global-this' }, false, false],
]) runBoth(`anchor activation/${ name }`, source, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ObjectPattern');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-pure',
    getMutatedStatics: () => new Set(mutated ? ['globalThis.Array'] : []),
  });
  const options = {
    declarator: path.node,
    scope: path.scope,
    path,
    adapter,
    resolvePure: meta => staticEntry === 'prototype' && meta.object === 'Array' && meta.placement === 'prototype' && meta.key === 'at'
      ? { kind: 'instance', entry: 'array/instance/at', hintName: 'at' }
      : staticEntry === 'instance' && (mutated ? meta.object === undefined : meta.object === 'Array') && meta.key === 'name'
      ? { kind: 'instance', entry: 'function/instance/name', hintName: 'name' }
      : staticEntry === true && meta.object === 'Array' && meta.key === 'from'
      ? { entry: 'array/from', hintName: 'Array$from' }
      : meta.object === 'globalThis' && supplied[meta.key] ? { kind: 'global', entry: supplied[meta.key], hintName: meta.key } : null,
    resolveGlobalPolyfill: value => supplied[value] ? { entry: supplied[value], hintName: value } : null,
  };
  const before = JSON.stringify(program.node);
  const plan = buildNestedDestructurePlan(options);
  check(`${ label }/activation`, !!plan, expected);
  check(`${ label }/discarded query`, !!buildNestedDestructurePlan(options), expected);
  check(`${ label }/source unchanged`, JSON.stringify(program.node), before);
  if (name.includes('guarded constructor')) {
    check(`${ label }/stored guard`, !!plan.guarded, true);
    check(`${ label }/claims stay live`, plan.outerProps.every(item => item.kind === 'verbatim'), true);
    check(`${ label }/guard owns effects`, plan.discardSe, null);
    check(`${ label }/default stays live`, plan.defaultValue?.type, name.startsWith('defaulted') ? 'CallExpression' : undefined);
  }
});

// --- residualInitRunsEffects ---

// a surviving residual whose init is an INVOCATION running an effect keeps the extraction behind it:
// the destructure reads its receiver off that run, so no lift moves the run ahead of the bindings.
// the effects a literal init carries - an element's call, a sequence prefix - are the lifts' own, and
// a quiet callee or a plain alias runs nothing the binding could observe
for (const [name, source, expected] of [
  ['effectful call', 'const f = () => (log.push(1), [Array]); const [{ from } = {}, x] = f();', true],
  ['effectful iife', 'const [{ from } = {}, x] = (() => (log.push(1), [Array]))();', true],
  ['call behind a sequence prefix', 'const f = () => (log.push(1), [Array]); const [{ from } = {}, x] = (log.push(0), f());', true],
  ['store of an effectful call', 'let w; const f = () => (log.push(1), [Array]); const [{ from } = {}, x] = w = f();', true],
  ['quiet call', 'const f = () => [Array]; const [{ from } = {}, x] = f();', false],
  ['effect inside a literal element', 'const [{ from } = {}, x] = [Array, log.push(1)];', false],
  ['sequence prefix before a literal', 'const [{ from } = {}, x] = (log.push(0), [Array, 1]);', false],
  ['plain alias', 'const w = [Array, 1]; const [{ from } = {}, x] = w;', false],
]) {
  runBoth(`residual runs/${ name }`, source, (parser, prog, lbl) => {
    const path = parser.pickPath(prog, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
    // the plugins' own adapters: whether a callee is quiet is the inline-call canon's answer, which
    // resolves the callee through the binding surface a stub withholds
    const adapter = parser.name === 'babel' ? createBabelAdapter({ method: 'usage-pure' }) : createEstreeAdapter({ method: 'usage-pure' });
    check(lbl, residualInitRunsEffects({ init: path.node.init, scope: path.scope, adapter, path }), expected);
  });
}

// --- patternFullyConsumed ---

// a hop whose slot DEFAULT is quiet is consumed once the pattern in its left is; an effectful default
// runs where it stands, and an unclaimed sibling or a rest keeps the level
for (const [name, source, expected] of [
  ['quiet default under a hop', 'const { 0: { from } = {} } = w;', true],
  ['hop without a default', 'const { 0: { from } } = w;', true],
  ['effectful default under a hop', 'const { 0: { from } = make() } = w;', false],
  ['unclaimed sibling', 'const { 0: { from } = {}, 1: x } = w;', false],
  ['rest beside the claim', 'const { 0: { from } = {}, ...rest } = w;', false],
]) {
  runBoth(`fully consumed/${ name }`, source, (adapter, prog, lbl) => {
    const { id } = adapter.pickPath(prog, 'VariableDeclarator').node;
    const claimed = new Set();
    walkAstNodes({
      root: id,
      visit(node) {
        if (isPropertyNode(node) && node.key?.name === 'from') claimed.add(node);
      },
    });
    check(lbl, patternFullyConsumed(id, prop => claimed.has(prop)), expected);
  });
}

for (const [source, unused, positions, reused] of [
  ['const [{ [(effect(), "of")]: of, from }] = [Array];', true, 1, 0],
  ['const [{ [(effect(), "of")]: of, from }, { at, length }] = [Array, unknown];', true, 2, 1],
  ['for (const e of [Array]) { const [{ [(effect(), "of")]: of, from }] = [e]; }', true, 1, 0],
  ['for (const e of [Array]) { for (const [{ [(effect(), "of")]: of, from }] = [e]; yes;) use(of); }', false, 1, 1],
  ['for (const e of [Array]) { const [{ [(effect(), "of")]: of, fromAsync: from }, { at, length }] = [e, unknown]; }', true, 2, 1],
  ['for (const e of [Array]) { const [{ [(effect(), "of")]: of, isArray }] = [e]; }', false, 1, 1],
  ['for (const e of [Array]) { const [{ [(effect(), "of")]: of, from, ...rest }] = [e]; }', false, 1, 1],
]) runBoth('array static capture/unused receiver keeps native coercion', source, (parser, program, label) => {
  const host = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
  const prop = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property', item => item.node.value?.name === 'of');
  const original = JSON.stringify(host.node);
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const plan = planRetainedObjectCapture({
    pattern: host.node.id,
    init: host.node.init,
    prop: prop.node,
    hostPath: host,
    adapter,
    kind: 'static',
    entry: 'actual/array/of',
    resolveStaticProp: resolvePolyfillableStaticProp,
    resolvePure: meta => ['of', 'from', 'fromAsync'].includes(meta.key)
      ? { kind: 'static', entry: `actual/array/${ meta.key }`, hintName: meta.key } : null,
    meta: { kind: 'property', object: 'Array', key: 'of', placement: 'static' },
  });
  checkTruthy(`${ label } admits an ordered native capture`, !!plan?.arrayCapture);
  const capture = plan.arrayCapture;
  check(`${ label } retains every native iterator position`, capture.elements.length, positions);
  check(`${ label } stores a receiver only for remaining reads`, !!capture.elements[0].receiverUnused, unused);
  let minted = 0;
  const rendered = renderArrayWrapperCapture(capture, { mintRef: () => `held${ ++minted }` });
  const [first] = rendered.capture.id.elements;
  check(`${ label } keeps the coercion or reusable receiver slot`, first?.type ?? null, unused ? 'ObjectPattern' : null);
  if (unused) {
    check(`${ label } retains an empty native pattern`, first.properties.length, 0);
    check(`${ label } first position has no storage`, rendered.elements[0].ref, null);
    check(`${ label } first position has no forwarding declarator`, rendered.elements[0].declarator, null);
  }
  check(`${ label } only required receiver snapshots mint bindings`, minted, positions - Number(unused) - reused);
  check(`${ label } original host unchanged`, JSON.stringify(host.node), original);
});

for (const [name, source, accepted] of [
  ['closed keyed alias', 'const row = [[], 0]; const { w: [{ at: method }, tail] } = { w: row };', true],
  ['defaulted claim', 'const row = [[], 0]; const { w: [{ at: method = fallback }, tail] } = { w: row };', false],
  ['computed claim', 'const row = [[], 0]; const { w: [{ [key]: method }, tail] } = { w: row };', false],
  ['third slot', 'const row = [[], 0, 1]; const { w: [{ at: method }, tail, third] } = { w: row };', false],
  ['pattern sibling', 'const row = [[], 0]; const { w: [{ at: method }, tail], other } = { w: row };', false],
  ['source sibling', 'const row = [[], 0]; const { w: [{ at: method }, tail] } = { w: row, other: 1 };', false],
  ['prototype setter source', 'const row = [[], 0]; const { __proto__: [{ at: method }, tail] } = { __proto__: row };', false],
  ['multi declarator', 'const row = [[], 0], { w: [{ at: method }, tail] } = { w: row };', false],
  ['export', 'const row = [[], 0]; export const { w: [{ at: method }, tail] } = { w: row };', false],
]) runBoth(`array plan/interleaved instance yield/${ name }`, source, (parser, program, label) => {
  const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ObjectPattern');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const plan = buildNestedDestructurePlan({
    arrayPath,
    adapter,
    resolvePure: meta => meta.key === 'at'
      ? { kind: 'instance', entry: 'instance/at', hintName: 'at' } : null,
  });
  check(`${ label }/closed route`, !!plan?.array.interleavedIterator, accepted);
  if (!accepted) return;
  const imports = [];
  let minted = 0;
  const output = renderArrayDestructurePlan(plan, {
    kind: 'const',
    embed: node => node,
    retain: node => node,
    injectImport(entry) { imports.push(entry); return entry.replaceAll('/', '$'); },
    read: (extraction, receiver) => callExpression(identifier('readAt'), [receiver]),
    mintRef: () => `held${ ++minted }`,
  });
  const [iterator, first, claim, tail] = output.map(statement => statement.declarations[0]);
  checkDeep(`${ label }/control imports`, imports, ['get-iterator', 'iterator/map']);
  check(`${ label }/one mapped source`, iterator.init.callee.name, 'iterator$map');
  check(`${ label }/mapper materializes the claimed read`, iterator.init.arguments[1].body.consequent.properties[0].kind, 'init');
  check(`${ label }/first step precedes claim binding`, first.init.callee.object.name, iterator.id.name);
  check(`${ label }/first step owns its reference node`, first.init.callee.object === iterator.id, false);
  check(`${ label }/original claim pattern owns binding`, claim.id, arrayPath.node.id.properties[0].value.elements[0]);
  check(`${ label }/tail continues the same iterator`, tail.init.name, iterator.id.name);
  check(`${ label }/tail owns its reference node`, tail.init === iterator.id || tail.init === first.init.callee.object, false);
});

// Host planners run before property metadata exists. Recover iterator provenance
// through the scoped key canon, while a user key or shadow stays unclaimed.
for (const [name, prefix, pattern, suffix, expected] of [
  ['imported key', 'import iteratorKey from "@core-js/pure/actual/symbol/iterator";', '[iteratorKey]', '', true],
  ['required key', 'const iteratorKey = require("@core-js/pure/actual/symbol/iterator");', '[iteratorKey]', '', true],
  ['bare symbol', '', '[Symbol.iterator]', '', true],
  ['bound symbol', 'const iteratorKey = Symbol.iterator;', '[iteratorKey]', '', true],
  ['computed user key', 'const iteratorKey = "custom";', '[iteratorKey]', '', false],
  ['other symbol', '', '[Symbol.toStringTag]', '', false],
  ['string data key', '', '["Symbol.iterator"]', '', false],
  ['shadowed imported key', 'import iteratorKey from "@core-js/pure/actual/symbol/iterator"; function read(iteratorKey) {', '[iteratorKey]', '}', false],
  ['shadowed Symbol', 'function read(Symbol) {', '[Symbol.iterator]', '}', false],
  ['shadowed require', 'function read(require) { const iteratorKey = require("@core-js/pure/actual/symbol/iterator");', '[iteratorKey]', '}', false],
  ['reassigned key', 'let iteratorKey = Symbol.iterator; iteratorKey = "custom";', '[iteratorKey]', '', false],
]) runBoth(
  `sentinel/meta-free iterator/${ name }`,
  `${ prefix } const { ${ pattern }: _unused } = source; const method = _getIteratorMethod(source); ${ suffix }`,
  (parser, program, label) => {
    const type = parser.name === 'babel' ? 'ObjectProperty' : 'Property';
    const path = parser.pickPath(program, type);
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    const injector = injectorFor({
      generated: ['_unused'],
      adopted: ['_unused'],
      pureImports: { _getIteratorMethod: { entry: 'get-iterator-method' } },
    });
    check(label, sentinelAlreadyProcessed(path, { node: path.node, meta: null, injector, adapter }), expected);
    check(
      `${ label }/missing sibling`,
      sentinelAlreadyProcessed(path, {
        node: path.node,
        meta: null,
        adapter,
        injector: injectorFor({ generated: ['_unused'], adopted: ['_unused'] }),
      }),
      false,
    );
  },
);

// Prior output can come from another flavor, outside this pass's import registry.
// Recognition still needs a runtime binding for the same key, in the same scope.
// The type-only negative deliberately uses an erased binding, which TypeScript rejects.
for (const [name, prefix, params, key, expression, expected, packages] of [
  ['actual iterator', 'import method from "@core-js/pure/actual/get-iterator-method";', '', '[Symbol.iterator]', 'method(globalThis)', true],
  ['full iterator', 'import method from "@core-js/pure/full/get-iterator-method";', '', '[Symbol.iterator]', 'method(globalThis)', true],
  ['named default', 'import {default as method} from "@core-js/pure/full/get-iterator-method";', '', '[Symbol.iterator]', 'method(globalThis)', true],
  ['required iterator', 'const method=require("@core-js/pure/stable/get-iterator-method");', '', '[Symbol.iterator]', 'method(globalThis)', true],
  ['aliased package', 'import method from "@vendor/pure/features/get-iterator-method";', '', '[Symbol.iterator]', 'method(globalThis)', true, ['@vendor/pure']],
  ['unconfigured package', 'import method from "@vendor/pure/features/get-iterator-method";', '', '[Symbol.iterator]', 'method(globalThis)', false],
  ['static', 'import method from "@core-js/pure/es/array/from";', '', 'from', 'method', true],
  ['namespace', 'import method from "@core-js/pure/full/array/from";', '', 'Array', 'method', true],
  ['realm', 'import method from "@core-js/pure/actual/array/from";', '', 'window', 'method', true],
  ['wrong key', 'import method from "@core-js/pure/full/array/from";', '', 'of', 'method', false],
  ['uncalled iterator', 'import method from "@core-js/pure/full/get-iterator-method";', '', '[Symbol.iterator]', 'method', false],
  ['shadow', 'import method from "@core-js/pure/full/get-iterator-method";', 'method', '[Symbol.iterator]', 'method(globalThis)', false],
  ['reassigned', 'let method=require("@core-js/pure/actual/get-iterator-method");method=custom;', '', '[Symbol.iterator]', 'method(globalThis)', false],
  [
    'type only',
    '// @ts-expect-error a type-only import read as a value, beside a symbol key tsc cannot index globalThis by, is the shape under test\n'
    + 'import type method from "@core-js/pure/full/get-iterator-method";',
    '',
    '[Symbol.iterator]',
    'method(globalThis)',
    false,
  ],
]) runBoth(
  `sentinel/source import/${ name }`,
  `${ prefix } function read(${ params }){const{${ key }:_unused}=globalThis;return ${ expression };}`,
  (parser, program, label) => {
    const type = parser.name === 'babel' ? 'ObjectProperty' : 'Property';
    const path = parser.pickPath(program, type, item => item.node.value?.name === '_unused');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    const original = JSON.stringify(program.node);
    check(
      label,
      sentinelAlreadyProcessed(path, {
        node: path.node,
        meta: null,
        adapter,
        injector: { ...injectorFor({ generated: ['_unused'], adopted: ['_unused'] }), packages },
      }),
      expected,
    );
    check(`${ label }/read only`, JSON.stringify(program.node), original);
  },
);

// The extraction can be the terminal value rather than an intermediate declaration.
// Import aliases still name the same entry; a local shadow or live pattern binding does not.
const iteratorHelperImport = 'import readIterator from "@core-js/pure/actual/get-iterator-method";';
for (const [name, prefix, params, terminal, expected, parameter = false, readable = false] of [
  ['return', iteratorHelperImport, 'extra', 'return readIterator(globalThis);', true],
  ['throw', iteratorHelperImport, 'extra', 'throw readIterator(globalThis);', true],
  ['required alias', 'const readIterator=require("@core-js/pure/actual/get-iterator-method");', 'extra', 'return readIterator(globalThis);', true],
  ['parameter return', iteratorHelperImport, '', 'return readIterator(globalThis);', true, true],
  ['parameter body shadow', iteratorHelperImport, '', 'var readIterator=custom;return readIterator(globalThis);', false, true],
  ['helper shadow', iteratorHelperImport, 'extra,readIterator', 'return readIterator(globalThis);', false],
  ['helper shadow declaration', iteratorHelperImport, 'extra,readIterator', 'const held=readIterator(globalThis);return held;', false],
  ['written require', 'let readIterator=require("@core-js/pure/actual/get-iterator-method");readIterator=custom;', 'extra', 'return readIterator(globalThis);', false],
  ['helper value return', iteratorHelperImport, 'extra', 'return readIterator;', false],
  ['helper value throw', iteratorHelperImport, 'extra', 'throw readIterator;', false],
  ['helper value declaration', iteratorHelperImport, 'extra', 'const held=readIterator;return held;', false],
  // The injector can know a staged import before the native scope registers it.
  ['staged helper', '', 'extra', 'return readIterator(globalThis);', true],
  ['no helper', '', 'extra', 'return 7;', false],
  ['ordinary call', '', 'extra', 'return custom(globalThis);', false],
  ['empty return', '', 'extra', 'return;', false],
  ['ordinary throw', '', 'extra', 'throw 7;', false],
  ['nested helper', iteratorHelperImport, 'extra', 'function nested(){return readIterator(globalThis)}return nested;', false],
  ['live sentinel', iteratorHelperImport, 'extra', 'return[_unused,readIterator(globalThis)];', false, false, true],
]) runBoth(
  `sentinel/terminal sibling/${ name }`,
  `${ prefix } function read(${ parameter ? '{[Symbol.iterator]:_unused}=globalThis' : params }){`
    + `${ parameter ? '' : 'const{w:{[Symbol.iterator]:_unused}}={...extra,w:globalThis};' }${ terminal }}`,
  (parser, program, label) => {
    const type = parser.name === 'babel' ? 'ObjectProperty' : 'Property';
    const path = parser.pickPath(program, type, item => item.node.value?.name === '_unused');
    const original = JSON.stringify(program.node);
    const { restSentinelNames } = collectFileCensus(program.node, [restSentinelNamesReducer()]);
    check(`${ label }/read census`, restSentinelNames.has('_unused'), !readable);
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    const injector = injectorFor({
      generated: [...restSentinelNames],
      adopted: [...restSentinelNames],
      pureImports: { readIterator: { entry: 'get-iterator-method' } },
    });
    for (const meta of [null, { symbolSourced: true, key: 'Symbol.iterator' }]) {
      check(
        `${ label }/${ meta ? 'metadata' : 'host preflight' }`,
        sentinelAlreadyProcessed(path, {
          node: path.node,
          meta,
          injector,
          adapter,
        }),
        expected,
      );
    }
    check(`${ label }/question leaves source intact`, JSON.stringify(program.node), original);
  },
);

// An explicit expression read is the same extraction sibling as an init or terminal value.
// Suspension and unary operators keep their argument; a lookup helper value is not its call.
for (const [name, kind, expression, expected, params = 'extra', readable = false] of [
  ['effect', 'function', 'readIterator(globalThis);', true],
  ['void call', 'function', 'void readIterator(globalThis);', true],
  ['await call', 'async function', 'await readIterator(globalThis);', true],
  ['yield call', 'function*', 'yield readIterator(globalThis);', true],
  ['sequence call', 'function', '0,readIterator(globalThis);', true],
  ['assigned call', 'function', 'held=readIterator(globalThis);', true],
  ['conditional call', 'function', 'flag?readIterator(globalThis):other;', true],
  ['binary call', 'function', 'readIterator(globalThis)===other;', true],
  ['helper value', 'function', 'readIterator;', false],
  ['void helper value', 'function', 'void readIterator;', false],
  ['await helper value', 'async function', 'await readIterator;', false],
  ['yield helper value', 'function*', 'yield readIterator;', false],
  ['empty yield', 'function*', 'yield;', false],
  ['ordinary call', 'function', 'custom(globalThis);', false],
  ['uninvoked helper', 'function', '(()=>readIterator(globalThis));', false],
  ['shadowed helper', 'function', 'readIterator(globalThis);', false, 'extra,readIterator'],
  ['live sentinel', 'function', 'readIterator(globalThis);use(_unused);', false, 'extra', true],
]) runBoth(
  `sentinel/expression sibling/${ name }`,
  `${ iteratorHelperImport } ${ kind } read(${ params }){const{w:{[Symbol.iterator]:_unused}}={...extra,w:globalThis};${ expression }}`,
  (parser, program, label) => {
    const type = parser.name === 'babel' ? 'ObjectProperty' : 'Property';
    const path = parser.pickPath(program, type, item => item.node.value?.name === '_unused');
    const original = JSON.stringify(program.node);
    const { restSentinelNames } = collectFileCensus(program.node, [restSentinelNamesReducer()]);
    check(`${ label }/read census`, restSentinelNames.has('_unused'), !readable);
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    const injector = injectorFor({
      generated: [...restSentinelNames],
      adopted: [...restSentinelNames],
      pureImports: { readIterator: { entry: 'get-iterator-method' } },
    });
    for (const meta of [null, { symbolSourced: true, key: 'Symbol.iterator' }]) {
      check(
        `${ label }/${ meta ? 'metadata' : 'host preflight' }`,
        sentinelAlreadyProcessed(path, {
          node: path.node,
          meta,
          injector,
          adapter,
        }),
        expected,
      );
    }
    check(`${ label }/source intact`, JSON.stringify(program.node), original);
  },
);

for (const [kind, expression] of [
  ['function', 'readFrom;'],
  ['function', 'void readFrom;'],
  ['async function', 'await readFrom;'],
  ['function*', 'yield readFrom;'],
]) runBoth(
  `sentinel/expression static value/${ expression }`,
  `import readFrom from "@core-js/pure/actual/array/from";${ kind } read(){const{from:_unused}=source;${ expression }}`,
  (parser, program, label) => {
    const type = parser.name === 'babel' ? 'ObjectProperty' : 'Property';
    const path = parser.pickPath(program, type);
    check(
      label,
      sentinelAlreadyProcessed(path, {
        node: path.node,
        meta: { key: 'from' },
        injector: injectorFor({ generated: ['_unused'], adopted: ['_unused'], pureImports: { readFrom: { entry: 'actual/array/from' } } }),
      }),
      true,
    );
  },
);

// A direct export reads its declared leaves outside the file, even with no local reference.
// Exporting a function or class leaves that declaration's local patterns private.
for (const [name, source, unread] of [
  ['exported factory value', 'export const{at:_unused}=[];export const held=dispatch;', false],
  ['exported factory call', 'export const{at:_unused}=[];export const held=dispatch([]);', false],
  ['exported static value', 'export const{from:_unused}=Array;export const held=method;', false],
  ['nested exported leaf', 'export let{w:{at:_unused}}={w:[]};', false],
  ['export specifier', 'const{at:_unused}=[];export{_unused};', false],
  ['foreign re-export', 'const{at:_unused}=[];const held=dispatch([]);export{_unused}from"external";', true],
  ['type-only export', 'const{at:_unused}=[];const held=dispatch([]);export type{_unused};', true],
  ['type-only specifier', 'const{at:_unused}=[];const held=dispatch([]);export{type _unused};', true],
  ['exported key is not its binding', 'const{at:_unused}=[];const held=dispatch([]);export const{_unused:published}={_unused:1};', true],
  ['exported function local', 'export function read(){const{at:_unused}=[];return dispatch([]);}', true],
  ['exported class local', 'export class Read{method(){const{at:_unused}=[];return dispatch([]);}}', true],
]) runBoth(
  `sentinel/export reader/${ name }`,
  `import dispatch from "@core-js/pure/actual/instance/at";import method from "@core-js/pure/actual/array/from";${ source }`,
  (parser, program, label) => {
    const type = parser.name === 'babel' ? 'ObjectProperty' : 'Property';
    const path = parser.pickPath(program, type, item => item.node.value?.name === '_unused');
    const original = JSON.stringify(program.node);
    const { restSentinelNames } = collectFileCensus(program.node, [restSentinelNamesReducer()]);
    check(`${ label }/external read census`, restSentinelNames.has('_unused'), unread);
    if (unread) {
      const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
      check(
        `${ label }/private extraction remains adopted`,
        sentinelAlreadyProcessed(path, {
          node: path.node,
          meta: { key: 'at' },
          adapter,
          injector: injectorFor({
            generated: [...restSentinelNames],
            adopted: [...restSentinelNames],
            pureImports: { dispatch: { entry: 'instance/at' } },
          }),
        }),
        true,
      );
    }
    check(`${ label }/source intact`, JSON.stringify(program.node), original);
  },
);

// A moved or foreign callee without source identity cannot borrow the sentinel's scope.
runBoth(
  'sentinel/terminal source path',
  'import readIterator from "@core-js/pure/actual/get-iterator-method";function read({[Symbol.iterator]:_unused}=globalThis){return readIterator(globalThis);}',
  (parser, program, label) => {
    const type = parser.name === 'babel' ? 'ObjectProperty' : 'Property';
    const path = parser.pickPath(program, type);
    const injector = injectorFor({ generated: ['_unused'], adopted: ['_unused'], pureImports: { readIterator: { entry: 'get-iterator-method' } } });
    const meta = { symbolSourced: true, key: 'Symbol.iterator' };
    check(`${ label }/source callee`, sentinelAlreadyProcessed(path, { node: path.node, meta, injector }), true);
    const { callee } = parser.pickPath(program, 'CallExpression').node;
    delete callee.start;
    delete callee.end;
    check(`${ label }/absent callee span`, sentinelAlreadyProcessed(path, { node: path.node, meta, injector }), false);
  },
);

// Unlike the iterator lookup helper, a static import itself is the extracted slot value.
for (const terminal of ['return readFrom;', 'throw readFrom;']) runBoth(
  'sentinel/terminal static value',
  `import readFrom from "@core-js/pure/actual/array/from";function read(){const{from:_unused}=source;${ terminal }}`,
  (parser, program, label) => {
    const type = parser.name === 'babel' ? 'ObjectProperty' : 'Property';
    const path = parser.pickPath(program, type);
    check(
      `${ label }/${ terminal }`,
      sentinelAlreadyProcessed(path, {
        node: path.node,
        meta: { key: 'from' },
        injector: injectorFor({ generated: ['_unused'], adopted: ['_unused'], pureImports: { readFrom: { entry: 'actual/array/from' } } }),
      }),
      true,
    );
  },
);

// A slot default remains inside native iteration while its object pattern captures the
// selected receiver. A method's own default still belongs to the guarded leaf route.
for (const [name, source, names, positions] of [
  ['declaration', 'const [{ at } = fallback()] = source;', ['at'], [[0]]],
  ['assignment', 'let at; ([{ at } = fallback()] = source);', ['at'], [[0]]],
  ['nested array', 'const [[{ at } = fallback()]] = source;', ['at'], [[0, 0]]],
  ['preceding claim waits for default', 'const [{ at: first }, { at: second } = fallback()] = source;', ['second'], [[1]]],
  ['later default remains a reader', 'const [{ at } = fallback(), tail = effect()] = source;', [], []],
  ['leaf default remains guarded', 'const [{ at = fallback() } = sourceDefault()] = source;', [], []],
]) runBoth(`array plan/native slot default/${ name }`, source, (parser, program, label) => {
  const path = parser.pickPath(program, source.startsWith('let') ? 'AssignmentExpression' : 'VariableDeclarator');
  const original = JSON.stringify(path.node);
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)();
  const plan = buildNestedDestructurePlan({
    arrayPath: path,
    adapter,
    resolvePure: meta => meta.key === 'at' ? { kind: 'instance', entry: 'actual/instance/at', hintName: 'at' } : null,
  });
  checkDeep(`${ label } reads`, plan?.extractions.map(item => item.localName) ?? [], names);
  checkDeep(`${ label } positions`, plan?.array.capture.elements.map(item => item.path) ?? [], positions);
  if (names.length && plan) {
    const captured = plan.array.capture.elements.at(-1);
    check(`${ label } carries source default`, captured.defaultValue?.type, 'CallExpression');
    let next = 0;
    const rendered = renderArrayWrapperCapture(plan.array.capture, { mintRef: () => `slot${ next++ }` });
    let target = rendered.capture.id;
    for (const index of positions.at(-1)) target = target.elements[index];
    check(`${ label } captures the defaulted binding`, target.type, 'AssignmentPattern');
    check(`${ label } preserves default identity`, target.right, captured.defaultValue);
    check(`${ label } renames only the object pattern`, target.left.type, 'Identifier');
  }
  check(`${ label } source unchanged`, JSON.stringify(path.node), original);
});

runBoth(
  'array plan/native receiver default beside an instance claim',
  'const [{ from } = Array, { at }] = [undefined, [7, 8]];',
  (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'VariableDeclarator');
    const original = JSON.stringify(arrayPath.node);
    const adapter = parser.name === 'babel' ? createBabelAdapter() : createEstreeAdapter();
    const plan = buildNestedDestructurePlan({
      arrayPath,
      adapter,
      resolvePure: meta => meta.key === 'from' ? { kind: 'static', entry: 'actual/array/from', hintName: 'from' }
        : meta.key === 'at' ? { kind: 'instance', entry: 'actual/array/instance/at', hintName: 'at' } : null,
    });
    checkDeep(`${ label } independent instance claim`, plan?.extractions.map(item => item.localName), ['at']);
    check(`${ label } default stays native`, plan?.array.elements[0].kind, 'verbatim');
    check(`${ label } query keeps the source`, JSON.stringify(arrayPath.node), original);
  },
);

// Verbatim leaves read the canonical positional receiver, never a host-embedded copy.
for (const assignment of [false, true]) for (const key of ['"a-b"', '0']) {
  const pattern = `[{ ${ key }: { at: method, kept: {} } }]`;
  const source = `const ${ pattern } = rows;`;
  runBoth(`array plan/canonical verbatim/${ assignment }/${ key }`, source, (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'VariableDeclarator');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    const plan = buildNestedDestructurePlan({
      arrayPath,
      adapter,
      resolvePure: meta => meta.key === 'at' ? { kind: 'instance', entry: 'instance/at', hintName: 'at' } : null,
    });
    check(`${ label }/positional plan`, !!plan?.array.positional, true);
    let minted = 0;
    const readers = [];
    // The same canonical receiver feeds either statement form at the render boundary.
    const output = renderArrayDestructurePlan({ ...plan, array: { ...plan.array, assignment } }, {
      kind: 'const',
      retain: hostSlot,
      init: arrayPath.node.init,
      embed(node) {
        check(`${ label }/generated receiver bypasses embedding`, node.type === 'MemberExpression' && node.property.type === 'Literal', false);
        return hostSlot(node);
      },
      read(extraction, receiver) {
        readers.push(receiver);
        return callExpression(identifier('readAt'), [receiver]);
      },
      mintRef: () => `held${ ++minted }`,
    });
    const last = output.at(-1);
    const receiver = assignment ? last.expression.right : last.declarations[0].init;
    check(`${ label }/independent residual identity`, readers.includes(receiver), false);
    const memo = output.find(node => node.type === 'VariableDeclaration' && node.declarations[0].init?.type === 'MemberExpression')?.declarations[0];
    check(`${ label }/shared hop name`, receiver.name, memo?.id.name);
    check(`${ label }/extraction reads the same hop`, readers[0].name, receiver.name);
    check(`${ label }/canonical member`, memo?.init.type, 'MemberExpression');
    check(`${ label }/canonical key`, memo?.init.property.type, 'Literal');
    check(`${ label }/key value`, memo?.init.property.value, key === '0' ? 0 : 'a-b');
  });
}

runBoth(
  'live array default cannot reuse its source name',
  'const source = supplied; const [{ at } = fallback()] = [source];',
  (parser, program, label) => {
    const host = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
    const ctx = {
      path: host,
      scope: host.scope,
      adapter: (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' }),
    };
    const capture = planArrayWrapperCapture({ pattern: host.node.id, init: host.node.init, force: true, ctx });
    const [element] = capture.elements;
    checkTruthy(`${ label }/live default recorded`, element.defaultValue);
    check(`${ label }/selected value needs a capture`, reusableArrayCaptureReceiver(capture, element, ctx), null);
    check(
      `${ label }/plain source can still be reused`,
      reusableArrayCaptureReceiver(capture, { ...element, defaultValue: null }, ctx)?.name,
      'source',
    );
    const rendered = renderArrayWrapperCapture(capture, { mintRef: () => 'saved' });
    check(`${ label }/default remains in position`, rendered.capture.id.elements[0].type, 'AssignmentPattern');
    check(`${ label }/default value identity`, rendered.capture.id.elements[0].right, element.defaultValue.right);
    check(`${ label }/declaration reads captured choice`, rendered.elements[0].declarator.init.name, 'saved');
  },
);

// The computed constructor is reached through a live realm slot. Its imported static
// must bind only after the key, even if that key reads the binding or throws.
for (const [label, key, ordered] of [['computed', "(effect(), 'Promise')", true], ['plain', "'Promise'", false]]) {
  runBoth(`realm constructor key/${ label }`, `const { globalThis: { [${ key }]: { resolve } }, spare } = globalThis;`, (parser, program, name) => {
    const path = parser.pickPath(program, 'VariableDeclarator');
    const adapter = parser.name === 'babel' ? createBabelAdapter({ method: 'usage-pure' }) : createEstreeAdapter({ method: 'usage-pure' });
    const before = JSON.stringify(path.node);
    const plan = buildNestedDestructurePlan({
      declarator: path.node,
      path,
      scope: path.scope,
      adapter,
      resolvePure: meta => meta.key === 'resolve' ? { kind: 'static', entry: 'promise/resolve', hintName: 'resolve' } : null,
      resolveGlobalPolyfill: keyName => keyName === 'globalThis' ? { entry: 'global-this', hintName: 'globalThis' } : null,
    });
    check(`${ name } ordered`, !!plan?.orderedRealmKeys, ordered);
    if (ordered) check(`${ name } backed receiver`, plan?.orderedRealmKeys?.get(path.node.id.properties[0]), 'globalThis');
    check(`${ name } source retained`, JSON.stringify(path.node), before);
  });
}

// A whole array plan can keep native residuals in one declaration, including for-init.
// A standalone leaf still needs a statement slot; it cannot claim that capability itself.
for (const key of ['at', "['at']", '[K]']) for (const loop of [false, true]) {
  const head = `const [{ ${ key }: method, length }] = rows`;
  const source = `const K = 'at'; ${ loop ? `for (${ head };;) use(method, length);` : `${ head };` }`;
  runBoth(`folded positional keys/${ key }/${ loop }`, source, (parser, program, label) => {
    const arrayPath = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ArrayPattern');
    const [prop] = arrayPath.get('id').get('elements')[0].get('properties');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    check(`${ label } standalone residual needs a statement slot`, !!resolvePositionalElementSlot(prop, adapter), !loop);
    const plan = buildNestedDestructurePlan({
      arrayPath,
      adapter,
      resolvePure: meta => meta.key === 'at' ? { kind: 'instance', entry: 'instance/at', hintName: 'at' } : null,
    });
    checkTruthy(`${ label } whole host captures the element`, plan?.array.positional);
    check(`${ label } whole host keeps its declaration slot`, !!plan?.array.inDeclaration, loop);
    check(`${ label } one claim`, plan?.extractions.length, 1);
    check(`${ label } native sibling stays in order`, plan?.array.elements[0].children[1].prop.key.name, 'length');
  });
}
for (const key of ['0', "'a-b'", '[K]']) {
  runBoth(`nested receiver key spelling/${ key }`, `const K = 'a-b'; const { ${ key }: { at } } = source;`, (parser, program, label) => {
    const [prop] = parser.pickPath(program, 'ObjectPattern', item => item.node.properties[0]?.key.name === 'at').get('properties');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    const chain = resolveNestedReceiverChain(prop, { adapter });
    checkDeep(`${ label } string key remains renderable`, chain?.keys, [key === '0' ? '0' : 'a-b']);
  });
}

for (const [key, expected] of [
  ['row', ['row']],
  ['0', ['0']],
  ["['a-b']", ['a-b']],
  ["['Symbol.iterator']", ['Symbol.iterator']],
  ['[Symbol.iterator]', undefined],
  ['[unknown]', undefined],
]) runBoth(`structural nested receiver/${ key }`, `const { ${ key }: { at } } = source;`, (parser, program, label) => {
  const [prop] = parser.pickPath(program, 'ObjectPattern', item => item.node.properties[0]?.key.name === 'at').get('properties');
  checkDeep(`${ label } needs no scope for a spelled key`, resolveNestedReceiverChain(prop)?.keys, expected);
});

// A cached declaration plan is independent of which of its claims asks first.
// Namespace exports cannot split a rest-bearing host into private declarations.
for (const rest of [false, true]) for (const namespace of [false, true]) for (const first of [0, 1, 2]) {
  const declaration = `export const { Array: { from }, ${ rest ? '...rest' : 'console' } } = globalThis;`;
  const source = namespace ? `namespace NS { ${ declaration } }` : declaration;
  runBoth(`cached plan/host boundary/${ rest }/${ namespace }/${ first }`, source, (parser, program, label) => {
    const host = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ObjectPattern');
    const prop = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property', item => item.node.key?.name === 'from');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    const paths = [host, prop, prop.get('key')];
    const before = JSON.stringify(host.node);
    let resolutions = 0;
    const options = {
      declarator: host.node,
      scope: host.scope,
      adapter,
      resolvePure(meta) {
        resolutions++;
        return meta.object === 'Array' && meta.key === 'from'
          ? { kind: 'static', entry: 'actual/array/from', hintName: 'from' } : null;
      },
      resolveGlobalPolyfill: name => name === 'globalThis' ? { entry: 'actual/global-this', hintName: name } : null,
    };
    const initial = buildNestedDestructurePlan({ ...options, path: paths[first] });
    const initialResolutions = resolutions;
    check(`${ label } first answer`, !!initial, !namespace || !rest);
    for (const path of paths) {
      check(`${ label } same cached answer`, buildNestedDestructurePlan({ ...options, path }), initial);
      check(`${ label } no repeated resolution`, resolutions, initialResolutions);
    }
    check(`${ label } source unchanged`, JSON.stringify(host.node), before);
  });
}

finish();
