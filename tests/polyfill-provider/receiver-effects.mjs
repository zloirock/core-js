// Receiver evaluation is shared even when a host has already prepared its guard.
import {
  planReceiverEffects,
  planSymbolReceiverRoot,
} from '../../packages/core-js-polyfill-provider/detect-usage/guard-preparation.js';
import { classifyReceiverSE, peelNestedSequenceExpressions, unwrapRuntimeExpr } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import {
  cloneNode,
  hostSlot,
  hostSlotNode,
  identifier,
  planMethodCall,
  planOptionalMethodCall,
  renderReceiverEffects,
  renderReceiverMemo,
  renderSymbolReceiverRoot,
  sequenceExpression,
} from '../../packages/core-js-polyfill-provider/render.js';
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { createChecker } from './harness.mjs';

const { check, checkDeep, finish, runBoth } = createChecker('receiver-effects');

for (const [name, prelude, expression, capture, firstEffects] of [
  ['quiet receiver', 'const rows = [];', 'rows["at"]', false, []],
  ['stable receiver before key', 'const rows = [];', 'rows[(key(), "at")]', false, ['rows', 'key()']],
  ['getter receiver', '', 'box.rows[(key(), "at")]', true, ['capture', 'key()']],
  ['key replaces receiver', 'let rows = [];', 'rows[(rows = other, "at")]', true, ['capture', 'rows = other']],
  ['receiver prefix only', 'const rows = [];', '(first(), rows)["at"]', false, []],
  ['receiver and key prefixes', 'const rows = [];', '(first(), rows)[(key(), "at")]', false, ['first()', 'rows', 'key()']],
  ['hidden literal', '', '[1][(key(), "at")]', false, ['key()']],
  ['literal reads before key', 'let value = 1;', '[value][(value = 2, "at")]', true, ['capture', 'value = 2']],
]) runBoth(name, `${ prelude } const result = ${ expression };`, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'result');
  const member = unwrapRuntimeExpr(path.node.init);
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const receiver = member.object;
  const receiverEffects = peelNestedSequenceExpressions(receiver).prefix;
  const keyEffects = peelNestedSequenceExpressions(member.property).prefix;
  const sideEffects = [...receiverEffects, ...keyEffects];
  const ctx = { scope: path.scope, path, adapter };
  const input = {
    receiver,
    sideEffects,
    receiverEffectCount: receiverEffects.length,
    seMode: classifyReceiverSE(receiver, false, sideEffects),
    receiverReads: 1,
    ctx,
  };
  const before = JSON.stringify(program.node);
  const plan = planReceiverEffects(input);
  planReceiverEffects(input); // An ignored query must not prime the next decision.
  const repeated = planReceiverEffects(input);
  check(`${ label } capture`, !!plan.capture, capture);
  check(`${ label } repeat capture`, !!repeated.capture, capture);
  check(`${ label } source unchanged`, JSON.stringify(program.node), before);
  check(`${ label } receiver identity`, repeated.receiver, plan.receiver);
  let allocations = 0;
  const product = renderReceiverEffects(plan, {
    mintRef() { allocations++; return '_held'; },
    embed: cloneNode,
  });
  check(`${ label } allocations only on apply`, allocations, capture ? 1 : 0);
  if (capture) check(`${ label } capture supplies the repeated read`, product.receiver.name, '_held');
  const source = `${ prelude } const result = ${ expression };`;
  checkDeep(`${ label } ordered reads`, product.effects?.map(node => node.type === 'AssignmentExpression'
    && node.left.name === '_held' ? 'capture' : source.slice(node.start, node.end)) ?? [], firstEffects);
});

