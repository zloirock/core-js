// Root drives and terminal delete claims share their source decisions. Native
// refreshes may renew children, but retained writes and effects keep their identity.
import { proxyRootCollapseRoutes } from '../../packages/core-js-polyfill-provider/detect-usage/proxy-navigation.js';
import { planDeletedProxyClaim, planInnerProxyCollapse } from '../../packages/core-js-polyfill-provider/detect-usage/members.js';
import {
  collectChainAssignsThroughMemberChain,
  isVestigialOptionalHop,
  unbackedTailRidesAbove,
  deleteGuardKeepingHop,
  keptProbeStore,
} from '../../packages/core-js-polyfill-provider/detect-usage/resolve.js';
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { unwrapRuntimeExpr } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { createChecker } from './harness.mjs';

const { check, checkDeep, runBoth, finish } = createChecker('root-delete-collapse');
function resolvePure({ name }) {
  return ['globalThis', 'self', 'Array'].includes(name) ? { entry: name, hintName: name } : null;
}
function context(parser, path) {
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  return { scope: path.scope, path, adapter };
}
function member(parser, program, name) {
  const paths = parser.collectPaths(program, 'MemberExpression');
  if (parser.name === 'babel') paths.push(...parser.collectPaths(program, 'OptionalMemberExpression'));
  return paths.find(path => path.node.property?.name === name);
}

for (const [expression, writes, deleted, kinds] of [
  ['globalThis.self.custom', false, false, ['receiver']],
  ['globalThis.self.custom', true, false, []],
  ['globalThis.window.custom', true, false, ['receiver']],
  ['globalThis.self.custom', true, true, ['receiver']],
  ['globalThis.window?.self.custom', false, false, []],
  ['(held = globalThis.window).self.custom', true, false, ['refresh', 'receiver']],
  ['(held = globalThis.window)?.self.custom', true, true, []],
  ['(held = globalThis).self.custom', true, false, []],
  ['(held = globalThis).self.custom', false, false, ['receiver']],
  ['((held = globalThis.window)?.self).self[custom]', false, false, []],
  ['((held = globalThis.window)?.self).self?.[custom]', false, false, []],
]) runBoth(`root/${ expression }/${ writes }/${ deleted }`, `let held; ${ expression };`, (parser, program, label) => {
  const path = member(parser, program, 'custom');
  const aliasCtx = context(parser, path);
  const before = JSON.stringify(program.node);
  const routes = [...proxyRootCollapseRoutes({ path, aliasCtx, resolvePure, writeTarget: writes, deleteHosted: deleted })];
  checkDeep(`${ label }/routes`, routes.map(route => route.kind), kinds);
  check(`${ label }/source unchanged`, JSON.stringify(program.node), before);
  const refresh = routes.find(route => route.kind === 'refresh');
  if (refresh) {
    const write = parser.pickPath(program, 'AssignmentExpression').node;
    check(`${ label }/refresh identity`, refresh.store, write);
    check(`${ label }/receiver identity`, routes.at(-1).plan.rootBinding.keep, write);
  }
});

for (const key of ['self', '[key]']) for (const receiver of [
  '(held = globalThis.window)',
  '(effect(), held = globalThis.window)',
  '(holder.value = globalThis.window)',
]) runBoth(
  `excluded root landing/${ receiver }/${ key }`,
  `let held; const key = 'self'; ${ receiver }${ key === 'self' ? '.self' : key }.custom = value;`,
  (parser, program, label) => {
    const path = member(parser, program, 'custom');
    const aliasCtx = context(parser, path);
    const before = JSON.stringify(program.node);
    function excluded(meta) { return meta.name === 'self' ? null : resolvePure(meta); }
    checkDeep(
      `${ label }/declines before refresh`,
      [...proxyRootCollapseRoutes({
        path,
        aliasCtx,
        resolvePure: excluded,
        writeTarget: true,
        deleteHosted: false,
      })],
      [],
    );
    check(`${ label }/query leaves source intact`, JSON.stringify(program.node), before);
    const routes = [...proxyRootCollapseRoutes({ path, aliasCtx, resolvePure, writeTarget: true, deleteHosted: false })];
    checkDeep(`${ label }/backed hop still folds`, routes.map(route => route.kind), ['refresh', 'receiver']);
    const write = parser.pickPath(program, 'AssignmentExpression', item => item.node.right.property?.name === 'window').node;
    check(`${ label }/refresh retains assignment`, routes[0]?.store, write);
    check(`${ label }/landing retains assignment`, routes[1]?.plan.rootBinding.keep, write);
  },
);

