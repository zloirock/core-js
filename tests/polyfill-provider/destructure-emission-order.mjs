// Live residuals and captured receivers retain their order after child rewrites.
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import {
  assignmentNeedsReceiverMemo,
  buildNestedDestructurePlan,
  orderDestructureParts,
  partitionDestructureReads,
  releasedDestructureCaptureTail,
  symbolIteratorMemberTarget,
} from '../../packages/core-js-polyfill-provider/detect-usage/destructure-plan.js';
import {
  destructureDefaultAfterResidual,
  destructureResidualFirst,
  orderedClaimCapture,
  planNestedKeyedPatternCapture,
} from '../../packages/core-js-polyfill-provider/detect-usage/destructure.js';
import { renderNestedKeyedPatternCapture } from '../../packages/core-js-polyfill-provider/destructure-host-shape.js';
import { peelTransparentExpr } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { createChecker } from './harness.mjs';

const { check, checkDeep, finish, runBoth } = createChecker('destructure-emission-order');

function context(parser, path) {
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  return { scope: path.scope, path, adapter };
}

runBoth(
  'flat, nested, kept keys and guarded reads retain their obligations',
  'const { from: flat, other, Array: { of: nested }, [(key(), "Map")]: keyed, after } = globalThis;',
  (parser, program, label) => {
    const host = parser.pickPath(program, 'VariableDeclarator');
    const sourceProps = [...host.node.id.properties];
    const [flat, other, hop, keyed, guarded] = sourceProps;
    const reads = [
      { prop: flat, name: 'flat' },
      { prop: hop.value.properties[0], chain: [{ hopProp: hop }], name: 'nested' },
      { prop: keyed, sentinel: true, name: 'keyed' },
      { prop: guarded, guardDetach: 'after', name: 'guarded' },
    ];
    const ctx = context(parser, host);
    const before = JSON.stringify(host.node);
    const partition = partitionDestructureReads(reads, () => ctx);
    checkDeep(`${ label } early reads`, partition.before.map(read => read.name), ['flat']);
    checkDeep(`${ label } late reads`, partition.after.map(read => read.name), ['nested', 'keyed', 'guarded']);
    check(`${ label } key needs its native evaluation`, partition.keyFirst, true);
    const residual = { source: other, name: 'residual' };
    function names(parts, residuals, facts = {}) {
      return orderDestructureParts(parts, residuals, { sourceProps, ...facts }).map(part => part.name);
    }
    checkDeep(`${ label } key before lookup`, names(partition, [residual]), ['residual', 'flat', 'nested', 'keyed', 'guarded']);
    const quiet = partitionDestructureReads(reads.filter(read => read.name !== 'keyed'), () => ctx);
    checkDeep(`${ label } quiet residual`, names(quiet, [residual]), ['flat', 'residual', 'nested', 'guarded']);
    checkDeep(`${ label } running initializer`, names(quiet, [residual], { initRuns: true }), ['residual', 'flat', 'nested', 'guarded']);
    checkDeep(
      `${ label } initializer already captured`,
      names(quiet, [residual], { initRuns: true, captured: true }),
      ['flat', 'residual', 'nested', 'guarded'],
    );
    const anchors = [{ ...residual, anchored: true }, { source: hop, anchored: true, name: 'hop residual' }];
    checkDeep(`${ label } split anchored slots`, names(quiet, anchors), ['flat', 'residual', 'nested', 'hop residual', 'guarded']);
    checkDeep(
      `${ label } an anchored key still precedes its read`,
      names(partition, anchors),
      ['residual', 'hop residual', 'flat', 'nested', 'keyed', 'guarded'],
    );
    checkDeep(
      `${ label } full consume ignores registration order`,
      names({ before: [reads[3], reads[0]], after: [reads[1]] }, []),
      ['flat', 'nested', 'guarded'],
    );
    checkDeep(
      `${ label } earliest retained source slot`,
      names(quiet, [{ sourceProps: [other, guarded], anchored: true, name: 'residual' }]),
      ['flat', 'residual', 'nested', 'guarded'],
    );
    checkDeep(
      `${ label } a synthetic slot follows known source slots`,
      names({ before: [{ name: 'synthetic' }, reads[0]], after: [] }, []),
      ['flat', 'synthetic'],
    );
    checkDeep(`${ label } speculative query does not reorder records`, reads.map(read => read.name), ['flat', 'nested', 'keyed', 'guarded']);
    check(`${ label } source unchanged`, JSON.stringify(host.node), before);
    keyed.key = flat.key;
    check(`${ label } a later key rewrite is read live`, partitionDestructureReads(reads, () => ctx).keyFirst, false);
  },
);

