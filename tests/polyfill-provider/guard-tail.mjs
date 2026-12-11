import { planGuardedClaimTail } from '../../packages/core-js-polyfill-provider/detect-usage/guard-preparation.js';
// Guard continuations share one decision across AST hosts. These facts describe the
// source read and its owned realm fold; planning must not edit either record.
import {
  createGuardTailPlanner,
  navPlanNeedsGuard,
  planProvenNavGuardCollapse,
  pristineRealmHopKey,
} from '../../packages/core-js-polyfill-provider/detect-usage/resolve.js';
import { realmHopRunBase } from '../../packages/core-js-polyfill-provider/detect-usage/members.js';
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { retainSealedClaimTail } from '../../packages/core-js-polyfill-provider/render.js';
import { openContinuationEnd, unwrapRuntimeExpr } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { createChecker } from './harness.mjs';

const { check, checkDeep, finish, runBoth } = createChecker('guard-tail');
const steps = {
  read: { optional: false, isCall: false },
  optional: { optional: true, isCall: false },
  call: { optional: false, isCall: true },
  invoke: { optional: true, isCall: true },
  realm: { optional: false, isCall: false, realmHop: true },
  probe: { optional: true, isCall: false, realmHop: true, computed: true },
  foreign: { optional: false, isCall: false, foreign: true },
  literal: { optional: false, isCall: false, realmHop: true, computed: true, property: { type: 'StringLiteral', value: 'window' } },
  effect: {
    optional: false,
    isCall: false,
    realmHop: true,
    computed: true,
    property: { type: 'CallExpression', callee: { type: 'Identifier', name: 'key' }, arguments: [] },
  },
  continued: {
    optional: false,
    isCall: false,
    realmHop: true,
    readsThrough: true,
    readsMember: true,
    reader: { type: 'MemberExpression', computed: false, property: { type: 'Identifier', name: 'box' } },
  },
};
const nav = { alwaysDefined: true, navCollapse: true };
const held = { alwaysDefined: false, navCollapse: true };
const value = { navAlternate: true };

for (const [name, options, input, expected] of [
  ['empty', nav, [], []],
  ['quiet computed realm folds', nav, ['literal'], [[true, false, true]]],
  ['effectful realm key stays', nav, ['effect'], [[false, false, true]]],
  ['observed realm read stays', { ...nav, preserveOptionalHops: true }, ['continued'], [[false, false, true]]],
  ['defined member', nav, ['optional'], [[false, false, true]]],
  ['live member', held, ['optional'], [null]],
  ['direct optional call', nav, ['invoke'], [null]],
  ['direct plain call', nav, ['call'], [null]],
  ['call after member', nav, ['read', 'call'], [[false, false, true], [false, false, false]]],
  ['second live guard', nav, ['optional', 'optional'], [[false, false, true], null]],
  ['plain prefix owns next guard', nav, ['read', 'optional'], [[false, false, true], [false, true, false]]],
  [
    'optional call continues chain',
    nav,
    ['optional', 'invoke', 'optional'],
    [[false, false, true], [false, true, false], [false, true, false]],
  ],
  ['fold preserves defined leaf', nav, ['realm', 'optional'], [[true, false, true], [false, false, false]]],
  ['retained realm ends proof', nav, ['probe', 'optional'], [[false, false, true], null]],
  ['retained realm is not an absorbed callee', nav, ['probe', 'call'], [[false, false, true], null]],
  ['realm after user read is not folded', nav, ['read', 'realm'], [[false, false, true], [false, false, false]]],
  ['foreign owner ends tail', nav, ['foreign'], [null]],
  ['dispatch keeps result guard', {}, ['optional'], [null]],
  ['dispatch retains called member', {}, ['read', 'invoke'], [[false, false, false], [false, true, false]]],
  ['navigation keeps absent value guard', value, ['optional', 'optional'], [[false, true, false], [false, true, false]]],
  ['navigation stops after unbacked read', value, ['probe', 'optional'], [[false, true, false], null]],
  ['defined navigation spends optional erase', { alwaysDefined: true }, ['optional', 'optional'], [[false, false, true], null]],
  ['fold returns optional erase', { alwaysDefined: true }, ['realm', 'optional'], [[true, false, true], [false, false, false]]],
]) {
  const records = input.map(key => ({ ...steps[key] }));
  const before = structuredClone(records);
  const plan = createGuardTailPlanner(options);
  checkDeep(name, records.map(step => {
    const result = plan(step);
    return result && [result.folded, result.optional, result.absorbWrappers];
  }), expected);
  checkDeep(`${ name }/source unchanged`, records, before);
  checkDeep(`${ name }/independent climb`, records.map(createGuardTailPlanner(options))
    .map(result => result && [result.folded, result.optional, result.absorbWrappers]), expected);
}

