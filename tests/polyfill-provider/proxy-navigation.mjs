// Route selection must preserve the deleted extent, source identity and the timing
// of a declined native attempt. Neither a guard nor a retained write is disposable.
import {
  navGuardCollapseRoutes,
  proxyHopClaimRoutes,
  proxyRootCollapseRoutes,
  staticClaimNavigationRoutes,
  staticClaimNeedsGuard,
  sealedClaimDisposition,
  spineHoldsKeptWrite,
  navGuardKeepsStoredProbe,
  probeHopInValue,
} from '../../packages/core-js-polyfill-provider/detect-usage/proxy-navigation.js';
import { canCollapseDeletedNavigation, navPlanNeedsGuard, planProvenNavGuardCollapse, sealedChainBoundary } from '../../packages/core-js-polyfill-provider/detect-usage/resolve.js';
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { unwrapRuntimeExpr } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { createChecker } from './harness.mjs';

const { check, checkDeep, runBoth, finish } = createChecker('proxy-navigation');
function resolvePure({ name }) {
  return ['globalThis', 'self', 'Array'].includes(name) ? { entry: name, hintName: name } : null;
}
function context(parser, path) {
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  return { scope: path.scope, path, adapter };
}

for (const [expression, folds] of [
  ['globalThis.self.chrome', true],
  ['globalThis.window?.self.chrome', false],
  ['globalThis.self?.chrome', true],
  ['globalThis?.self.chrome', true],
  ['(held = globalThis.window)?.self.chrome', false],
  ['(held = (effect(), globalThis.window))?.self.chrome', false],
  ['(before(), held = (effect(), globalThis.window))?.self.chrome', false],
  ['(held = globalThis).self.chrome', true],
  ['(() => globalThis.window)()?.self.chrome', false],
  ['(() => globalThis)()?.self.chrome', true],
]) runBoth(`delete/${ expression }`, `let held; delete ${ expression };`, (parser, program, label) => {
  const path = parser.pickPath(program, 'UnaryExpression').get('argument');
  const aliasCtx = context(parser, path);
  const source = JSON.stringify(program.node);
  const facts = { hosted: true, guardNode: path.node, aliasCtx, resolvePure };
  check(`${ label }/deciding optional`, canCollapseDeletedNavigation(facts), folds);
  check(`${ label }/ordinary read`, canCollapseDeletedNavigation({ ...facts, hosted: false }), false);
  check(`${ label }/lowered test is read`, canCollapseDeletedNavigation({ ...facts, loweredGuardTest: true }), false);
  check(`${ label }/source stays intact`, JSON.stringify(program.node), source);
});

runBoth('claim versus whole run', 'delete globalThis.self.window?.self.chrome;', (parser, program, label) => {
  const path = parser.pickPath(program, 'UnaryExpression').get('argument');
  const aliasCtx = context(parser, path);
  const claim = parser.collectPaths(program, 'MemberExpression')
    .find(item => item.node.property.name === 'self' && item.node.object.type === 'Identifier').node;
  check(`${ label }/claim alone can fold`, canCollapseDeletedNavigation({ hosted: true, guardNode: claim, aliasCtx, resolvePure }), true);
  check(`${ label }/outer deciding guard stays`, canCollapseDeletedNavigation({ hosted: true, guardNode: path.node, aliasCtx, resolvePure }), false);
});

runBoth('collapse source and retained write', 'let held; const result = (held = globalThis).self;', (parser, program, label) => {
  const path = parser.pickPath(program, 'MemberExpression');
  const { node } = path;
  const aliasCtx = context(parser, path);
  const source = JSON.stringify(program.node);
  const facts = {
    node,
    above: path.parentPath.node,
    aliasCtx,
    resolvePure,
    hintName: 'self',
    sealed: false,
    stored: false,
    probeTest: false,
    deleteHosted: false,
    deleteFold: false,
    deleteClaimFold: () => false,
    deleteRunFold: () => false,
  };
  const routes = [...proxyHopClaimRoutes(facts)];
  checkDeep(`${ label }/single collapse`, routes.map(route => route.kind), ['collapse']);
  check(`${ label }/retained write identity`, routes[0].collapsed.keptWrite, unwrapRuntimeExpr(node.object));
  check(`${ label }/effect identity`, routes[0].collapsed.effects[0], unwrapRuntimeExpr(node.object));
  check(`${ label }/source unchanged`, JSON.stringify(program.node), source);
});