runBoth('capture order belongs to the rendered first read', 'first(); const result = box.rows[(key(), "at")];', (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator');
  const member = unwrapRuntimeExpr(path.node.init);
  const first = parser.pickPath(program, 'CallExpression', item => item.node.callee?.name === 'first').node;
  const [key] = peelNestedSequenceExpressions(member.property).prefix;
  const plan = planReceiverEffects({ receiver: member.object, sideEffects: [key], receiverReads: 1 });
  let capture;
  const hooks = {
    mintRef: () => '_held',
    embed: hostSlot,
    recordCapture(node) { capture = node; return node; },
  };
  const product = renderReceiverEffects(plan, hooks);
  check(`${ label } capture holds the receiver`, hostSlotNode(capture.right), member.object);
  check(`${ label } role and first effect share identity`, product.effects[0], capture);
  check(`${ label } receiver key remains after capture`, hostSlotNode(product.effects[1]), key);
  const prefixed = renderReceiverEffects({ ...plan, prefixEffects: [first] }, hooks);
  check(`${ label } prefix, capture and key count`, prefixed.effects.length, 3);
  check(`${ label } prefix precedes capture`, hostSlotNode(prefixed.effects[0]), first);
  check(`${ label } capture follows the prefix`, prefixed.effects[1], capture);
  check(`${ label } key follows capture`, hostSlotNode(prefixed.effects[2]), key);
  const suppliedMemo = renderReceiverMemo(plan, hooks);
  const withMemo = renderReceiverEffects({ ...plan, prefixEffects: [first] }, {
    memo: suppliedMemo,
    embed: hostSlot,
    mintRef() { throw new Error('A supplied memo must not allocate another capture'); },
  });
  check(`${ label } supplied memo keeps the same repeated read`, hostSlotNode(withMemo.receiver).name, '_held');
  check(`${ label } supplied memo keeps prefix, capture and key`, withMemo.effects.length, 3);
  check(`${ label } supplied memo keeps prefix before capture`, hostSlotNode(withMemo.effects[0]), first);
  check(`${ label } supplied memo reuses its firstRead`, withMemo.effects[1], suppliedMemo.firstRead);
  check(`${ label } supplied memo keeps key after capture`, hostSlotNode(withMemo.effects[2]), key);
  const prepared = renderReceiverEffects({
    ...plan,
    capture: false,
    firstReceiver: sequenceExpression([capture, identifier('_held')]),
    receiver: identifier('_held'),
  }, { mintRef() { throw new Error('A prepared receiver must not allocate another capture'); } });
  check(`${ label } prepared receiver remains the original base`, prepared.receiver.name, '_held');
  check(`${ label } an unowned first write remains an ordinary effect`, prepared.effects[0], capture);
});

runBoth('symbol source slots', 'const rows = []; const result = (first(), rows)[(key(), Symbol.iterator)];', (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'result');
  const member = unwrapRuntimeExpr(path.node.init);
  const receiver = member.object;
  const [first] = peelNestedSequenceExpressions(receiver).prefix;
  const [key] = peelNestedSequenceExpressions(member.property).prefix;
  const input = { receiver, sideEffects: [first, key], receiverEffectCount: 1 };
  const before = JSON.stringify(program.node);
  const guarded = planReceiverEffects({ ...input, guarded: true });
  check(`${ label } guard owns the first value`, guarded.receiver, receiver);
  checkDeep(`${ label } guard only replays key`, guarded.effects, [key]);
  const invocation = planMethodCall({ ...input, optional: true });
  check(`${ label } optional invocation remains optional`, invocation.optional, true);
  checkDeep(`${ label } optional invocation keeps its key`, invocation.keyEffects, [key]);
  checkDeep(
    `${ label } detached prefix precedes the lookup`,
    planMethodCall({
      ...input,
      receiver: peelNestedSequenceExpressions(receiver).tail,
    }).prefixEffects,
    [first],
  );
  checkDeep(
    `${ label } prepared guard removes receiver harvest`,
    planReceiverEffects({
      receiver,
      sideEffects: [first, key],
      receiverEffectCount: 1,
      guarded: true,
    }).effects,
    [key],
  );
  checkDeep(
    `${ label } already suppressed harvest stays single`,
    planReceiverEffects({
      receiver,
      sideEffects: [key],
      receiverEffectCount: 1,
      guarded: true,
      seMode: 'suppress',
    }).effects,
    [key],
  );
  check(`${ label } source unchanged`, JSON.stringify(program.node), before);

  for (const keep of [false, true]) for (const optional of [false, true]) for (const keyed of [false, true]) {
    const root = { rootName: 'globalThis', keepRoot: keep ? receiver : null, droppedSe: [first], isOptionalAccess: optional };
    let imports = 0;
    const options = {
      sideEffects: keyed ? [key] : null,
      resolvePure: () => ({ entry: 'global-this', hintName: 'globalThis' }),
    };
    const plan = planSymbolReceiverRoot(root, options);
    checkDeep(`${ label }/receiver channel/${ keep }/${ optional }/${ keyed }`, plan.receiverEffects, keyed && !optional ? [] : [first]);
    planSymbolReceiverRoot(root, options);
    const name = `${ label }/keep ${ keep }/optional ${ optional }/key ${ keyed }`;
    check(`${ name } query does not import`, imports, 0);
    const product = renderSymbolReceiverRoot(plan, {
      injectImport() { imports++; return '_realm'; },
      embed: hostSlot,
    });
    check(`${ name } import only for replaced root`, imports, keep ? 0 : 1);
    check(`${ name } kept absence is guarded`, product.optional, keep && optional);
    check(`${ name } receiver effect count`, product.receiverEffectCount, keyed && !optional ? 1 : 0);
    checkDeep(`${ name } prefix channel`, product.sideEffects?.map(hostSlotNode) ?? [], keyed ? optional ? [key] : [first, key] : []);
    check(`${ name } first effect stays in source`, root.droppedSe[0], first);
  }
  let resolutions = 0;
  check(
    `${ label } no root has no query`,
    planSymbolReceiverRoot(null, {
      resolvePure() { resolutions++; return null; },
    }),
    null,
  );
  check(`${ label } cheap refusal`, resolutions, 0);
  check(
    `${ label } unavailable root refuses`,
    planSymbolReceiverRoot({ rootName: 'globalThis' }, {
      resolvePure: () => null,
    }),
    null,
  );
  check(`${ label } source still unchanged`, JSON.stringify(program.node), before);
});