runBoth(
  'declaration groups retain initializer, capture and source-slot prerequisites',
  'const { keep, Array: { of: nested }, from: flat, [(key(), "Map")]: keyed, last } = getRealm();',
  (parser, program, label) => {
    const host = parser.pickPath(program, 'VariableDeclarator');
    const sourceProps = [...host.node.id.properties];
    const [keep, hop, flat, keyed, last] = sourceProps;
    const ctx = context(parser, host);
    const reads = [
      { prop: flat, name: 'flat' },
      { prop: hop.value.properties[0], chain: [{ hopProp: hop }], readsReceiver: true, name: 'nested' },
      { prop: last, guardDetach: 'after', name: 'guard' },
    ];
    const before = JSON.stringify(host.node);
    const partition = partitionDestructureReads(reads, () => ctx, { grouped: true });
    const residual = { name: 'residual' };
    checkDeep(
      `${ label } nested receiver orders its whole group`,
      orderDestructureParts(partition, [residual]).map(part => part.name),
      ['residual', 'flat', 'nested', 'guard'],
    );
    reads[1].readsReceiver = false;
    const quiet = partitionDestructureReads(reads, () => ctx, { grouped: true });
    checkDeep(
      `${ label } receiverless nested read does not move the group`,
      orderDestructureParts(quiet, [residual]).map(part => part.name),
      ['flat', 'nested', 'residual', 'guard'],
    );
    const keyedReads = [{ prop: keyed, sentinel: true, name: 'keyed' }, ...reads];
    checkDeep(
      `${ label } effectful key keeps registration order within its group`,
      orderDestructureParts(partitionDestructureReads(keyedReads, () => ctx, { grouped: true }), [residual])
        .map(part => part.name),
      ['residual', 'keyed', 'flat', 'nested', 'guard'],
    );
    check(`${ label } running live initializer`, destructureResidualFirst(reads, { ...ctx, init: host.node.init }), true);
    check(
      `${ label } whole initializer already captured`,
      destructureResidualFirst(reads, { ...ctx, init: host.node.init, captured: true }),
      false,
    );
    check(`${ label } quiet initializer`, destructureResidualFirst(reads, { ...ctx, init: flat.key }), false);
    reads[0].captureInResidual = true;
    check(
      `${ label } a slot capture still runs in its residual`,
      destructureResidualFirst(reads, { ...ctx, init: host.node.init, captured: true }),
      true,
    );
    delete reads[0].captureInResidual;
    reads[0].defaultAfterResidual = true;
    check(
      `${ label } a live default follows its preceding residual`,
      destructureResidualFirst(reads, { ...ctx, init: host.node.init, captured: true }),
      true,
    );
    delete reads[0].defaultAfterResidual;
    const anchor = { anchored: true, pattern: { type: 'ObjectPattern', properties: [keep] }, sourceProps, initRuns: false };
    check(`${ label } earlier anchored source slot`, destructureResidualFirst(reads, anchor), true);
    anchor.pattern.properties = [last];
    check(`${ label } later anchored source slot`, destructureResidualFirst(reads, anchor), false);
    anchor.pattern.properties = [keep];
    check(
      `${ label } unanchored residual keeps its native position`,
      destructureResidualFirst(reads, { ...anchor, anchored: false }),
      false,
    );
    check(`${ label } source untouched by all order questions`, JSON.stringify(host.node), before);
    keyedReads[0].seKey = true;
    keyed.key = flat.key;
    check(
      `${ label } a deferred group retains its source key proof`,
      partitionDestructureReads(keyedReads, () => ctx, { grouped: true }).keyFirst,
      true,
    );
    check(`${ label } a live assignment asks its current key`, partitionDestructureReads(keyedReads, () => ctx).keyFirst, false);
  },
);