for (const [root, fold] of [['globalThis', true], ['window', false], ['globalThis.window', true]]) {
  runBoth(`stored root/${ root }`, `let held; const result = (held = ${ root })?.self.items;`, (parser, program, label) => {
    const type = parser.name === 'babel' ? 'OptionalMemberExpression' : 'MemberExpression';
    const path = parser.pickPath(program, type, item => item.node.property.name === 'items');
    const before = JSON.stringify(program.node);
    const routes = [...proxyRootCollapseRoutes({ path, aliasCtx: context(parser, path), resolvePure })];
    const receiver = routes.find(route => route.kind === 'receiver');
    check(label, !!receiver, fold);
    if (root === 'globalThis.window') check(`${ label }/kept optional`, receiver.plan.optional, true);
    check(`${ label }/query preserves source`, JSON.stringify(program.node), before);
  });
}

runBoth('native continuation is lazy', 'const result = globalThis.self;', (parser, program, label) => {
  const path = parser.pickPath(program, 'Identifier', item => item.node.name === 'globalThis');
  const { node } = path;
  const aliasCtx = context(parser, path);
  let deleteQueries = 0;
  let runQueries = 0;
  let sourceRun = null;
  const routes = staticClaimNavigationRoutes({
    node,
    kind: 'global',
    hintName: 'globalThis',
    meta: {},
    aliasCtx,
    resolvePure,
    deletion() { deleteQueries++; return false; },
    rootRun() { runQueries++; return { run: sourceRun }; },
  });
  check(`${ label }/creation performs no query`, deleteQueries, 0);
  check(`${ label }/host first`, routes.next().value.kind, 'root-host');
  check(`${ label }/only initial consumer queried`, deleteQueries, 1);
  check(`${ label }/guard before collapse`, routes.next().value.kind, 'root-guard');
  check(`${ label }/run not read before native attempt`, runQueries, 0);
  sourceRun = { child: path.parentPath.node, consumer: path.parentPath.parentPath.node };
  const collapse = routes.next().value;
  check(`${ label }/current run`, collapse.run, sourceRun);
  check(`${ label }/root landing`, collapse.pure.entry, 'self');
  check(`${ label }/exhausted`, routes.next().done, true);
  check(`${ label }/one run query`, runQueries, 1);
  check(`${ label }/bare root needs no guard`, staticClaimNeedsGuard(node, resolvePure, aliasCtx), false);
});

runBoth('mutated middle and deleted leaf differ', 'delete globalThis.window.self.chrome;', (parser, program, label) => {
  const path = parser.pickPath(program, 'UnaryExpression').get('argument');
  const aliasCtx = context(parser, path);
  const facts = { hosted: true, mutationPath: path, guardNode: path.node, aliasCtx, resolvePure };
  for (const [key, expected] of [['window', false], ['self', false], ['chrome', true]]) {
    aliasCtx.adapter = { ...aliasCtx.adapter, isMutatedStatic: (object, name) => object === 'globalThis' && name === key };
    check(`${ label }/${ key }`, canCollapseDeletedNavigation(facts), expected);
  }
});

