// The erased claim and the discarded initializer ask one owner for source facts. Queries must
// leave the source untouched, and a retained holder must not acquire a second inline store.
import {
  aliasRootedReadMayThrow,
  claimProbeSourceSlot,
  directClaimProbePlan,
  directClaimProbeEffects,
  effectfulClaimReadProbe,
  destructureProbePlan,
  discardedInitProbePlan,
  planProvenNavGuardCollapse,
} from '../../packages/core-js-polyfill-provider/detect-usage/resolve.js';
import { unwrapRuntimeExpr } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { identifier, renderClaimProbe } from '../../packages/core-js-polyfill-provider/render.js';
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { createChecker } from './harness.mjs';

const { check, checkTruthy, finish, runBoth } = createChecker('claim-probe');
function resolvePure({ name }) {
  return ['globalThis', 'self', 'Array', 'Promise'].includes(name) ? { entry: name, hintName: name } : null;
}

runBoth('excluded realm with an outer computed read', 'const value = (self?.globalThis.window)[(key(), "Array")];', (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const ctx = { scope: path.scope, adapter, path };
  function include(meta) { return meta.name === 'self' ? null : resolvePure(meta); }
  const node = path.node.init;
  const plan = directClaimProbePlan(node, include, ctx, { retainPassthrough: true });
  check(`${ label }/ordinary claim`, directClaimProbePlan(node, include, ctx), null);
  check(`${ label }/guard`, plan?.kind, 'nav');
  check(`${ label }/root`, plan?.source, node);
  check(`${ label }/computed key`, plan?.keyNode, node.property);
  check(`${ label }/key belongs to the retained read exactly once`, plan?.retained.filter(part => part === node.property).length, 1);
});

for (const [source, kind, readKind] of [
  ['const value = (globalThis.window?.self).Array;', 'nav', 'leaf'],
  ['const value = (globalThis.window?.self.window).Array;', 'nav', 'leaf'],
  ['const value = (globalThis.window?.Array).of;', 'leaf', 'leaf'],
  ['const value = (globalThis.window?.[(effect(), "Array")]).of;', 'leaf', 'leaf'],
  ['const value = (globalThis.window?.window).Array;', 'leaf', 'leaf'],
  ['const held = globalThis.window; const value = held.Array;', 'alias', null],
  ['const held = globalThis.window; const value = (held.Array).of;', 'alias', null],
  ['const held = globalThis.window; const value = held?.Array;', null, null],
  ['const held = {}; const value = held.Array;', null, null],
  ['function read(globalThis) { const value = (globalThis.window?.self).Array; }', null, null],
  ['const value = (globalThis.window?.self)[key()];', null, null],
  ['const key = () => (effect(), "Array"); const value = (globalThis.window?.self)[key()];', 'nav', 'leaf'],
]) runBoth(source, source, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'value');
  const sourceNode = path.node.init;
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const ctx = { scope: path.scope, adapter, path };
  const before = JSON.stringify(sourceNode);
  // Deliberately ignore both questions before asking the one the consumer will use.
  directClaimProbePlan(sourceNode, resolvePure, ctx);
  directClaimProbePlan(sourceNode, resolvePure, ctx, { preserveRead: true });
  const plan = directClaimProbePlan(sourceNode, resolvePure, ctx);
  const read = directClaimProbePlan(sourceNode, resolvePure, ctx, { preserveRead: true });
  check(`${ label }/claim`, plan?.kind ?? null, kind);
  check(`${ label }/read`, read?.kind ?? null, readKind);
  check(`${ label }/query does not edit source`, JSON.stringify(sourceNode), before);
  if (read?.kind === 'leaf') check(`${ label }/kept terminal read`, read.foldLeafOntoBase, false);
  if (!plan) return;
  check(`${ label }/original root`, plan.source, sourceNode);
  if (plan.kind === 'alias') {
    checkTruthy(`${ label }/position`, Number.isInteger(plan.navStart));
  } else {
    check(`${ label }/live effects host`, plan.effectsHost, plan.boundary.inner);
    check(`${ label }/position`, plan.navStart, plan.boundary.inner.start);
    if (plan.kind === 'leaf') {
      check(`${ label }/key effects`, plan.keyEffects.length, source.includes('effect()') ? 1 : 0);
      checkTruthy(`${ label }/source identities`, plan.alternateEffects.every(effect => plan.keyEffects.includes(effect)));
      check(`${ label }/preserved terminal read`, read.foldLeafOntoBase, false);
    }
  }
});