for (const [expression, terminal] of [
  ['globalThis.self?.window.custom', false],
  ['globalThis.self?.self.custom', false],
  ['globalThis.window?.self.custom', true],
  ['globalThis.self?.window', true],
]) runBoth(`dead optional tail/${ expression }`, `const result = ${ expression };`, (parser, program, label) => {
  const path = parser.pickPath(program, 'Identifier', item => item.node.name === 'globalThis');
  const ctx = context(parser, path);
  const before = JSON.stringify(program.node);
  function rootOnly(meta) {
    return meta.name === 'globalThis' ? resolvePure(meta) : null;
  }
  check(`${ label }/unproved optional keeps the source tail`, unbackedTailRidesAbove(path, rootOnly), true);
  check(
    `${ label }/proven optional does not create a live probe`,
    unbackedTailRidesAbove(path, rootOnly, node => isVestigialOptionalHop(node, rootOnly, ctx)),
    terminal,
  );
  check(`${ label }/query does not erase markers`, JSON.stringify(program.node), before);
});

runBoth('whole source consumer', 'const { custom } = globalThis.window.self;', (parser, program, label) => {
  const path = member(parser, program, 'self');
  const aliasCtx = context(parser, path);
  const target = parser.pickPath(program, 'VariableDeclarator').node.id;
  for (const observed of [false, true]) {
    const routes = [...proxyRootCollapseRoutes({ path, aliasCtx, resolvePure, valueConsumer: { target, observed } })];
    checkDeep(`${ label }/observed ${ observed }`, routes.map(route => route.kind), observed ? [] : ['whole']);
  }
});

runBoth('refresh precedes receiver planning', 'let held; (held = globalThis.window).self.custom;', (parser, program, label) => {
  const path = member(parser, program, 'custom');
  const aliasCtx = context(parser, path);
  const routes = proxyRootCollapseRoutes({ path, aliasCtx, resolvePure, writeTarget: true });
  const refresh = routes.next().value;
  check(`${ label }/first step`, refresh.kind, 'refresh');
  const write = refresh.store;
  const value = write.right;
  write.right = { ...value };
  const receiver = routes.next().value;
  check(`${ label }/receiver follows refresh`, receiver.kind, 'receiver');
  check(`${ label }/write identity`, receiver.plan.rootBinding.keep, write);
  check(`${ label }/fresh value`, receiver.plan.rootBinding.keep.right, write.right);
  write.right = value;
});