for (const source of ['held = globalThis.window', 'before(), held = globalThis.window']) {
  for (const [tail, keepsStore] of [['chrome', false], ['box.chrome', true]]) runBoth(
    `stored absent probe under delete/${ source }/${ tail }`,
    `let held; delete (${ source })?.self.${ tail };`,
    (parser, program, label) => {
      const type = parser.name === 'babel' ? 'OptionalMemberExpression' : 'MemberExpression';
      const path = parser.pickPath(program, type, item => item.node.property.name === 'self');
      const aliasCtx = context(parser, path);
      const plan = planProvenNavGuardCollapse({
        rootNode: path.node,
        ...aliasCtx,
        resolvePure,
        throughKeptAssign: true,
        allowSequenceRoot: true,
      });
      check(`${ label }/plan owns the store`, plan.rootAssign, parser.pickPath(program, 'AssignmentExpression').node);
      check(
        `${ label }/delete keeps the stored probe`,
        navGuardKeepsStoredProbe(
          plan,
          { path, aliasCtx, invoked: false, deleteHosted: true },
        ),
        keepsStore,
      );
      check(
        `${ label }/read also keeps the store`,
        navGuardKeepsStoredProbe(
          plan,
          { path, aliasCtx, invoked: false, deleteHosted: false },
        ),
        true,
      );
      check(
        `${ label }/callee cannot drop its read`,
        navGuardKeepsStoredProbe(
          plan,
          { path, aliasCtx, invoked: true, deleteHosted: true },
        ),
        false,
      );
    },
  );
}

for (const [key, keepsStore] of [
  ["(mark(), 'self')", false],
  ["(mark(), 'window')", false],
  ["(mark(), 'box')", true],
  ["'self'", true],
  ['unknown', true],
]) runBoth(
  `computed read above a stored window/${ key }`,
  `let held; (held = globalThis.window)?.self?.[${ key }];`,
  (parser, program, label) => {
    const type = parser.name === 'babel' ? 'OptionalMemberExpression' : 'MemberExpression';
    const path = parser.pickPath(program, type, item => item.node.property.name === 'self');
    const aliasCtx = context(parser, path);
    const plan = planProvenNavGuardCollapse({ rootNode: path.node, ...aliasCtx, resolvePure, throughKeptAssign: true });
    check(label, navGuardKeepsStoredProbe(plan, { path, aliasCtx, invoked: false, deleteHosted: false }), keepsStore);
  },
);

for (const [expression, expected] of [
  ['(held = globalThis.window)?.self.Array', ['stored-probe']],
  ['(held = globalThis["window"])?.self.Array', ['stored-probe']],
  ['(held = globalThis[`window`])?.self.Array', ['stored-probe']],
  ['(before(), held = (effect(), globalThis.window))?.self.Array', ['stored-probe']],
  ['(() => globalThis)()?.window?.self.window', ['root-guard', 'static-guard']],
]) runBoth(`hop priority/${ expression }`, `let held; const result = ${ expression };`, (parser, program, label) => {
  const type = parser.name === 'babel' ? 'OptionalMemberExpression' : 'MemberExpression';
  const path = parser.pickPath(program, type, item => item.node.property.name === 'self');
  const routes = proxyHopClaimRoutes({
    node: path.node,
    above: path.parentPath.node,
    aliasCtx: context(parser, path),
    resolvePure,
    hintName: 'self',
    sealed: false,
    stored: false,
    probeTest: false,
    deleteHosted: false,
    deleteFold: false,
    deleteRunFold: () => false,
    deleteClaimFold: () => false,
  });
  for (const kind of expected) check(`${ label }/${ kind }`, routes.next().value.kind, kind);
  routes.return();
});

for (const expression of [
  'globalThis.window?.self',
  '(effect(), globalThis).window?.self',
  '(() => globalThis)().window?.self',
  '(held = globalThis.window)?.self',
]) runBoth(`guard route/${ expression }`, `let held; const result = ${ expression };`, (parser, program, label) => {
  const type = parser.name === 'babel' ? 'OptionalMemberExpression' : 'MemberExpression';
  const path = parser.pickPath(program, type, item => item.node.property.name === 'self');
  const aliasCtx = context(parser, path);
  const before = JSON.stringify(program.node);
  const plan = planProvenNavGuardCollapse({
    rootNode: path.node,
    ...aliasCtx,
    resolvePure,
    allowUndefinableRoot: true,
    allowSequenceRoot: true,
    descendSequenceTail: true,
    throughKeptAssign: true,
  });
  check(`${ label }/real plan needs a guard`, navPlanNeedsGuard(plan), true);
  const routes = [...navGuardCollapseRoutes(plan, { source: () => path.node, aliasCtx })];
  checkDeep(`${ label }/guard owns the admitted plan`, routes.map(route => route.kind), ['guard']);
  check(`${ label }/source unchanged`, JSON.stringify(program.node), before);
});