for (const [source, storeAllowed, arrayWrapped] of [
  ['let held; const value = (held = globalThis.window).Array;', true, false],
  ['let held; const value = [(held = globalThis.window).Array];', true, true],
]) runBoth(source, source, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'value');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const ctx = { scope: path.scope, adapter, path };
  const input = unwrapRuntimeExpr(path.node.init);
  const member = arrayWrapped ? input.elements[0] : input;
  check(`${ label }/retained holder`, directClaimProbePlan(member, resolvePure, ctx), null);
  check(`${ label }/discarded holder`, directClaimProbePlan(member, resolvePure, ctx, { allowStoreHolder: true })?.kind, 'alias');
  check(`${ label }/discarded source retains store`, !!discardedInitProbePlan(path.node.init, resolvePure, ctx)?.aliasProbe, storeAllowed);
});

for (const [source, leafIsProbe, alias] of [
  ['const value = globalThis.window;', true, false],
  ['const value = (effect(), globalThis.window);', true, false],
  ['const value = globalThis.window?.Array;', false, false],
  ['const held = globalThis.window; const value = held.Array;', false, true],
]) runBoth(source, source, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'value');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const ctx = { scope: path.scope, adapter, path };
  const plan = discardedInitProbePlan(path.node.init, resolvePure, ctx);
  checkTruthy(`${ label }/discarded value`, plan);
  const navStart = alias ? path.node.init.start
    : source.includes('effect()') ? unwrapRuntimeExpr(path.node.init).expressions.at(-1).start : 0;
  check(`${ label }/prefix split`, plan.navStart, navStart);
  check(`${ label }/probe leaf`, !!plan?.leafPlan?.leafIsProbe, leafIsProbe);
  check(`${ label }/alias boundary`, !!plan?.aliasProbe, alias);
});

// A retained alias probes its first served constructor read, without reading THROUGH a native
// constructor that the target can lack. A denied constructor entry keeps the original read.
runBoth(
  'alias probe above a served constructor',
  'const held = globalThis.window; const value = held.Promise.resolve;',
  (parser, program, label) => {
    const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'value');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    const ctx = { scope: path.scope, adapter, path };
    const plan = directClaimProbePlan(path.node.init, resolvePure, ctx);
    check(`${ label }/probe ends below the served value`, plan?.aliasProbe.key, 'Promise');
    check(`${ label }/no native constructor dereference`, plan?.aliasProbe.innerKeys.length, 0);
    const denied = directClaimProbePlan(path.node.init, meta => meta.name === 'Promise' ? null : resolvePure(meta), ctx);
    check(`${ label }/unserved constructor`, denied?.aliasProbe.key, 'resolve');
    check(`${ label }/unserved intermediate read`, denied?.aliasProbe.innerKeys.join('.'), 'Promise');
  },
);

