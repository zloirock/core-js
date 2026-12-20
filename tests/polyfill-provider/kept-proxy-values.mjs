// A kept write preserves its stored value; a sequence keeps effects outside its chosen tail.
// Source proofs and rewritten binding facts are independent inputs to the same decisions.
import {
  isPureNavReceiver,
  keptWriteRidesValue,
  navHopChain,
  peelDeadChainMarker,
  runSwallowsStoreProbe,
} from '../../packages/core-js-polyfill-provider/detect-usage/resolve.js';
import { renderSubstitutedSequenceReceiver } from '../../packages/core-js-polyfill-provider/render.js';
import { planKeptSequenceReceiver } from '../../packages/core-js-polyfill-provider/detect-usage/members.js';
import { pathOfNode, peelNestedSequenceExpressions, unwrapRuntimeExpr } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { createChecker } from './harness.mjs';

const { check, checkDeep, runBoth, finish } = createChecker('kept-proxy-values');

function resolvePure({ name }) {
  return ['globalThis', 'self', 'Array'].includes(name) ? { entry: name, hintName: name } : null;
}

for (const [expression, blocks] of [
  ['(held = globalThis).window.item', false],
  ['(held = globalThis.window).window.item', true],
  ['(held = globalThis.self).window.item', false],
  ['(held = (effect(), globalThis.window)).window.item', true],
  ['(held = other = globalThis.window).window.item', true],
  ['(held = make()).window.item', true],
  ['(held = globalThis.window).self.item', false],
  ['(held = globalThis[(effect(), "window")]).window.item', true],
  ['(held = globalThis.custom).window.item', false],
  ['(effect(), held = globalThis.window).window.item', true],
]) runBoth(`raw store/${ expression }`, `let held, other; const result = ${ expression };`, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'result');
  const node = unwrapRuntimeExpr(path.node.init);
  const before = JSON.stringify(node);
  check(`${ label }/blocks`, runSwallowsStoreProbe(node, resolvePure), blocks);
  check(`${ label }/repeated query`, runSwallowsStoreProbe(node, resolvePure), blocks);
  check(`${ label }/source unchanged`, JSON.stringify(node), before);
});

for (const expression of [
  '(held = globalThis.self).window.item',
  '(held = globalThis.self).self.item',
  '(held = other = globalThis["self"]).window.item',
  '(held = globalThis.window).self.item',
  '(effect(), held = globalThis.window).self.item',
  '(effect(), (otherEffect(), held = globalThis.window)).self.item',
  '(holder.value = globalThis.window).self.item',
  '(held = other = globalThis.window)["self"].item',
]) runBoth(`excluded stored hop/${ expression }`, `let held, other; const result = ${ expression };`, (parser, program, label) => {
  const node = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'result').node.init;
  const before = JSON.stringify(node);
  function excluded(meta) { return meta.name === 'self' ? null : resolvePure(meta); }
  check(`${ label }/source read survives exclusion`, runSwallowsStoreProbe(node, excluded), true);
  check(`${ label }/available hop still folds`, runSwallowsStoreProbe(node, resolvePure), false);
  check(`${ label }/query leaves source intact`, JSON.stringify(node), before);
});

for (const [expression, rides] of [
  ['held = globalThis', true],
  ['held = window', true],
  ['held = _realm', true],
  ['held = _unknown', false],
  ['held = alias', false],
  ['held = globalThis.self', true],
  ['held = globalThis.window', false],
  ['held = globalThis["window"]', true],
  ['held = globalThis?.self', false],
  ['held = (effect(), globalThis)', false],
  ['held = (effect(), globalThis.self)', false],
  ['held = (flag ? globalThis : self)', true],
  ['held = (effect() ? globalThis : self)', false],
  ['holder.slot = globalThis', false],
]) runBoth(`retained store/${ expression }`, `let held; const result = ${ expression };`, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'result');
  const node = unwrapRuntimeExpr(path.node.init);
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const before = JSON.stringify(node);
  const ctx = { adapter, resolvePure, isSubstituted: name => name === '_realm' };
  check(`${ label }/rides`, keptWriteRidesValue(node, ctx), rides);
  check(`${ label }/repeated query`, keptWriteRidesValue(node, ctx), rides);
  check(
    `${ label }/no inferred generated name`,
    keptWriteRidesValue(node, { adapter, resolvePure }),
    expression === 'held = _realm' ? false : rides,
  );
  check(`${ label }/source unchanged`, JSON.stringify(node), before);
});

runBoth('substituted binding lifetime', 'let held; const result = held = _realm;', (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'result');
  const node = path.node.init;
  let substituted = false;
  const ctx = { resolvePure, isSubstituted: () => substituted };
  check(`${ label }/before substitution`, keptWriteRidesValue(node, ctx), false);
  substituted = true;
  check(`${ label }/after substitution`, keptWriteRidesValue(node, ctx), true);
  substituted = false;
  check(`${ label }/after retirement`, keptWriteRidesValue(node, ctx), false);
});

runBoth('wrapped navigation root', 'const result = realm.self;', (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator');
  const node = path.node.init;
  check(`${ label }/plain source`, navHopChain(node).wrapped, false);
  const wrapped = { ...node, object: { type: 'ParenthesizedExpression', expression: node.object } };
  check(`${ label }/wrapped source`, navHopChain(wrapped).wrapped, true);
  check(`${ label }/navigation still admitted`, isPureNavReceiver(wrapped), true);
});