for (const [kind, source] of [['member', 'box?.rows'], ['call', 'box.rows?.()']]) {
  runBoth(`symbol live ${ kind } guard`, `const result = ${ source }[Symbol.iterator]?.();`, (parser, program, label) => {
    const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'result');
    const call = unwrapRuntimeExpr(path.node.init);
    const member = unwrapRuntimeExpr(call.callee);
    const before = JSON.stringify(program.node);
    const lookup = planOptionalMethodCall({ callee: member, call });
    check(`${ label } lookup retains first receiver`, lookup.firstReceiver, member.object);
    const invoke = planMethodCall({ receiver: member.object, args: call.arguments, optional: call.optional });
    check(`${ label } invocation guards the method`, invoke.optional, true);
    check(`${ label } query preserves the source`, JSON.stringify(program.node), before);
  });
}

runBoth('capture in a computed lookup', 'let held; (held = get())[(key(), "at")];', (parser, program, label) => {
  const path = parser.pickPath(program, 'MemberExpression', item => item.node.computed);
  const receiver = unwrapRuntimeExpr(path.node.object);
  const [key] = peelNestedSequenceExpressions(path.node.property).prefix;
  for (const generated of [false, true]) {
    const plan = planReceiverEffects({
      receiver,
      sideEffects: [key],
      receiverReads: 1,
      ctx: { injectorState: { isOwnPassGeneratedName: name => generated && name === 'held' } },
    });
    check(`${ label }/${ generated }: source evaluated first`, plan.firstReceiver, receiver);
    check(`${ label }/${ generated }: capture user-writable value`, plan.capture, !generated);
    check(`${ label }/${ generated }: only a generated binding can be reused`, plan.receiver, generated ? receiver.left : receiver);
    checkDeep(`${ label }/${ generated }: key stays after the capture`, plan.keyEffects, [key]);
  }
});

runBoth('symbol split key order', 'const result = box?.rows[Symbol.iterator];', (parser, program, label) => {
  const prefix = { type: 'CallExpression', callee: { type: 'Identifier', name: 'prefix' }, arguments: [] };
  const key = { type: 'CallExpression', callee: { type: 'Identifier', name: 'key' }, arguments: [] };
  const tail = { type: 'Identifier', name: '_prepared' };
  const prepared = { type: 'SequenceExpression', expressions: [prefix, tail] };
  const sequencePlan = planReceiverEffects({
    receiver: prepared,
    sideEffects: [key],
    receiverReads: 1,
    ctx: { injectorState: { isOwnPassGeneratedName: name => name === '_prepared' } },
  });
  const rendered = renderReceiverEffects(sequencePlan, {
    mintRef() { throw new Error('A stable prepared tail does not need another capture'); },
  });
  checkDeep(`${ label } prepared prefix runs before key`, rendered.effects, [prefix, tail, key]);
  check(`${ label } prepared stable tail is reused`, rendered.receiver, tail);
});

runBoth('detached prefix precedes a getter capture', 'const result = (first(), box.rows)[(key(), "at")];', (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator');
  const member = unwrapRuntimeExpr(path.node.init);
  const sequence = peelNestedSequenceExpressions(member.object);
  const [first] = sequence.prefix;
  const [key] = peelNestedSequenceExpressions(member.property).prefix;
  const plan = planReceiverEffects({
    receiver: sequence.tail,
    sideEffects: [first, key],
    receiverEffectCount: 1,
    receiverReads: 1,
  });
  check(`${ label }/capture`, plan.capture, true);
  check(`${ label }/first read`, plan.firstReceiver, sequence.tail);
  checkDeep(`${ label }/prefix`, plan.prefixEffects, [first]);
  checkDeep(`${ label }/key`, plan.keyEffects, [key]);
});

finish();