// Selecting away a fallback must not turn a complete throwing read into a constructor value.
for (const name of ['Array', 'Promise']) runBoth(
  `fallback source read/${ name }`,
  `const value = (globalThis.window?.self).${ name } ?? {};`,
  (parser, program, label) => {
    const path = parser.pickPath(program, 'VariableDeclarator');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    const ctx = { scope: path.scope, adapter, path };
    const before = JSON.stringify(path.node.init);
    const direct = directClaimProbePlan(path.node.init.left, resolvePure, ctx);
    destructureProbePlan(path.node.init, resolvePure, ctx);
    const plan = destructureProbePlan(path.node.init, resolvePure, ctx);
    check(`${ label }/complete read`, plan?.readsSource, true);
    check(`${ label }/same source key`, plan?.key, direct.key);
    check(`${ label }/query leaves source intact`, JSON.stringify(path.node.init), before);
  },
);

// An outer seal ending at a claim does not hide the inner throwing boundary.
runBoth('nested seal source facts', 'const value = (before(), (globalThis.window?.self).Array).of(after());', (parser, program, label) => {
  const path = parser.pickPath(program, 'CallExpression', item => item.node.callee.property?.name === 'of');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const ctx = { scope: path.scope, adapter, path };
  const source = path.node.callee;
  const before = JSON.stringify(source);
  const plan = directClaimProbePlan(source, resolvePure, ctx);
  check(`${ label }/inner read`, plan?.key, 'Array');
  check(`${ label }/source anchor`, plan?.source, source);
  check(`${ label }/retained test`, plan?.test.source.source, plan?.navPlan.hops[0].node);
  check(`${ label }/served source reads`, plan?.test.source.served.length, 1);
  check(`${ label }/explicit root`, plan?.test.source.root.pure.hintName, 'globalThis');
  const prefix = parser.pickPath(program, 'CallExpression', item => item.node.callee.name === 'before').node;
  const [after] = path.node.arguments;
  const rendered = { type: 'Identifier', name: 'probe' };
  const effects = directClaimProbeEffects({ decision: plan, node: rendered }, [prefix, plan.test.source.source, after]);
  check(`${ label }/remaining effect count`, effects.length, 3);
  [prefix, rendered, after].forEach((effect, index) => check(`${ label }/effect ${ index }`, effects[index], effect));
  check(`${ label }/query is pure`, JSON.stringify(source), before);
});