for (const size of [64, 128]) runBoth(
  `source-order lookup cost/${ size }`,
  `const { ${ Array.from({ length: size }, (_, index) => `p${ index }`).join(', ') } } = source;`,
  (parser, program, label) => {
    const { properties } = parser.pickPath(program, 'VariableDeclarator').node.id;
    let reads = 0;
    const sourceProps = new Proxy(properties, {
      get(target, key, receiver) {
        if (typeof key === 'string' && /^\d+$/.test(key)) reads++;
        return Reflect.get(target, key, receiver);
      },
    });
    const parts = properties.map(source => ({ source })).reverse();
    checkDeep(
      `${ label } original order`,
      orderDestructureParts({ before: parts, after: [] }, [], { sourceProps })
        .map(part => part.source),
      properties,
    );
    check(`${ label } no repeated scans of source slots`, reads <= size, true);
  },
);

for (const [receiver, setup, reusable] of [
  ['rows', 'const rows = [];', true],
  ['this', '', true],
  ['rows', 'let rows = []; function rebind() { rows = other; }', false],
  ['holder.rows', '', false],
  ['getRows()', '', false],
  ['[1, 2]', '', false],
  ['flag ? globalThis : globalThis', '', true],
]) runBoth(
  `assignment capture/${ receiver }/${ setup }`,
  `function read(flag) { ${ setup } let first, second, other; ({ at: first, includes: second, other } = ${ receiver }); }`,
  (parser, program, label) => {
    const host = parser.pickPath(program, 'AssignmentExpression', path => path.node.left.type === 'ObjectPattern');
    const paths = host.get('left').get('properties');
    const reads = paths.slice(0, 2).map(path => ({ prop: path.node, metaPath: path, readsReceiver: true }));
    const ctx = context(parser, host);
    host.node.left.properties.splice(0, 2);
    const before = JSON.stringify(host.node);
    check(`${ label } residual shares the capture`, assignmentNeedsReceiverMemo(host.node, reads.slice(0, 1), ctx), !reusable);
    check(`${ label } multiple extractions share the capture`, assignmentNeedsReceiverMemo(host.node, reads, ctx), !reusable);
    check(`${ label } receiverless extraction`, assignmentNeedsReceiverMemo(host.node, reads.map(read => ({ ...read, readsReceiver: false })), ctx), false);
    check(
      `${ label } a queued default can rebind the source even when the name alone looks reusable`,
      assignmentNeedsReceiverMemo(host.node, [reads[0], { ...reads[1], needsMemo: true }], ctx),
      true,
    );
    check(`${ label } speculative capture query`, JSON.stringify(host.node), before);
    host.node.left.properties = [];
    check(`${ label } sole remaining reader`, assignmentNeedsReceiverMemo(host.node, reads.slice(0, 1), ctx), false);
    check(`${ label } two remaining readers`, assignmentNeedsReceiverMemo(host.node, reads, ctx), !reusable);
    if (receiver === '[1, 2]') {
      check(
        `${ label } native literal overwrites keep their receiver`,
        assignmentNeedsReceiverMemo(host.node, reads.map(read => ({ ...read, keepSentinelBinding: true })), ctx),
        false,
      );
    }
  },
);

