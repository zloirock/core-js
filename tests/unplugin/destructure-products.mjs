// Deferred values publish a fresh receiver role on every render. Defaults and receivers
// are read after child rewrites on the literal route; navigation keeps its prepared
// receiver unless explicitly overridden. A render never borrows the previous result.
import { adapters, createChecker } from '../polyfill-provider/harness.mjs';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { isSynthProxyNav } from '../../packages/core-js-unplugin/internals/destructure-helpers.js';
import createDestructureDrains from '../../packages/core-js-unplugin/internals/destructure-drain.js';
import { identifier, renderDestructurePrefix } from '../../packages/core-js-polyfill-provider/render.js';

const { check, checkDeep, finish } = createChecker('unplugin-destructure-products');
const parser = adapters.find(item => item.name === 'oxc');

// A direct receiver can carry its first sequence effect. Inside a logical left or a
// second sequence the same effect must stay on the original evaluation path.
for (const [source, direct, logical] of [
  ['globalThis.self.Array', true, true],
  ['(effect(), globalThis).Array', true, false],
  ['(0, (effect(), globalThis).self).Array', false, false],
  ['globalThis[key]', false, false],
  ['other.self', false, false],
]) {
  const program = parser.parseAndScope(`const r = ${ source };`);
  const path = parser.pickPath(program, 'VariableDeclarator').get('init');
  const ctx = { scope: path.scope, path, adapter: createEstreeAdapter({ method: 'usage-pure' }) };
  check(`synth navigation/direct/${ source }`, isSynthProxyNav(path.node, { ...ctx, allowLeadingEffects: true }), direct);
  check(`synth navigation/logical/${ source }`, isSynthProxyNav(path.node, { ...ctx, allowLeadingEffects: false }), logical);
}

for (const guarded of [false, true]) for (const literalRoute of [false, true]) {
  const label = `${ guarded ? 'default' : 'bare' }/${ literalRoute ? 'literal' : 'navigation' }`;
  const program = parser.parseAndScope(`const { at${ guarded ? ' = fallback(rows)' : '' } } = rows;`);
  const metaPath = parser.pickPath(program, 'Property');
  const prop = metaPath.node;
  const host = parser.pickPath(program, 'VariableDeclarator').node;
  const { buildValue } = createDestructureDrains({
    adapter: createEstreeAdapter({ method: 'usage-pure' }),
    injectPureImport: () => '_at',
    resolveGlobalPolyfill: () => null,
    resolveProxyNavReceiver: () => null,
    injector: { generateDeclaredRef: () => '_ref' },
  });
  const value = buildValue({
    kind: 'instance',
    entry: 'instance/at',
    hintName: 'at',
    receiverNode: host.init,
    prop,
    metaPath,
    literalRoute,
    liveReceiver: () => host.init,
  });
  const first = {};
  const before = value(null, first);
  const snapshot = JSON.stringify(before);
  if (guarded) prop.value.right = identifier('lateDefault');
  host.init = identifier('lateReceiver');
  const second = {};
  const after = value(null, second);
  const expectedReceiver = literalRoute ? 'lateReceiver' : 'rows';
  check(`${ label }/role points at the lookup`, second.receiver.callee.name, '_at');
  check(`${ label }/receiver follows its route`, second.receiver.arguments[0].name, expectedReceiver);
  const override = {};
  value('overrideReceiver', override);
  check(`${ label }/explicit receiver override`, override.receiver.arguments[0].name, 'overrideReceiver');
  check(`${ label }/a second render owns its slot`, first.receiver !== second.receiver, true);
  check(`${ label }/render did not reuse the old value`, JSON.stringify(before), snapshot);
  if (guarded) check(`${ label }/default is read late`, after.consequent.expression.name, 'lateDefault');
  const effect = identifier('effect');
  renderDestructurePrefix(after, [effect], second.receiver);
  checkDeep(
    `${ label }/prefix reaches only the current receiver`,
    second.receiver.arguments[0].expressions.map(node => node.name),
    ['effect', expectedReceiver],
  );
  check(`${ label }/prefix leaves the old result intact`, JSON.stringify(before), snapshot);
}
// Deferred planning uses the same owned-alias query as visit-time planning. A ref
// facade only allocates names; it cannot answer whether a root is a pure namespace.
for (const owned of [false, true]) {
  const program = parser.parseAndScope('const { Array: { prototype: { at } } } = _realm;');
  const metaPath = parser.pickPath(program, 'Property', path => path.node.key.name === 'at');
  const host = parser.pickPath(program, 'VariableDeclarator').node;
  let queries = 0;
  const { buildValue } = createDestructureDrains({
    adapter: createEstreeAdapter({ method: 'usage-pure' }),
    injectPureImport: () => '_at',
    resolveGlobalPolyfill: () => null,
    resolvePure: () => null,
    resolveProxyNavReceiver: () => null,
    injector: { generateDeclaredRef: () => '_ref' },
    isOwnPureAlias(name) {
      queries++;
      return owned && name === '_realm';
    },
  });
  const value = buildValue({
    kind: 'instance',
    entry: 'array/instance/at',
    hintName: 'at',
    receiverNode: host.init,
    prop: metaPath.node,
    metaPath,
    nested: true,
    chainKeys: ['Array', 'prototype'],
  });
  check(`owned namespace/${ owned }/queries shared registry`, queries > 0, true);
  check(`owned namespace/${ owned }/admission`, !!value, owned);
  if (value) {
    const product = {};
    const rendered = value(null, product);
    check(`owned namespace/${ owned }/lookup`, rendered.callee.name, '_at');
    check(`owned namespace/${ owned }/root`, rendered.arguments[0].object.object.name, '_realm');
    check(`owned namespace/${ owned }/role`, product.receiver, rendered);
  }
}

finish();