// A seal owns a read only when its value can vanish; a pristine realm hop can
// instead leave that read to its surviving member consumer.
for (const [expression, key, expected, mutated = false, rootAvailable = true] of [
  ['globalThis.window?.self.Array?.from', 'from', null],
  ['(globalThis.window?.self).Array?.from', 'from', 'throw'],
  ['(globalThis.window).Array?.from', 'from', 'throw'],
  ['(globalThis.window?.self)?.Array?.from', 'from', null],
  ['(globalThis.self).Array?.from', 'from', null],
  ['(globalThis.window?.self).self.box', 'self', 'collapse'],
  ['(globalThis.window?.self).self["box"]', 'self', 'collapse'],
  ['(globalThis.window?.self).self?.box', 'self', 'throw'],
  ['(globalThis.window?.self).self[(effect(), "box")]', 'self', 'throw'],
  ['(globalThis.window?.self).self[key]', 'self', 'throw'],
  ['(globalThis.window).self?.box', 'self', 'collapse'],
  ['(effect(), globalThis.window).self[key]', 'self', 'collapse'],
  ['(globalThis.window?.self).self', 'self', null],
  ['(globalThis.window?.self)["self"].box', 'self', 'collapse'],
  ['(globalThis.window?.self).self.box', 'self', 'throw', true],
  ['(globalThis.window).self.box', 'self', null, false, false],
]) runBoth(
  `sealed disposition/${ expression }/${ mutated }/${ rootAvailable }`,
  `const result = ${ expression };`,
  (parser, program, label) => {
    const paths = parser.collectPaths(program, 'MemberExpression');
    if (parser.name === 'babel') paths.push(...parser.collectPaths(program, 'OptionalMemberExpression'));
    const [path] = paths.filter(item => (item.node.property.name ?? item.node.property.value) === key)
      .sort((a, b) => b.node.end - a.node.end);
    const aliasCtx = context(parser, path);
    if (mutated) aliasCtx.adapter = { ...aliasCtx.adapter, isMutatedStatic: (object, name) => object === 'globalThis' && name === 'self' };
    function resolve(meta) { return !rootAvailable && meta.name === 'globalThis' ? null : resolvePure(meta); }
    const before = JSON.stringify(program.node);
    const decision = sealedClaimDisposition(path.node, resolve, aliasCtx);
    check(`${ label }/route`, decision?.kind ?? null, expected);
    if (expected === 'collapse') check(`${ label }/retained source slot`, decision.node, path.node.object);
    else if (expected === 'throw') check(`${ label }/guard cannot swallow throw`, staticClaimNeedsGuard(path.node, resolve, aliasCtx), false);
    check(`${ label }/repeat`, sealedClaimDisposition(path.node, resolve, aliasCtx)?.kind ?? null, expected);
    check(`${ label }/query is read only`, JSON.stringify(program.node), before);
  },
);

for (const tail of ['[effect()]', '?.[effect()]', '[key]']) {
  runBoth(`sealed read before consumer/${ tail }`, `const result = (globalThis.window?.self).self${ tail };`, (parser, program, label) => {
    const paths = parser.collectPaths(program, 'MemberExpression');
    if (parser.name === 'babel') paths.push(...parser.collectPaths(program, 'OptionalMemberExpression'));
    const path = paths.find(item => item.node.computed);
    const aliasCtx = context(parser, path);
    const before = JSON.stringify(program.node);
    const source = unwrapRuntimeExpr(path.node.object);
    const boundary = sealedChainBoundary(path.node);
    check(`${ label }/sealed member`, boundary.member, source);
    check(`${ label }/surviving reader`, boundary.reader, path.node);
    check(`${ label }/source alone has no reader`, sealedChainBoundary(source).reader, null);
    check(`${ label }/whole run retains throw`, sealedClaimDisposition(source, resolvePure, aliasCtx, path.node).kind, 'throw');
    const plan = planProvenNavGuardCollapse({
      rootNode: source,
      ...aliasCtx,
      resolvePure,
      allowUndefinableRoot: true,
      allowSequenceRoot: true,
      descendSequenceTail: true,
    });
    const routes = [...navGuardCollapseRoutes(plan, {
      source: () => source,
      reader: () => path.node,
      aliasCtx,
    })];
    checkDeep(`${ label }/probe before value`, routes.map(route => route.kind), ['sealed-probe']);
    check(`${ label }/probe retains read`, routes[0].probe.boundary.member, source);
    check(`${ label }/successful read yields defined value`, routes[0].defined, true);
    check(`${ label }/source unchanged`, JSON.stringify(program.node), before);
  });
}