// Provenance admits a copy; a true minted read must not recursively acquire a probe.
runBoth('probe source provenance', 'const held = globalThis.window; const value = held.Array;', (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'value');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const ctx = { scope: path.scope, adapter, path };
  const source = path.node.init;
  const { start, end, loc, ...minted } = source;
  check(`${ label }/minted`, directClaimProbePlan(minted, resolvePure, ctx), null);
  check(`${ label }/source copy`, directClaimProbePlan({ ...minted, replacedSpan: { start, end } }, resolvePure, ctx)?.kind, 'alias');
  check(`${ label }/location copy`, directClaimProbePlan({ ...minted, loc: { start: { index: start } } }, resolvePure, ctx)?.kind, 'alias');
});
// Immediate consumers share a complete guarded-value decision, including the key effect
// inside the reached arm and the fact that the pattern still owes its first property read.
runBoth('discarded initializer live key facts', 'const value = globalThis.window?.[(effect(), "Array")];', (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const ctx = { scope: path.scope, adapter, path };
  const before = JSON.stringify(path.node.init);
  destructureProbePlan(path.node.init, resolvePure, ctx);
  const plan = destructureProbePlan(path.node.init, resolvePure, ctx);
  check(`${ label }/guarded value`, plan?.kind, 'value');
  check(`${ label }/pattern still owes its read`, plan.readsSource, false);
  check(`${ label }/one branch effect`, plan.alternateEffects.length, 1);
  check(`${ label }/consumed source effect`, plan.consumed.includes(plan.alternateEffects[0]), true);
  check(`${ label }/source root fact`, plan.test.source.root.pure.entry, 'globalThis');
  check(`${ label }/ignored question leaves source intact`, JSON.stringify(path.node.init), before);
});
runBoth(
  'discarded alias keeps the whole source frame',
  'const held = globalThis.window; const value = (effect(), held.Array);',
  (parser, program, label) => {
    const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'value');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    const plan = discardedInitProbePlan(path.node.init, resolvePure, { scope: path.scope, adapter, path });
    const effect = parser.pickPath(program, 'CallExpression').node;
    const node = { type: 'Identifier', name: 'probe' };
    check(`${ label }/source includes its prefix`, plan.source, path.node.init);
    check(`${ label }/prefix remains ahead of the probe`, directClaimProbeEffects({ decision: plan, node }, [effect])[0], effect);
  },
);
for (const [source, children, root] of [
  ['const value = globalThis.window;', [], 'globalThis'],
  ['const value = (before(), globalThis.window);', ['CallExpression'], 'globalThis'],
  ['let held; const value = (held = globalThis.window);', ['Identifier', 'MemberExpression'], 'globalThis'],
  ['const value = globalThis[key()];', ['CallExpression'], 'globalThis'],
  ['const value = (() => globalThis.window)();', ['CallExpression'], null],
  ['function f(globalThis) { const value = globalThis.window; }', [], null],
]) runBoth(`probe child slots: ${ source }`, source, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'value');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const before = JSON.stringify(path.node.init);
  const slot = claimProbeSourceSlot(path.node.init, resolvePure, { scope: path.scope, adapter, path });
  check(`${ label }/independent children`, slot.children.map(node => unwrapRuntimeExpr(node).type).join(','), children.join(','));
  check(`${ label }/root stays a source fact`, slot.root?.pure.hintName ?? null, root);
  check(`${ label }/query preserves the source`, JSON.stringify(path.node.init), before);
});
for (const init of [
  'held = (effect(), globalThis.window?.Array)',
  'held = other = (effect(), globalThis.window?.Array)',
  'box.value = (effect(), globalThis.window?.Array)',
]) runBoth(`stored discarded value/${ init }`, `let held, other; const value = ${ init };`, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'value');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const ctx = { scope: path.scope, adapter, path };
  const before = JSON.stringify(path.node);
  for (const query of [discardedInitProbePlan, destructureProbePlan]) {
    const plan = query(path.node.init, resolvePure, ctx);
    check(`${ label }/${ query.name }/whole stored value`, plan?.kind, 'stored');
    check(`${ label }/${ query.name }/native key still required`, plan?.readsSource, false);
    const rendered = renderClaimProbe(plan, { injectImport: name => name });
    check(`${ label }/${ query.name }/store survives`, unwrapRuntimeExpr(rendered).type, 'AssignmentExpression');
    check(`${ label }/${ query.name }/no repeated effect`, JSON.stringify(rendered).match(/"name":"effect"/g)?.length, 1);
    check(
      `${ label }/${ query.name }/no separate store replay`,
      directClaimProbeEffects({ decision: plan, node: identifier('probe') }, [path.node.init]).length,
      1,
    );
  }
  check(`${ label }/query preserves source`, JSON.stringify(path.node), before);
});

runBoth(
  'root sequence outside a guarded key',
  'const value = ((before(), globalThis.window)?.[(key(), "Array")]).of;',
  (parser, program, label) => {
    const path = parser.pickPath(program, 'VariableDeclarator');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    const plan = directClaimProbePlan(path.node.init, resolvePure, { scope: path.scope, adapter, path });
    const [before, key] = ['before', 'key'].map(name => parser.pickPath(program, 'CallExpression', p => p.node.callee.name === name).node);
    check(`${ label } root owned once`, plan.consumed.filter(node => node === before).length, 1);
    check(`${ label } root before test`, plan.prefix[0], before);
    check(`${ label } only the computed key in the live arm`, plan.alternateEffects.length, 1);
    check(`${ label } key identity`, plan.alternateEffects[0], key);
  },
);