for (const [receiver, released] of [['rows', true], ['holder.rows', false], ['getRows()', false], ['Array.prototype', true], ['[1, 2]', false]]) {
  runBoth(`completed capture/${ receiver }`, `const rows = []; const held = (effect(), ${ receiver });`, (parser, program, label) => {
    const host = parser.pickPath(program, 'VariableDeclarator', path => path.node.id.name === 'held');
    const init = peelTransparentExpr(host.node.init);
    const ctx = context(parser, host);
    const before = JSON.stringify(init);
    const tail = releasedDestructureCaptureTail(init, ctx);
    check(`${ label } shared reuse proof`, !!tail, released);
    if (released) check(`${ label } original tail identity`, tail, init.expressions.at(-1));
    check(`${ label } prefix remains owned by source`, JSON.stringify(init), before);
    check(`${ label } no completed sequence capture`, releasedDestructureCaptureTail(init.expressions.at(-1), ctx), null);
  });
}

for (const [target, sibling, accepted, key = 'Symbol.iterator'] of [
  ['sink.method', ', other', true],
  ['sink[key()]', ', other', false],
  ['sink[key()]', '', true],
  ['sink.method = fallback', ', other', false],
  ['getSink().method', '', false],
  ['sink.method', ', other', false, '(effect(), Symbol.iterator)'],
]) runBoth(
  `iterator write target/${ target }/${ sibling }`,
  `let other; ({ [${ key }]: ${ target }${ sibling } } = globalThis);`,
  (parser, program, label) => {
    const host = parser.pickPath(program, 'AssignmentExpression');
    const [prop] = host.node.left.properties;
    const before = JSON.stringify(host.node);
    const targetNode = symbolIteratorMemberTarget(prop, 'get-iterator-method', { hostPattern: host.node.left, ctx: context(parser, host) });
    check(`${ label } ordered target admission`, !!targetNode, accepted);
    if (accepted) check(`${ label } original target identity`, targetNode, prop.value);
    check(`${ label } unrelated instance leaf`, symbolIteratorMemberTarget(prop, 'instance/at', { hostPattern: host.node.left }), null);
    check(`${ label } read-only query`, JSON.stringify(host.node), before);
  },
);

runBoth(
  'an iterator member write shares the ordered constructor plan',
  '({ Set: { customSet: sink.left }, [Symbol.iterator]: sink.middle, Map: { customMap: sink.right } } = globalThis);',
  (parser, program, label) => {
    const host = parser.pickPath(program, 'AssignmentExpression');
    const ctx = context(parser, host);
    const before = JSON.stringify(host.node);
    const plan = buildNestedDestructurePlan({
      declarator: { id: host.node.left, init: host.node.right },
      ...ctx,
      resolvePure: () => null,
      resolveGlobalPolyfill: name => ['Set', 'Map'].includes(name) ? { entry: `${ name.toLowerCase() }/constructor` } : null,
    });
    checkDeep(`${ label } all three source slots`, plan.outerProps.map(part => part.kind), ['anchored', 'consumed', 'anchored']);
    check(`${ label } live member target`, plan.outerProps[1].extractions[0].targetNode, host.node.left.properties[1].value);
    check(`${ label } receiver helper remains selected`, plan.outerProps[1].extractions[0].synth, 'symbol-iterator');
    check(`${ label } source stays intact`, JSON.stringify(host.node), before);
  },
);

runBoth('fully consumed source groups', 'const { from, of } = Array, after = later();', (parser, program, label) => {
  const host = parser.pickPath(program, 'VariableDeclarator');
  const [first, second] = host.node.id.properties;
  const reads = [{ name: 'second', sourceAt: second.start }, { name: 'first', sourceAt: first.start }];
  const initializers = [{ name: 'initializer' }];
  const snapshot = JSON.stringify(program.node);
  const ordered = orderDestructureParts({ before: reads, after: [], initializers }, []);
  checkDeep(`${ label }/source position survives consumed properties`, ordered.map(part => part.name), ['initializer', 'first', 'second']);
  check(`${ label }/initializer identity`, ordered[0], initializers[0]);
  checkDeep(`${ label }/input not sorted in place`, reads.map(part => part.name), ['second', 'first']);
  check(`${ label }/native host untouched`, JSON.stringify(program.node), snapshot);
});