for (const [name, source, options, expected] of [
  ['dotted', 'globalThis.self', {}, 'self'],
  ['literal', 'globalThis["self"]', {}, 'self'],
  ['optional closed', 'globalThis?.self', { allowOptional: false }, null],
  ['optional proven', 'globalThis?.self', { allowOptional: true }, 'self'],
  ['effectful key', 'globalThis[(effect(), "self")]', {}, null],
  ['retained key read', 'globalThis[(effect(), "self")]', { allowSideEffectKeys: true }, 'self'],
  ['foreign key', 'globalThis.other', {}, null],
  ['root is not a hop', 'globalThis', {}, null],
]) runBoth(name, `const value = ${ source };`, (adapter, program, label) => {
  const path = adapter.pickPath(program, 'VariableDeclarator');
  const node = path.node.init;
  const hop = node.type === 'ChainExpression' ? node.expression : node;
  const before = JSON.stringify(program.node);
  check(label, pristineRealmHopKey(hop, { adapter, scope: path.scope, path }, options), expected);
  check(
    `${ label }/mutation`,
    pristineRealmHopKey(
      hop,
      { adapter: { isMutatedStatic: () => true }, scope: path.scope, path },
      options,
    ),
    null,
  );
  check(`${ label }/no mutation`, JSON.stringify(program.node), before);
});

for (const [name, expression, guarded, prelude = '', tail = []] of [
  ['defined leaf', 'globalThis.self', false],
  ['probe below leaf', 'globalThis.window?.self', true],
  ['defined root optional', 'globalThis?.self', false],
  ['sequence guard', '(effect(), globalThis.window)?.self', true],
  ['alias guard', 'realm?.self', true, 'const realm = globalThis.window;'],
  ['root guard folds its continuation', 'realm?.self.window', true, 'const realm = globalThis.window?.self;'],
  ['hop guard retains its terminal probe', 'globalThis.window?.self.window', true, '', ['window']],
]) runBoth(name, `${ prelude } const value = ${ expression };`, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'value');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const before = JSON.stringify(program.node);
  const plan = planProvenNavGuardCollapse({
    rootNode: unwrapRuntimeExpr(path.node.init),
    scope: path.scope,
    adapter,
    path,
    allowUndefinableRoot: true,
    allowSequenceRoot: true,
    descendSequenceTail: true,
    resolvePure: ({ name: globalName }) => ['globalThis', 'self'].includes(globalName)
      ? { entry: globalName, hintName: globalName } : null,
  });
  check(`${ label }/plan exists`, !!plan, true);
  check(`${ label }/guard`, navPlanNeedsGuard(plan), guarded);
  checkDeep(`${ label }/retained tail`, plan.hops.slice(plan.collapseIdx + 1).map(hop => hop.name), tail);
  check(`${ label }/source unchanged`, JSON.stringify(program.node), before);
});
check('no plan owes no guard', navPlanNeedsGuard(null), false);

for (const [name, expression, expected, mutated = false, backed = true] of [
  ['backed hop', 'root.self', 'root'],
  ['backed prefix', 'root.self.globalThis', 'root'],
  ['literal hop', 'root["self"]', 'root'],
  ['alias key stays structural', 'root[key]', null],
  ['effectful key stays', 'root[(effect(), "self")]', null],
  ['live optional stays', 'root?.self', null],
  ['mutated hop stays', 'root.self', null, true],
  ['unbacked hop stays', 'root.self', null, false, false],
]) runBoth(name, `const key = 'self'; const value = ${ expression };`, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'value');
  const node = unwrapRuntimeExpr(path.node.init);
  const before = JSON.stringify(program.node);
  const base = realmHopRunBase(node, {
    adapter: { isMutatedStatic: () => mutated },
    path,
    resolvePure: () => backed ? { entry: 'self' } : null,
  });
  check(`${ label }/narrow base`, base?.name ?? null, expected);
  check(`${ label }/source unchanged`, JSON.stringify(program.node), before);
});

const firstClimb = createGuardTailPlanner(nav);
const secondClimb = createGuardTailPlanner(held);
check('first climb erases defined optional', firstClimb(steps.optional).optional, false);
check('interleaved absent leaf keeps its boundary', secondClimb(steps.optional), null);
check('first climb retained its own boundary', firstClimb(steps.optional), null);
const longClimb = createGuardTailPlanner(nav);
for (let index = 0; index < 64; index++) {
  check(`realm prefix step ${ index }`, longClimb(steps.realm).folded, true);
}
check('folded prefix leaves the next receiver defined', longClimb(steps.optional).optional, false);
check('long prefix still stops at the second guard', longClimb(steps.optional), null);