for (const [read, ownsRead] of [
  ['(effect(), globalThis).window.Array.of', true],
  ['(effect(), globalThis).window?.Array', false],
  ['(effect(), globalThis)?.window.Array', false],
  ['(effect(), globalThis).self.Array', false],
  ['globalThis.window.Array', false],
]) runBoth(`ordinary read after lowering/${ read }`, `const value = ${ read };`, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const ctx = { scope: path.scope, adapter, path: path.get('init') };
  const calls = parser.collectPaths(program, 'CallExpression').map(item => item.node);
  const plan = effectfulClaimReadProbe(path.node.init, calls, resolvePure, ctx);
  check(`${ label }/owns the plain read`, plan?.kind ?? null, ownsRead ? 'read' : null);
  if (!ownsRead) return;
  const firstRead = parser.pickPath(program, 'MemberExpression', item => item.node.property.name === 'Array').node;
  check(`${ label }/retains the first property above window`, plan.retained[0], firstRead);
  check(`${ label }/effects stay in their source slot`, plan.test.source.source, firstRead);
  check(
    `${ label }/foreign effect does not justify retaining the read`,
    effectfulClaimReadProbe(path.node.init, [identifier('foreign')], resolvePure, ctx),
    null,
  );
});

for (const [init, needsRead] of [
  ['(tick(), held = globalThis.window)', true],
  ['held = globalThis.window', true],
  ['held = (tick(), globalThis.self).window', false],
  ['held ||= globalThis.window', false],
]) runBoth(`lowered temporary/${ init }`, `let held; const tmp = ${ init }, value = tmp.Array;`, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'value');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  check(`${ label }/plain read`, aliasRootedReadMayThrow(path.node.init.object, resolvePure, { scope: path.scope, path, adapter }), needsRead);
});

for (const [receiver, needsRead] of [
  ['(first = held).self', true],
  ['(first = second = held).self', true],
  ['(tick(), first = held).self', true],
  ['(first = held)?.self', false],
  ['(first = globalThis).self', false],
]) runBoth(
  `stored alias read/${ receiver }`,
  `const held = globalThis.window; let first, second; const value = ${ receiver };`,
  (parser, program, label) => {
    const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'value');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    check(`${ label }/owes read`, aliasRootedReadMayThrow(path.node.init, resolvePure, { scope: path.scope, path, adapter }), needsRead);
  },
);

for (const [receiver, accepted] of [['held.self', false], ['globalThis.self', true]]) {
  runBoth(
    `stored navigation/${ receiver }`,
    `const held = globalThis.window; let saved; const value = saved = ${ receiver };`,
    (parser, program, label) => {
      const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'value');
      const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
      const before = JSON.stringify(path.node.init);
      check(
        `${ label }/plan owns the stored value`,
        !!planProvenNavGuardCollapse({
          rootNode: path.node.init,
          scope: path.scope,
          path,
          adapter,
          resolvePure,
        }),
        accepted,
      );
      check(`${ label }/query does not change the source`, JSON.stringify(path.node.init), before);
    },
  );
}

// Call and store roots keep a served constructor leaf on stripped targets too.
for (const source of [
  'function getWin() { return globalThis.window; } const value = getWin()?.Promise;',
  'let held; const value = (held = globalThis.window)?.Promise;',
]) runBoth(source, source, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'value');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const ctx = { scope: path.scope, adapter, path };
  const plan = discardedInitProbePlan(path.node.init, resolvePure, ctx);
  check(`${ label }/served leaf`, plan.leafPlan.leafPure?.entry, 'Promise');
  const excluded = discardedInitProbePlan(path.node.init, meta => meta.name === 'Promise' ? null : resolvePure(meta), ctx);
  check(`${ label }/excluded leaf`, excluded.leafPlan.leafPure, null);
  adapter.isMutatedStatic = (object, key) => object === 'globalThis' && key === 'Promise';
  const written = discardedInitProbePlan(path.node.init, resolvePure, ctx);
  check(`${ label }/written slot is not served`, written?.leafPlan?.leafPure ?? null, null);
});

finish();