for (const [keys, servesName, servesFrom, ctor, anchored] of [
  ['from, name', true, false, false, false],
  ['name, from', true, false, false, false],
  ['from, name, of', true, false, false, false],
  ['from, name', false, false, false, false],
  ['from, name', true, true, false, true],
  ['from, name', true, false, true, true],
  ['unknown', false, false, false, false],
]) runBoth(
  `raw anchor/ordered capture/${ keys }/${ servesName }/${ servesFrom }/${ ctor }`,
  `const { Array: { ${ keys } } } = globalThis;`,
  (parser, program, label) => {
    const host = parser.pickPath(program, 'VariableDeclarator');
    const ctx = context(parser, host);
    const original = JSON.stringify(host.node);
    const options = {
      declarator: host.node,
      ...ctx,
      resolvePure: meta => meta.key === 'name' && servesName
        ? { kind: 'instance', entry: 'function/instance/name', hintName: 'name' }
        : meta.key === 'from' && servesFrom ? { kind: 'static', entry: 'array/from', hintName: 'from' } : null,
      resolveGlobalPolyfill: name => ctor && name === 'Array' ? { entry: 'array/constructor', hintName: 'Array' } : null,
    };
    // An ignored query cannot prune the source before the actual consumer gets its slots.
    buildNestedDestructurePlan(options);
    const plan = buildNestedDestructurePlan(options);
    check(`${ label }/anchor admission`, !!plan?.anchor, anchored);
    if (plan) check(`${ label }/original leaf pattern`, plan.pattern, host.node.id.properties[0].value);
    check(`${ label }/source and order unchanged`, JSON.stringify(host.node), original);
  },
);

for (const [pattern, expected] of [
  ['{ at = fallback() }', true],
  ['{ y: { at = fallback() } }', false],
  ['{ y: { other, at = fallback() } }', true],
  ['{ other, y: { at = fallback() } }', true],
]) runBoth(`default order/${ pattern }`, `const ${ pattern } = source;`, (parser, program, label) => {
  const prop = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property', item => item.node.key.name === 'at');
  check(label, destructureDefaultAfterResidual(prop), expected);
  check(`${ label }/key read first`, destructureDefaultAfterResidual(prop, true), true);
});

for (const sibling of ['u: { x } = fallback()', 'other']) for (const defaulted of [false, true]) runBoth(
  `ordered leaf/${ sibling }/${ defaulted }`,
  `const { y: { ${ sibling }, at${ defaulted ? ' = fallback()' : '' }, after = at } } = { y: source };`,
  (parser, program, label) => {
    const host = parser.pickPath(program, 'VariableDeclarator');
    const prop = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property', item => item.node.key.name === 'at');
    const before = JSON.stringify(host.node);
    const args = {
      pattern: host.node.id,
      init: host.node.init,
      prop: prop.node,
      kind: 'instance',
      entry: 'instance/at',
      hostPath: host,
      adapter: context(parser, host).adapter,
    };
    orderedClaimCapture(args);
    const capture = orderedClaimCapture(args);
    check(`${ label }/own level`, capture?.leafPattern, prop.parentPath.node);
    check(`${ label }/single outer hop`, capture?.ancestors.length, 1);
    check(`${ label }/no speculative source edits`, JSON.stringify(host.node), before);
  },
);