for (const [expression, defined] of [
  ['(globalThis.window?.self).self.self', true],
  ['(globalThis.window?.self).self.window', false],
  ['((held = globalThis.window)?.self).self', true],
  ['((() => globalThis)().window?.self).self', true],
]) runBoth(
  `whole replacement retains reader/${ expression }`,
  `let held; const result = ${ expression }?.[effect()];`,
  (parser, program, label) => {
    const paths = parser.collectPaths(program, 'MemberExpression');
    if (parser.name === 'babel') paths.push(...parser.collectPaths(program, 'OptionalMemberExpression'));
    const path = paths.find(item => item.node.computed);
    const source = unwrapRuntimeExpr(path.node.object);
    const aliasCtx = context(parser, path);
    const before = JSON.stringify(program.node);
    const plan = planProvenNavGuardCollapse({ rootNode: source, ...aliasCtx, resolvePure, throughKeptAssign: true });
    const routes = [...navGuardCollapseRoutes(plan, {
      source: () => source,
      reader: () => path.node,
      aliasCtx,
    })];
    checkDeep(
      `${ label }/throw survives erased inner readers`,
      routes.map(route => route.kind),
      [defined ? 'sealed-probe' : 'sealed-tail'],
    );
    if (defined) check(`${ label }/value definedness`, routes[0].defined, true);
    else check(`${ label }/retained tail owns the read`, routes[0].probe.boundary.member, null);
    check(`${ label }/probe source identity`, routes[0].probe.source, source);
    check(`${ label }/source unchanged`, JSON.stringify(program.node), before);
  },
);

runBoth(
  'stored optional receiver under multiple hops',
  'let held; const value = (held = globalThis)?.self.window?.self.slot;',
  (parser, program, label) => {
    const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'value');
    const source = unwrapRuntimeExpr(path.node.init).object;
    check(`${ label } retained store under the hops`, spineHoldsKeptWrite(source), true);
    check(`${ label } a hop is not the stored value itself`, spineHoldsKeptWrite(source, { throughHops: false }), false);
  },
);

// Probe membership follows the stored value's source extent, not the outer expression.
for (const expression of [
  '(held = globalThis.window)?.self',
  '(prefix(), held = globalThis.window)?.self',
  '(held = (prefix(), globalThis.window))?.self',
]) runBoth(`stored probe extent/${ expression }`, `let held; const result = ${ expression };`, (parser, program, label) => {
  const rootAssign = parser.pickPath(program, 'AssignmentExpression').node;
  const members = parser.collectPaths(program, 'MemberExpression');
  if (parser.name === 'babel') members.push(...parser.collectPaths(program, 'OptionalMemberExpression'));
  const inside = members.find(path => path.node.property.name === 'window').node;
  const outside = members.find(path => path.node.property.name === 'self').node;
  const plan = { rootAssign };
  const before = JSON.stringify(rootAssign);
  check(`${ label }/probe in stored value`, probeHopInValue(plan, { node: inside }), true);
  check(`${ label }/probe above store`, probeHopInValue(plan, { node: outside }), false);
  check(`${ label }/no store`, probeHopInValue({}, { node: inside }), false);
  check(`${ label }/minted node has no source extent`, probeHopInValue(plan, { node: { ...inside, start: undefined } }), false);
  check(`${ label }/query retains prefix and store`, JSON.stringify(rootAssign), before);
});

finish();