runBoth('navigation checks each member once', 'const result = realm.self.Array;', (parser, program, label) => {
  const node = parser.pickPath(program, 'VariableDeclarator').node.init;
  const reads = [];
  const adapter = {
    nativeRealmRead(member) {
      reads.push(member);
      return false;
    },
  };
  checkDeep(`${ label }/keys`, navHopChain(node, { aliasCtx: { adapter } }).keys, ['self', 'Array']);
  check(`${ label }/one query per member`, reads.length, 2);
  check(`${ label }/outer to inner`, reads[0] === node && reads[1] === node.object, true);
});

for (const [expression, nav, keys, computed] of [
  ['realm.self', true, ['self'], false],
  ['realm["self"]', true, ['self'], true],
  ['realm[0]', true, ['0'], true],
  ['realm["0"]', true, ['0'], true],
  ['realm[`self`]', true, ['self'], true],
  ['realm[(effect(), "self")]', false, [], false],
  ['realm?.self', false, [], false],
  ['(effect(), realm).self', false, ['self'], false],
  ['this.self', true, ['self'], false],
]) runBoth(`navigation/${ expression }`, `const result = ${ expression };`, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator');
  const node = path.node.init;
  const result = navHopChain(node);
  check(`${ label }/navigation`, isPureNavReceiver(node), nav);
  checkDeep(`${ label }/keys`, result.keys, keys);
  check(`${ label }/computed`, !!result.computed, computed);
});

for (const plugins of [[], ['estree']]) for (const [expression, expected] of [
  ['globalThis?.self', ['self']],
  ['globalThis.self?.Array', ['self', 'Array']],
  ['globalThis.window?.self', []],
  ['globalThis?.self as unknown', ['self']],
  ['globalThis.window?.self as unknown', []],
]) runBoth(`guarded navigation shape/${ plugins[0] ?? 'default' }/${ expression }`, `const result = ${ expression };`, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator').get('init');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const before = JSON.stringify(path.node);
  const guardCtx = { resolvePure, aliasCtx: { adapter, scope: path.scope, path } };
  const chain = path.node.type === 'TSAsExpression' ? path.node.expression : path.node;
  const marked = parser.name === 'oxc' || plugins.includes('estree');
  check(`${ label }/parser shape`, chain.type, marked ? 'ChainExpression' : 'OptionalMemberExpression');
  check(`${ label }/marker with proof`, peelDeadChainMarker(path.node, guardCtx), marked && expected.length ? chain.expression : path.node);
  check(`${ label }/marker without proof`, peelDeadChainMarker(path.node), path.node);
  checkDeep(`${ label }/source hop keys`, navHopChain(path.node, guardCtx).keys, expected);
  check(`${ label }/source untouched`, JSON.stringify(path.node), before);
}, plugins);

for (const [expression, landing, prefix = ''] of [
  ['(first(), (second(), globalThis.self))?.custom', 'self'],
  ['(first(), (second(), globalThis.window))?.custom', null],
  ['(first(), (second(), globalThis.self.window))?.custom', 'self'],
  ['(first(), (second(), realm.self))?.custom', 'realm', 'const realm = globalThis;'],
  ['(first(), (second(), globalThis.self))?.custom', null, 'const globalThis = {};'],
  ['(first(), globalThis.self)?.custom', null],
  ['(first(), (second(), globalThis["self"]))?.custom', null],
  ['(first(), (second(), globalThis.self))?.Array.from([])', null],
]) runBoth(`residual sequence/${ expression }/${ prefix }`, `${ prefix } const result = ${ expression };`, (parser, program, label) => {
  const declaration = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'result');
  const receiver = unwrapRuntimeExpr(declaration.node.init);
  const path = pathOfNode(declaration, receiver);
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const ctx = { aliasCtx: { scope: path.scope, path, adapter }, resolvePure };
  const before = JSON.stringify(receiver);
  const plan = planKeptSequenceReceiver(path, ctx);
  check(`${ label }/landing`, plan?.pure?.entry ?? plan?.root?.name ?? null, landing);
  checkDeep(`${ label }/stable source slot`, planKeptSequenceReceiver(path, ctx)?.keys, plan?.keys);
  if (plan) check(
    `${ label }/only the member tail is replaced`,
    plan.keys.reduce((node, key) => node[key], receiver).type,
    'MemberExpression',
  );
  check(`${ label }/source unchanged`, JSON.stringify(receiver), before);
  if (plan) {
    const tail = plan.keys.reduce((node, key) => node[key], receiver);
    const { object } = tail;
    tail.object = { type: 'ParenthesizedExpression', expression: object };
    check(`${ label }/wrapped tail keeps its own route`, planKeptSequenceReceiver(path, ctx), null);
    tail.object = object;
  }
});

for (const [source, prefix] of [
  ['(0, (missing, base)).x', ['missing']],
  ['(first(), (0, base))?.x', ['CallExpression']],
  ['(ready, (0, base)).x', []],
  ['(ready.x, (0, base))?.x', ['MemberExpression']],
  ['(+ready, (0, base)).x', ['UnaryExpression']],
  ['(0, base)()', null],
  ['(0, base)?.()', null],
  ['(0, base)`tag`', null],
  ['delete (0, base)', null],
  ['typeof (0, base)', null],
]) runBoth(`substituted sequence/${ source }`, `var ready; ${ source };`, (parser, program, label) => {
  const path = parser.pickPath(program, 'Identifier', item => item.node.name === 'base');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const value = { type: 'Identifier', name: 'replacement' };
  const result = renderSubstitutedSequenceReceiver(path, value, { path, scope: path.scope, adapter });
  if (prefix === null) {
    check(`${ label }/original reference boundary`, result.target === path && result.value === value, true);
  } else {
    const parts = peelNestedSequenceExpressions(result.value);
    checkDeep(`${ label }/ordered effects`, parts.prefix.map(node => node.name ?? node.type), prefix);
    check(`${ label }/replacement`, parts.tail === value, true);
  }
});

finish();