for (const assignment of [false, true]) for (const symbol of [false, true]) {
  const pattern = `{ y: { before = note(), ${ symbol ? '[Symbol.iterator]' : 'at' }: read = fallback(), after = read } }`;
  runBoth(
    `ordered default/${ assignment }/${ symbol }`,
    assignment ? `let before, read, after; (${ pattern } = { y: source });` : `const ${ pattern } = { y: source };`,
    (parser, program, label) => {
      const host = parser.pickPath(program, assignment ? 'AssignmentExpression' : 'VariableDeclarator');
      const prop = parser.pickPath(
        program,
        parser.name === 'babel' ? 'ObjectProperty' : 'Property',
        item => item.node.value?.left?.name === 'read',
      );
      const before = JSON.stringify(host.node);
      const capture = orderedClaimCapture({
        pattern: assignment ? host.node.left : host.node.id,
        init: assignment ? host.node.right : host.node.init,
        prop: prop.node,
        kind: 'instance',
        entry: symbol ? 'get-iterator-method' : 'instance/at',
        assignment,
        hostPath: host,
        adapter: context(parser, host).adapter,
      });
      check(`${ label }/own level`, capture?.leafPattern, prop.parentPath.node);
      check(`${ label }/single outer hop`, capture?.ancestors.length, 1);
      check(`${ label }/no speculative source edits`, JSON.stringify(host.node), before);
    },
  );
}

for (const [source, direct] of [
  ['const { y: { other: { q }, at } } = box;', true],
  ['const { y: { at, other: { q } } } = box;', true],
  ['const { y: { other: { q }, at } = fallback } = box;', false],
  ['const { [(effect(), "y")]: { other: { q }, at } } = box;', false],
  ['const { y: { other: { q }, at } } = (effect(), box);', false],
  ['const { y: { other: { q }, at } } = { y: source };', false],
  ['const { y: { other, at } } = box;', false],
]) runBoth('a native nested sibling uses the quiet hop memo of its flat twin', source, (parser, program, label) => {
  const host = parser.pickPath(program, 'VariableDeclarator');
  const before = JSON.stringify(host.node);
  const { id: pattern, init } = host.node;
  const [{ value }] = pattern.properties;
  const leaf = value.type === 'AssignmentPattern' ? value.left : value;
  const plan = planNestedKeyedPatternCapture({
    pattern,
    init,
    prop: leaf.properties.find(prop => prop.key.name === 'at'),
    plansLeaf: true,
    holdsReceiver: true,
  });
  const rendered = renderNestedKeyedPatternCapture(plan, { mintRef: () => 'memo', embed: node => ({ type: 'Wrapped', node }) });
  check(`${ label }/direct read`, rendered.capture.init.type === 'MemberExpression', direct);
  if (direct) {
    check(`${ label }/named receiver crosses the boundary once`, rendered.capture.init.object.node, init);
    check(`${ label }/quiet source key`, rendered.capture.init.property.name, 'y');
    check(`${ label }/memo keeps its target`, rendered.capture.id.node.name, 'memo');
  } else check(`${ label }/original initializer remains captured`, rendered.capture.init.node, init);
  check(`${ label }/source is unchanged`, JSON.stringify(host.node), before);
});

for (const leading of [false, true]) runBoth(
  `a native leaf captures after an earlier root claim/${ leading }`,
  `let q, at, inc; ({ ${ leading ? 'includes: inc, ' : '' }y: { other: { q }, at } } = box);`,
  (parser, program, label) => {
    const host = parser.pickPath(program, 'AssignmentExpression');
    const before = JSON.stringify(host.node);
    const { left: pattern, right: init } = host.node;
    const leaf = pattern.properties.at(-1).value;
    const plan = planNestedKeyedPatternCapture({ pattern, init, prop: leaf.properties[1], plansLeaf: true });
    check(`${ label }/native leaf owns the capture`, plan?.leafPattern, leaf);
    check(`${ label }/single outer hop`, plan?.ancestors.length, 1);
    check(`${ label }/no speculative source edits`, JSON.stringify(host.node), before);
  },
);