for (const [expression, end] of [
  ['root?.head.middle.end', 'end'],
  ['root?.head()!.end', 'end'],
  ['root?.head()', 'call'],
  ['(root?.head.middle).end', 'middle'],
  ['(root?.head).end', null],
  ['table[root?.head].end', null],
  ['consume(root?.head).end', null],
  ['delete root?.head.end', 'end'],
]) runBoth(`open continuation/${ expression }`, expression, (parser, program, label) => {
  const type = parser.name === 'babel' ? 'OptionalMemberExpression' : 'MemberExpression';
  const path = parser.pickPath(program, type, item => item.node.property.name === 'head');
  const last = openContinuationEnd(path.node, path.parentPath);
  const expected = end === 'call' ? path.parentPath : end && parser.pickPath(program, type, item => item.node.property.name === end);
  if (end) check(`${ label }/source reader`, !!expected, true);
  check(label, last?.node ?? null, expected?.node ?? null);
});

for (const [expression, seal, bindMember, optionalCall, deleted, called] of [
  ['globalThis.window?.self.box', null, null, false, false, false],
  ['globalThis.window?.self(1)', null, null, false, false, true],
  ['(globalThis.window?.self)(1)', null, null, false, false, false],
  ['(globalThis.window?.self?.box)()', 'box', null, false, false, false],
  ['(globalThis.window?.self.box)()', null, 'box', false, false, false],
  ['(globalThis.window?.self.box)?.()', null, null, true, false, false],
  ['(globalThis.window?.self.box)`tag`', null, 'box', false, false, false],
  ['(globalThis.window?.self[key].fn)()', null, 'fn', false, false, false],
  ['(globalThis.window?.self.String!.raw)`tag`', null, 'raw', false, false, false],
  ['consume(globalThis.window?.self.box)', null, null, false, false, false],
  ['delete globalThis.window?.self.box', null, null, false, true, false],
  ['delete (globalThis.window?.self).box', null, null, false, true, false],
  ['delete (0, globalThis.window?.self).box', null, null, false, true, false],
  ['delete (effect(), globalThis.window?.self).box', null, null, false, true, false],
]) runBoth(`claim continuation/${ expression }`, `const result = ${ expression };`, (parser, program, label) => {
  const type = parser.name === 'babel' ? 'OptionalMemberExpression' : 'MemberExpression';
  const path = parser.pickPath(program, type, item => item.node.property.name === 'self');
  const before = JSON.stringify(program.node);
  const plan = planGuardedClaimTail(path);
  check(`${ label }/sealed reference`, plan.sealedTail?.property.name ?? null, seal);
  check(`${ label }/sealed bind member`, plan.sealedBindMember?.property.name ?? null, bindMember);
  check(`${ label }/sealed optional call`, !!plan.sealedOptionalCall, optionalCall);
  check(`${ label }/delete operand`, !!plan.deleteHost, deleted);
  check(`${ label }/plain invocation`, !!plan.call, called);
  check(`${ label }/absorption`, plan.absorb, !seal && !deleted);
  if (called) check(`${ label }/call slot identity`, plan.call, path.parentPath);
  check(`${ label }/source intact`, JSON.stringify(program.node), before);
  const tail = plan.sealedTail;
  const original = tail && { ...tail };
  retainSealedClaimTail(tail, type);
  if (tail) {
    check(`${ label }/live source member`, parser.pickPath(program, type, item => item.node === tail).node, tail);
    checkDeep(`${ label }/only optional spelling changes`, tail, { ...original, type, optional: true });
  } else {
    check(`${ label }/no source edit`, JSON.stringify(program.node), before);
  }
});

for (const alwaysDefined of [false, true]) runBoth(
  `defined sealed realm tail/${ alwaysDefined }`,
  '(globalThis?.self.window)();',
  (parser, program, label) => {
    const type = parser.name === 'babel' ? 'OptionalMemberExpression' : 'MemberExpression';
    const path = parser.pickPath(program, type, item => item.node.property.name === 'self');
    const before = JSON.stringify(program.node);
    const plan = planGuardedClaimTail(path, {
      alwaysDefined,
      resolvePure: ({ name }) => name === 'window' ? null : { entry: name },
    });
    check(`${ label }/sealed tail`, plan.sealedTail?.property.name ?? null, null);
    check(`${ label }/sealed bind member`, plan.sealedBindMember?.property.name ?? null, alwaysDefined ? null : 'window');
    check(`${ label }/absorption`, plan.absorb, true);
    check(`${ label }/source unchanged`, JSON.stringify(program.node), before);
  },
);

for (const expression of ['delete (held = globalThis).window', 'delete (effect(), globalThis).window']) {
  runBoth(`carried root delete/${ expression }`, `let held; ${ expression };`, (parser, program, label) => {
    const path = parser.pickPath(program, 'Identifier', item => item.node.name === 'globalThis');
    const before = JSON.stringify(program.node);
    const plan = planGuardedClaimTail(path);
    check(`${ label }/delete owns the carried root`, plan.deleteHost, true);
    check(`${ label }/delete is not absorbed`, plan.absorb, false);
    check(`${ label }/source unchanged`, JSON.stringify(program.node), before);
  });
}

finish();