for (const [source, name, expected] of [
  ['delete globalThis.self.custom;', 'self', 'globalThis'],
  ['const alias = globalThis; delete alias.self.custom;', 'self', null],
  ['delete (() => globalThis)().self.custom;', 'self', 'globalThis'],
  ['delete (() => (effect(), globalThis))().self.custom;', 'self', null],
  ['delete (() => globalThis.window)()?.self.custom;', 'self', null],
  ['let held; delete (held = globalThis.window).self.custom;', 'self', 'globalThis'],
  ['let held; delete (effect(), held = globalThis.window).self.custom;', 'self', 'globalThis'],
  ['let held; delete (held = globalThis.self).window.custom;', 'window', 'self'],
  ['let held; delete (held = globalThis.self).custom;', 'self', null],
  ['let held; delete (held = globalThis.window).self.box.custom;', 'self', 'keep'],
  ['let held; delete (effect(), held = globalThis.window).self.box.custom;', 'self', 'keep'],
]) runBoth(`delete/${ source }`, source, (parser, program, label) => {
  const path = member(parser, program, name);
  const aliasCtx = context(parser, path);
  const before = JSON.stringify(program.node);
  const facts = { aliasCtx, resolvePure, deleteFold: true, claimName: name };
  const plan = planDeletedProxyClaim(path.node, facts);
  check(`${ label }/base`, plan?.pure?.hintName ?? (plan?.keep ? 'keep' : null), expected);
  if (plan?.keep) {
    check(`${ label }/store identity`, plan.keep, parser.pickPath(program, 'AssignmentExpression').node);
    check(`${ label }/store not replayed twice`, plan.effects.includes(plan.keep), false);
    check(`${ label }/prefix retained`, plan.effects.length, source.includes('effect()') ? 1 : 0);
  }
  check(`${ label }/non-delete`, planDeletedProxyClaim(path.node, { ...facts, deleteFold: false }), null);
  check(`${ label }/non-realm claim`, planDeletedProxyClaim(path.node, { ...facts, claimName: 'Array' }), null);
  if (expected !== 'keep') check(
    `${ label }/unavailable entries`,
    planDeletedProxyClaim(
      path.node,
      { ...facts, resolvePure: () => null },
    ),
    null,
  );
  check(`${ label }/source unchanged`, JSON.stringify(program.node), before);
});

runBoth('delete through an alias uses its live receiver', 'const alias = globalThis; delete alias.self.field;', (parser, program, label) => {
  const path = member(parser, program, 'self');
  const plan = planInnerProxyCollapse(path.node, {
    aliasCtx: context(parser, path),
    resolvePure,
    deleteFold: true,
    reader: path.parentPath.node,
  });
  check(`${ label }/alias identity`, plan?.aliasRoot, unwrapRuntimeExpr(path.node.object));
  checkDeep(`${ label }/effects`, plan?.effects, []);
});

for (const prefix of ['', 'effect(), ']) runBoth(
  `store boundary/${ prefix }`,
  `let held; (${ prefix }held = globalThis).self.custom;`,
  (parser, program, label) => {
    const path = member(parser, program, 'custom');
    const write = parser.pickPath(program, 'AssignmentExpression').node;
    checkDeep(`${ label }/harvestable sequence`, collectChainAssignsThroughMemberChain(path.node), [write]);
    checkDeep(
      `${ label }/effect boundary`,
      collectChainAssignsThroughMemberChain(path.node, { throughEffects: false }),
      prefix ? [] : [write],
    );
  },
);

for (const value of ['held', '(first = held)', '(first = second = held)']) {
  runBoth(
    `stored optional delete/${ value }`,
    `const held = globalThis.window; let first, second; delete ${ value }?.self.Array.custom;`,
    (parser, program, label) => {
      const path = member(parser, program, 'self');
      checkDeep(
        `${ label }/guard survives the root drive`,
        [...proxyRootCollapseRoutes({
          path,
          aliasCtx: context(parser, path),
          resolvePure,
          writeTarget: true,
          deleteHosted: true,
        })],
        [],
      );
    },
  );
}

runBoth(
  'inline probe store carries the delete guard',
  'let held; delete (held = globalThis.window)?.self.custom;',
  (parser, program, label) => {
    const path = member(parser, program, 'self');
    const aliasCtx = context(parser, path);
    check(`${ label }/has an existing carrier`, keptProbeStore(path.node.object, resolvePure, aliasCtx)?.left.name, 'held');
    check(`${ label }/does not erase the delete guard`, !!deleteGuardKeepingHop(path.node, resolvePure, aliasCtx), true);
    const routes = [...proxyRootCollapseRoutes({ path, aliasCtx, resolvePure, writeTarget: true, deleteHosted: true })];
    checkDeep(`${ label }/raw source still defers to its claim`, routes, []);
  },
);

finish();