for (const claimed of [false, true]) runBoth(
  `a split capture keeps its native sibling in source order/${ claimed }`,
  'const { before, y: { other: { q }, at }, after } = box;',
  (parser, program, label) => {
    const host = parser.pickPath(program, 'VariableDeclarator');
    const before = JSON.stringify(host.node);
    const { id: pattern, init } = host.node;
    const leaf = pattern.properties[1].value;
    const plan = planNestedKeyedPatternCapture({
      pattern,
      init,
      prop: leaf.properties[1],
      plansLeaf: true,
      holdsReceiver: true,
    });
    if (claimed) plan.claimedProps = new Set([pattern.properties[0]]);
    let refs = 0;
    const rendered = renderNestedKeyedPatternCapture(plan, {
      mintRef: () => `memo${ ++refs }`,
      embed: node => ({ type: 'Wrapped', node }),
    });
    check(`${ label }/split selected`, plan.splitCapture, true);
    check(`${ label }/initializer evaluated once`, rendered.capture.init.node, init);
    checkDeep(
      `${ label }/source reads stay ordered`,
      rendered.elements.map(({ declarator }) => declarator.init.type === 'MemberExpression'
        ? declarator.init.property.name : 'leaf'),
      claimed ? ['y', 'leaf', 'after'] : ['before', 'y', 'leaf', 'after'],
    );
    const capture = rendered.elements[claimed ? 0 : 1].declarator;
    check(`${ label }/hop reads shared root`, capture.init.object.name, 'memo2');
    check(`${ label }/hop binds leaf memo`, capture.id.node.name, 'memo1');
    check(`${ label }/native sibling stays in the leaf`, rendered.elements[claimed ? 1 : 2].declarator.id.node, leaf);
    check(`${ label }/source is unchanged`, JSON.stringify(host.node), before);
  },
);

for (const preserveResult of [false, true]) runBoth(
  `a quiet assignment capture keeps its observed RHS/${ preserveResult }`,
  'let q, at; ({ y: { other: { q }, at } } = box);',
  (parser, program, label) => {
    const host = parser.pickPath(program, 'AssignmentExpression');
    const { left: pattern, right: init } = host.node;
    const leaf = pattern.properties[0].value;
    const plan = planNestedKeyedPatternCapture({ pattern, init, prop: leaf.properties[1], plansLeaf: true });
    let refs = 0;
    const rendered = renderNestedKeyedPatternCapture(plan, {
      mintRef: () => `memo${ ++refs }`,
      embed: node => ({ type: 'Wrapped', node }),
      assignment: true,
      preserveResult,
    });
    const [first] = rendered.expression.expressions;
    const capture = preserveResult ? first.right : first;
    check(`${ label }/capture target`, capture.left.node.type, preserveResult ? 'ObjectPattern' : 'Identifier');
    check(`${ label }/capture source`, capture.right.type, preserveResult ? 'Wrapped' : 'MemberExpression');
    if (preserveResult) check(`${ label }/yield the whole receiver`, rendered.expression.expressions.at(-1).name, first.left.name);
  },
);

runBoth('an array leaf keeps its native capture', 'const { y: [first] } = box;', (parser, program, label) => {
  const host = parser.pickPath(program, 'VariableDeclarator');
  const before = JSON.stringify(host.node);
  const plan = planNestedKeyedPatternCapture({ pattern: host.node.id, init: host.node.init, allowArray: true });
  const rendered = renderNestedKeyedPatternCapture(plan, { mintRef: () => 'memo', embed: node => ({ type: 'Wrapped', node }) });
  check(`${ label }/array capture`, rendered.capture.id.node.type, 'ObjectPattern');
  check(`${ label }/array leaf`, rendered.elements[0].declarator.id.node.type, 'ArrayPattern');
  check(`${ label }/source is unchanged`, JSON.stringify(host.node), before);
});

finish();
