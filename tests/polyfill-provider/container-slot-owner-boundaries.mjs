// Written values belong to their declaring container. A navigation into an opaque value must
// leave that container before resolving its keys, including when the root has no visible binding.
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { staticContainerReceiverName } from '../../packages/core-js-polyfill-provider/detect-usage/destructure.js';
import { resolveObjectName } from '../../packages/core-js-polyfill-provider/detect-usage/resolve.js';
import { escapedCtorReferencesReducer, mutationShapesReducer } from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';
import {
  bindingLoopAnchor,
  collectFileCensus,
  ownerSourceWritePath,
  reachingContainerValueNode,
  resolveModuleFormat,
  usageCrossesLoopBackEdgeReassign,
  walkAstNodes,
  writtenContainerSlotValuesAt,
  writtenPatternSlotValues,
} from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { adapters, createChecker } from './harness.mjs';

const { check, checkDeep, finish } = createChecker('container-slot-owner-boundaries');

const rows = [
  ['unindexed namesake', `export function make(Format) { const r = new Format(); return r.x.y; }
    export function collect(a) { const r = []; r.push(a.b, a.b); return r; }`, []],
  ['block-local argument', `export function f(g) { const C = [];
    { const a = g(); C.push(a.b, a.b); } return C.x.y; }`, []],
  ['unbound argument', 'const C = []; C.push(a.b, a.b); C.x.y;', []],
  ['computed navigation', 'const C = []; C.push(a["b"], a["b"]); C.x.y;', []],
  ['optional navigation', 'const C = []; C.push(a?.b, a?.b); C.x.y;', []],
  [
    'wrapped navigation',
    '// @ts-expect-error a read of a member the array lacks is the shape under test\n'
    + 'const C = []; C.push((a.b as any), (a.b as any)); C.x.y;',
    [],
  ],
  ['nested navigation', 'const C = []; C.push(a.b.c, a.b.c); C.x.y;', []],
  ['bound argument', 'function f(a) { const C = []; C.push(a.b, a.b); return C.x.y; }', []],
  ['known member value', 'const a = { b: Map }; const C = []; C.push(a.b, a.b); C[0].y;', ['Map']],
  ['separate known member values', 'const a = { b: Map, c: Set }; const C = []; C.push(a.b, a.c); C[0].y;', ['Map', 'Set']],
];
let checked = 0;
for (const parser of adapters) for (const method of ['usage-global', 'usage-pure']) {
  for (const [name, source, expected] of rows) {
    const program = parser.parseAndScope(source);
    const read = parser.pickPath(program, 'MemberExpression', path => path.node.property.name === 'y');
    const census = collectFileCensus(program.node, [mutationShapesReducer()]);
    const options = {
      method,
      getWrittenContainerSlots: () => census.writtenContainerSlots,
      getContainerSlotIndex: () => census.containerSlotIndex,
    };
    const adapter = parser.name === 'babel' ? createBabelAdapter(options) : createEstreeAdapter(options);
    const writtenValues = adapter.writtenContainerSlotValues;
    let queries = 0;
    // Fail deterministically before an accidental wildcard cycle expands exponentially.
    adapter.writtenContainerSlotValues = (...args) => {
      if (++queries > 20) throw new Error(`${ name }: repeated container slot queries`);
      return writtenValues(...args);
    };
    const candidates = [];
    const primary = staticContainerReceiverName({
      node: read.node.object,
      scope: read.scope,
      adapter,
      path: read,
      unionSink: candidates,
    });
    const label = `${ parser.name }: ${ method }: ${ name }`;
    check(`${ label }: primary`, primary, null);
    checkDeep(`${ label }: candidates`, candidates, method === 'usage-global' ? expected : []);
    checked++;
  }

  const program = parser.parseAndScope(`function first(Format) { const r = new Format(); return r; }
    function second() { const r = []; r.push(Map); return r; }`);
  const census = collectFileCensus(program.node, [mutationShapesReducer()]);
  const options = {
    method,
    getWrittenContainerSlots: () => census.writtenContainerSlots,
    getContainerSlotIndex: () => census.containerSlotIndex,
  };
  const adapter = parser.name === 'babel' ? createBabelAdapter(options) : createEstreeAdapter(options);
  const [opaque, array] = parser.collectPaths(program, 'VariableDeclarator', path => path.node.id.name === 'r');
  const label = `${ parser.name }: ${ method }: declaration identity`;
  check(`${ label }: unindexed owner has no writes`, adapter.isWrittenContainerSlot('r', ['0'], opaque.node), false);
  checkDeep(`${ label }: unindexed owner has no values`, adapter.writtenContainerSlotValues('r', ['0'], opaque.node), []);
  check(`${ label }: indexed owner keeps writes`, adapter.isWrittenContainerSlot('r', ['0'], array.node), true);
  check(`${ label }: an unnamed receiver excludes named writes`, adapter.isWrittenContainerSlot(null, ['0']), false);
  checkDeep(
    `${ label }: indexed owner keeps values`,
    adapter.writtenContainerSlotValues('r', ['0'], array.node).map(node => node.name),
    ['Map'],
  );
  checkDeep(`${ label }: name-only lookup keeps its union`, adapter.writtenContainerSlotValues('r', ['0']).map(node => node.name), ['Map']);
  const legacy = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method,
    getWrittenContainerSlots: () => new Map([['r.0', [array.node.init]]]),
  });
  check(`${ label }: a name-keyed adapter without an index keeps its writes`, legacy.isWrittenContainerSlot('r', ['0']), true);
  checkDeep(
    `${ label }: a name-keyed adapter without an index keeps its values`,
    legacy.writtenContainerSlotValues('r', ['0']),
    [array.node.init],
  );
  // Source-preserving clones keep their own declaration, including Babel's loc-only form.
  for (const [kind, original, expected] of [['indexed', array.node, ['Map']], ['unindexed', opaque.node, []]]) {
    for (const clone of [{ ...original }, { ...original, start: undefined, end: undefined }]) {
      if (clone.start === undefined && !clone.loc?.start?.index) continue;
      checkDeep(
        `${ label }: ${ kind } clone keeps its values`,
        adapter.writtenContainerSlotValues('r', ['0'], clone).map(node => node.name),
        expected,
      );
    }
  }
  const unknown = { ...array.node, start: -2, end: -1 };
  check(`${ label }: a different source position owns no writes`, adapter.isWrittenContainerSlot('r', ['0'], unknown), false);
  const writesProgram = parser.parseAndScope('const box = { value: Array }; box.value = {}; getPrototype().includes = collect; box.value.from;');
  const writesCensus = collectFileCensus(writesProgram.node, [mutationShapesReducer()]);
  const writesAdapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method,
    getWrittenContainerSlots: () => writesCensus.writtenContainerSlots,
    getContainerSlotIndex: () => writesCensus.containerSlotIndex,
  });
  check(`${ label }: a write through an unnamed receiver reaches its key`, writesAdapter.isWrittenContainerSlot(null, ['includes']), true);
  const owner = parser.pickPath(writesProgram, 'VariableDeclarator').node;
  const usage = parser.pickPath(writesProgram, 'MemberExpression', path => path.node.property.name === 'from');
  for (const node of [owner, { ...owner }]) {
    check(
      `${ label }: a dominating write survives cloning`,
      writesAdapter.containerSlotWriteDominatesUsage(['value'], node, usage, usage.node),
      true,
    );
  }
  // A write an enclosing owner completes before the reading closure is created dominates a read whose
  // caller names the replacement. A closure created first - above the write, or a function declaration,
  // created when its scope is entered - may read the initial value, and so may one whose write is conditional.
  for (const [name, source, named, expected] of [
    ['closure created after the write', 'const box = { C: Array }; box.C = Map; const read = () => box.C.from;', true, true],
    ['nested closure created after the write', 'const box = { C: Array }; box.C = Map; const read = () => () => box.C.from;', true, true],
    ['closure created before the write', 'const box = { C: Array }; const read = () => box.C.from; box.C = Map;', true, false],
    ['function declaration after the write', 'const box = { C: Array }; box.C = Map; function read() { return box.C.from; }', true, false],
    ['closure in a function declaration', 'const box = { C: Array }; box.C = Map; function read() { return () => box.C.from; }', true, false],
    ['conditional write', 'const box = { C: Array }; if (flag) box.C = Map; const read = () => box.C.from;', true, false],
    ['unnamed replacement', 'const box = { C: Array }; box.C = {}; const read = () => box.C.from;', false, false],
    ['same-scope unnamed replacement', 'const box = { C: Array }; box.C = {}; box.C.from;', false, true],
  ]) {
    const tree = parser.parseAndScope(source);
    const data = collectFileCensus(tree.node, [mutationShapesReducer()]);
    const reader = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
      method,
      getWrittenContainerSlots: () => data.writtenContainerSlots,
      getContainerSlotIndex: () => data.containerSlotIndex,
    });
    const declaration = parser.pickPath(tree, 'VariableDeclarator', path => path.node.id.name === 'box').node;
    const read = parser.pickPath(tree, 'MemberExpression', path => path.node.property.name === 'from');
    // the replacement is read where its write stands, which the read's own owner does not hold
    const nameValue = named ? (value, writePath) => value?.type === 'Identifier' && writePath?.node?.right === value ? value.name : null : null;
    check(
      `${ label }: ${ name }`,
      reader.containerSlotWriteDominatesUsage(['C'], declaration, read, read.node, nameValue),
      expected && (named ? 'Map' : true),
    );
  }
  // A census can ask a source-only question before a host read path exists. No
  // dominating write can be proven there, and the query must never ask an absent scope.
  const noPathTree = parser.parseAndScope('const box = []; box.push(Map); box[0].groupBy;');
  const noPathData = collectFileCensus(noPathTree.node, [mutationShapesReducer()]);
  const noPathAdapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method,
    getWrittenContainerSlots: () => noPathData.writtenContainerSlots,
    getContainerSlotIndex: () => noPathData.containerSlotIndex,
  });
  const noPathOwner = parser.pickPath(noPathTree, 'VariableDeclarator').node;
  const { getBinding } = noPathAdapter;
  noPathAdapter.getBinding = input => {
    check(`${ label }: source-only query has no missing scope lookup`, !!input.scope, true);
    return getBinding(input);
  };
  for (const readPath of [null, undefined]) for (const nameValue of [null, value => value.name]) {
    check(
      `${ label }: no read path keeps the initializer`,
      noPathAdapter.containerSlotWriteDominatesUsage(['0'], noPathOwner, readPath, null, nameValue),
      false,
    );
  }
  // Synthesized declarations have no source span: only that exact node owns their records.
  const synthetic = parser.parseAndScope('const box = []; box.push(Map);');
  const syntheticOwner = parser.pickPath(synthetic, 'VariableDeclarator').node;
  delete syntheticOwner.start;
  delete syntheticOwner.end;
  delete syntheticOwner.loc;
  const syntheticCensus = collectFileCensus(synthetic.node, [mutationShapesReducer()]);
  const syntheticAdapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method,
    getWrittenContainerSlots: () => syntheticCensus.writtenContainerSlots,
    getContainerSlotIndex: () => syntheticCensus.containerSlotIndex,
  });
  check(`${ label }: synthesized owner keeps its writes`, syntheticAdapter.isWrittenContainerSlot('box', ['0'], syntheticOwner), true);
  check(`${ label }: unrelated synthesized node has no writes`, syntheticAdapter.isWrittenContainerSlot('box', ['0'], { ...syntheticOwner }), false);
  for (const [name, source, expected] of [
    ['pattern alias', 'const box = { item: Array }; const alias = box; box.item = {}; const { item } = alias; item.from;', null],
    ['alias chain', 'const box = { item: Array }; const a = box; const b = a; box.item = {}; const { item } = b; item.from;', null],
    ['array pattern alias', 'const box = [Array]; const alias = box; box[0] = {}; const [item] = alias; item.from;', null],
    ['clean alias slot', 'const box = { item: Array, other: 0 }; const alias = box; box.other = {}; const { item } = alias; item.from;', 'Array'],
    ['class slot', 'class Box { static item = Array; } Box.item = {}; Box.item.from;', null],
    ['clean class slot', 'class Box { static item = Array; } Box.other = {}; Box.item.from;', 'Array'],
  ]) {
    const tree = parser.parseAndScope(source);
    const data = collectFileCensus(tree.node, [mutationShapesReducer()]);
    const reader = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
      method,
      getWrittenContainerSlots: () => data.writtenContainerSlots,
      getContainerSlotIndex: () => data.containerSlotIndex,
    });
    const read = parser.pickPath(tree, 'MemberExpression', path => path.node.property.name === 'from');
    const context = { scope: read.scope, adapter: reader, path: read };
    const candidates = [];
    const actual = read.node.object.type === 'Identifier'
      ? resolveObjectName({ objectNode: read.node.object, ...context })
      : staticContainerReceiverName({ node: read.node.object, ...context, unionSink: candidates });
    check(`${ label }: ${ name }`, actual, method === 'usage-pure' || name === 'class slot' ? expected : 'Array');
    if (name === 'class slot') check(`${ label }: initial field remains a candidate`, candidates.includes('Array'), true);
  }
  const classTree = parser.parseAndScope('class Box { static item = Array; } Box.item = Map; Box.item.groupBy;');
  const classData = collectFileCensus(classTree.node, [mutationShapesReducer()]);
  const classAdapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method,
    getWrittenContainerSlots: () => classData.writtenContainerSlots,
    getContainerSlotIndex: () => classData.containerSlotIndex,
  });
  const classRead = parser.pickPath(classTree, 'MemberExpression', path => path.node.property.name === 'groupBy');
  const classBinding = classAdapter.getBinding({ scope: classRead.scope, name: 'Box', path: classRead });
  check(`${ label }: class declarations retain their loop anchor`, bindingLoopAnchor(classBinding).decl?.name, 'Box');
  const classCandidates = [];
  staticContainerReceiverName({
    node: classRead.node.object,
    scope: classRead.scope,
    adapter: classAdapter,
    path: classRead,
    unionSink: classCandidates,
  });
  check(`${ label }: global follows values written to class fields`, classCandidates.includes('Map'), method === 'usage-global');
  for (const [name, source, expected] of [
    ['assignment capture', 'let item; const box = { item: Array }; item = box.item; box.item = {}; item.from;', 'Array'],
    ['var sibling capture', 'let item; { var box = { item: Array }; item = box.item; } { var box = { item: {} }; box.item = {}; } item.from;', 'Array'],
    ['conditional capture', 'let item; const box = { item: Array }; if (unknown) item = box.item; item.from;', null],
    ['pattern write is the reaching value', 'let item; ({ Array: item } = globalThis); item.from;', 'Array'],
    ['last of repeated pattern writes is the reaching value', 'let item; ({ Map: item } = globalThis); ({ Array: item } = globalThis); item.from;', 'Array'],
    ['nested class capture', 'function test() { (() => { class Box { static item = Array; } const item = Box.item; Box.item = {}; item.from; })(); }', 'Array'],
    ['deferred class capture', 'class Box { static item = Array; } function test() { const item = Box.item; item.from; } Box.item = {};', null],
  ]) {
    const tree = parser.parseAndScope(source);
    const data = collectFileCensus(tree.node, [mutationShapesReducer()]);
    const reader = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
      method,
      getWrittenContainerSlots: () => data.writtenContainerSlots,
      getContainerSlotIndex: () => data.containerSlotIndex,
    });
    const read = parser.pickPath(tree, 'MemberExpression', path => path.node.property.name === 'from');
    if (method === 'usage-pure' || expected) check(`${ label }: ${ name }`, staticContainerReceiverName({
      node: read.node.object,
      scope: read.scope,
      adapter: reader,
      path: read,
    }), expected);
  }
  for (const [name, source, expected] of [
    ['later loop-head write', 'let item; item = Array; for (item of [Map]) {} item.from;', null],
    ['earlier loop-head write', 'let item; for (item of [Map]) {} item = Array; item.from;', 'Array'],
  ]) {
    const tree = parser.parseAndScope(source);
    const reader = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method });
    const read = parser.pickPath(tree, 'MemberExpression', path => path.node.property.name === 'from');
    const binding = reader.getBinding({ scope: read.scope, name: 'item', path: read });
    const reached = reachingContainerValueNode(binding, {
      node: read.node.object,
      readNode: read.node.object,
      ctx: { scope: read.scope, adapter: reader, path: read },
    });
    check(`${ label }: ${ name }`, reached?.name ?? null, method === 'usage-pure' ? expected : 'Array');
  }
  for (const [name, source, expected] of [
    ['fresh invocation var', 'for (;;) (() => { var box = Array; box.from; box = {}; })();', false],
    ['outer invocation var', 'var box = Array; for (;;) (() => { box.from; box = {}; })();', true],
    ['inner loop var', '(() => { var box = Array; for (;;) { box.from; box = {}; } })();', true],
    ['fresh static block var', 'for (;;) { class Box { static { var box = Array; box.from; box = {}; } } }', false],
  ]) {
    const tree = parser.parseAndScope(source);
    const read = parser.pickPath(tree, 'MemberExpression', path => path.node.property.name === 'from');
    const declaration = parser.pickPath(tree, 'VariableDeclarator', path => path.node.id.name === 'box');
    const write = parser.pickPath(tree, 'AssignmentExpression');
    check(`${ label }: ${ name }`, usageCrossesLoopBackEdgeReassign(read, [write.node], {
      decl: declaration.node.id,
      kind: 'var',
    }), expected);
  }
  const writesTree = parser.parseAndScope('let box; box = 1; box = 2;');
  let indexWalks = 0;
  const unreadOwner = { traverse() { indexWalks++; } };
  for (const node of [
    { type: 'Identifier', name: 'box' },
    { type: 'MemberExpression', object: { type: 'Identifier', name: 'box' }, property: { type: 'Identifier', name: 'x' }, computed: false },
    { type: 'ArrayExpression', elements: [] },
  ]) check(`${ label }: ${ node.type } cannot be a source write`, ownerSourceWritePath(unreadOwner, node), null);
  check(`${ label }: read queries do not build an owner write index`, indexWalks, 0);
  const [firstWrite, secondWrite] = parser.collectPaths(writesTree, 'AssignmentExpression');
  check(`${ label }: live source write`, ownerSourceWritePath(writesTree, firstWrite.node)?.node, firstWrite.node);
  check(`${ label }: cloned source write`, ownerSourceWritePath(writesTree, { ...firstWrite.node })?.node, firstWrite.node);
  check(
    `${ label }: a different node type has no matching write`,
    ownerSourceWritePath(writesTree, { ...firstWrite.node, type: 'UpdateExpression' }),
    null,
  );
  check(
    `${ label }: a positionless clone has no matching write`,
    ownerSourceWritePath(writesTree, { ...firstWrite.node, start: undefined, end: undefined, loc: undefined }),
    null,
  );
  const ambiguous = parser.parseAndScope('let box; box = 1; box = 2;');
  const [one, two] = parser.collectPaths(ambiguous, 'AssignmentExpression');
  Object.assign(two.node, { start: one.node.start, end: one.node.end, loc: one.node.loc });
  check(`${ label }: duplicated positions cannot prove a unique write`, ownerSourceWritePath(ambiguous, { ...one.node }), null);
  check(`${ label }: distinct writes keep their own identity`, ownerSourceWritePath(writesTree, secondWrite.node)?.node, secondWrite.node);
  checked++;
}
check('all rows were checked', checked, adapters.length * 2 * (rows.length + 1));

// a mutator invoked through a MEMBER chain repositions the slot that chain names, the way a bare
// name repositions its own container, and a `length` write truncates or empties the level it is
// read off: both are the wildcard under that level. a plain method that repositions nothing and a
// write to another slot leave the level's slots alone
for (const parser of adapters) for (const [name, source, slot, expected] of [
  ['member-chain mutator', 'const w = { k: [Array] }; w.k.unshift(x);', ['k', '0'], true],
  ['member-chain mutator, hop spelling', 'const w = { k: [Array] }; w.k.push.call(w.k, x);', ['k', '0'], true],
  ['member-chain mutator, apply spelling', 'const w = { k: [Array] }; w.k.push.apply(w.k, [x]);', ['k', '0'], true],
  ['member-chain non-mutator', 'const w = { k: [Array] }; w.k.at(0);', ['k', '0'], false],
  ['possible mutator prefix', 'const w = [Array]; w["rev" + key]();', ['0'], true],
  ['possible mutator suffix', 'const w = [Array]; w[key + "verse"]();', ['0'], true],
  ['disjoint prefix', 'const w = [Array]; w["12" + key];', ['0'], false],
  ['disjoint suffix', 'const w = [Array]; w[key + "2"];', ['0'], false],
  ['length write on the container', 'const w = [Array]; w.length = 0;', ['0'], true],
  ['length write under a key', 'const w = { k: [Array] }; w.k.length = 0;', ['k', '0'], true],
  ['length write leaves a sibling key alone', 'const w = { k: [Array], j: [Map] }; w.k.length = 0;', ['j', '0'], false],
  ['length update', 'const w = [Array]; w.length++;', ['0'], true],
  // ... and an ARRAY a call yields is the container of the binding holding it, as an inline one is: a
  // write, a truncation and a handout through the binding count, whether the callee is named, an
  // IIFE or a CHAIN (a callee returning another call); an untouched binding and a recursive callee
  // that yields nothing record none
  ['call-yielded array, slot write', 'const f = () => [Array, Map]; const w = f(); w[0] = Map;', ['0'], true],
  ['call-yielded array, truncation', 'const f = () => [Array, Map]; const w = f(); w.length = 0;', ['0'], true],
  ['call-yielded array, handout', 'const f = () => [Array, Map]; const w = f(); put(w);', ['0'], true],
  ['call-yielded array, untouched', 'const f = () => [Array, Map]; const w = f(); w.at(0);', ['0'], false],
  ['iife-yielded array, slot write', 'const w = (() => [Array, Map])(); w[0] = Map;', ['0'], true],
  ['call chain, slot write', 'const f = () => [Array, Map]; const g = () => f(); const w = g(); w[0] = Map;', ['0'], true],
  ['call chain, untouched', 'const f = () => [Array, Map]; const g = () => f(); const w = g(); w.at(0);', ['0'], false],
  ['recursive callee', 'const g = () => g(); const w = g(); w[0] = Map;', ['0'], false],
]) {
  // the escape census resolves the callees a NAMED call's container is filed through: both reducers
  // run, in either order - the answer must not move with which of them publishes first
  for (const reducers of [
    () => [mutationShapesReducer(), escapedCtorReferencesReducer()],
    () => [escapedCtorReferencesReducer(), mutationShapesReducer()],
  ]) {
    const program = parser.parseAndScope(source);
    const census = collectFileCensus(program.node, reducers());
    const options = {
      method: 'usage-pure',
      getWrittenContainerSlots: () => census.writtenContainerSlots,
      getContainerSlotIndex: () => census.containerSlotIndex,
    };
    const adapter = parser.name === 'babel' ? createBabelAdapter(options) : createEstreeAdapter(options);
    const [declarator] = parser.collectPaths(program, 'VariableDeclarator', path => path.node.id.name === 'w');
    check(`${ parser.name }: ${ name }`, adapter.isWrittenContainerSlot('w', slot, declarator.node), expected);
  }
}
// A local reader may expose the slot value, but it cannot replace the own data slot.
// Keep method calls, getters, deferred work and body writes on the mutation path.
for (const parser of adapters) for (const [name, body, source, keyPath, expected] of [
  ['named reader', 'function reader(t) { return t.k; }', 'const box = { k: Object }; reader(box);', ['k'], false],
  ['computed reader', 'function reader(t) { return t["k"]; }', 'const box = { k: Object }; reader(box);', ['k'], false],
  ['aliased reader', 'function read(t) { return t.k; } const reader = read;', 'const box = { k: Object }; reader(box);', ['k'], false],
  ['invoker reader', 'function reader(t) { return t.k; }', 'const box = { k: Object }; reader.call(null, box);', ['k'], false],
  ['wrapped reader', 'function reader(t) { return (t.k); }', 'const box = { k: Object }; (0, reader)(box);', ['k'], false],
  ['reader result is retained', 'function reader(t) { return t.k; }', 'const box = { k: Object }; const value = reader(box); use(value);', ['k'], false],
  ['reader exposes descendants', 'function reader(t) { return t.k; }', 'const box = { k: { value: Object } }; use(reader(box));', ['k', 'value'], true],
  ['body writer', 'function reader(t) { t.k = {}; return t.k; }', 'const box = { k: Object }; reader(box);', ['k'], true],
  ['arguments writer', 'function reader({ k }) { arguments[0].k = {}; return k; }', 'const box = { k: Object }; reader(box);', ['k'], true],
  [
    'arguments in parameter default',
    'function reader({ k }, extra = (arguments[0].k = {})) { return k; }',
    'const box = { k: Object }; reader(box);',
    ['k'],
    true,
  ],
  ['receiver method', 'function reader(t) { return t.k(); }', 'const box = { k() { this.value = {}; }, value: Object }; reader(box);', ['value'], true],
  ['getter read', 'function reader(t) { return t.k; }', 'const box = { get k() { this.value = {}; return Object; }, value: Object }; reader(box);', ['value'], true],
  [
    'getter replaces itself',
    'function reader(t) { return t.k; }',
    'const box = { get k() { Object.defineProperty(this, "k", { value: {} }); return Object; } }; reader(box);',
    ['k'],
    true,
  ],
  ['async reader', 'async function reader(t) { return t.k; }', 'const box = { k: Object }; reader(box);', ['k'], true],
  ['generator reader', 'function* reader(t) { return t.k; }', 'const box = { k: Object }; reader(box);', ['k'], true],
  ['opaque reader', '', 'const box = { k: Object }; reader(box);', ['k'], true],
  ['rebound reader', 'let reader = t => t.k; reader = foreign;', 'const box = { k: Object }; reader(box);', ['k'], true],
  ['unpaired argument', 'function reader(t) { return t.k; }', 'const box = { k: Object }; reader(...foreign, box);', ['k'], true],
]) {
  for (const reducers of [
    () => [mutationShapesReducer(), escapedCtorReferencesReducer()],
    () => [escapedCtorReferencesReducer(), mutationShapesReducer()],
  ]) {
    const program = parser.parseAndScope(`${ body } ${ source } box.k.entries;`);
    const census = collectFileCensus(program.node, reducers());
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
      method: 'usage-pure',
      getWrittenContainerSlots: () => census.writtenContainerSlots,
      getContainerSlotIndex: () => census.containerSlotIndex,
    });
    const declaration = parser.pickPath(program, 'VariableDeclarator', path => path.node.id.name === 'box');
    const read = parser.pickPath(program, 'MemberExpression', path => path.node.property.name === 'entries');
    check(`${ parser.name }: ${ name }`, adapter.isWrittenContainerSlot('box', keyPath, declaration.node, read, read.node), expected);
  }
}
// Aliased escapes retain invocation provenance for a scoped proof, without making
// the existing direct-container proofs assume that an alias is the original name.
for (const parser of adapters) for (const before of [false, true]) {
  const source = `const box = { k: Object }; const alias = box;
    ${ before ? 'const value = box.k; opaque(alias);' : 'opaque(alias); const value = box.k;' }`;
  const program = parser.parseAndScope(source);
  const census = collectFileCensus(program.node, [mutationShapesReducer()]);
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-pure',
    getWrittenContainerSlots: () => census.writtenContainerSlots,
    getContainerSlotIndex: () => census.containerSlotIndex,
  });
  const owner = parser.pickPath(program, 'VariableDeclarator', p => p.node.id.name === 'box').node;
  const read = parser.pickPath(program, 'MemberExpression', p => p.node.object.name === 'box');
  const label = `${ parser.name }: aliased escape/${ before }`;
  function ask(proof) {
    return adapter.isWrittenContainerSlot('box', ['k'], owner, read, read.node, proof);
  }
  check(`${ label }: default stays conservative`, ask(null), true);
  check(`${ label }: scoped timing precedes only the later call`, ask(() => false), !before);
  let paired = false;
  check(`${ label }: scoped proof`, ask((escape, pairing) => {
    paired = escape.aliased && pairing.args.includes(escape.argument);
    return paired;
  }), false);
  check(`${ label }: canonical argument reaches the proof`, paired, !before);
  check(`${ label }: ignoring the proof does not change later queries`, ask(null), true);
}

// A captured leaf is not a fresh read of its owner's slot. Invocation provenance
// retained for class proofs must not change the ordinary dead-initializer proof.
for (const parser of adapters) for (const [name, source, expected] of [
  ['captured before write', 'const box = { C: Array }; const alias = box.C; box.C = {}; opaque(alias);', false],
  ['captured after write', 'const box = { C: Array }; box.C = {}; const alias = box.C; opaque(alias);', false],
  ['direct read', 'const box = { C: Array }; box.C = {}; opaque(box.C);', true],
]) {
  const program = parser.parseAndScope(source);
  const census = collectFileCensus(program.node, [mutationShapesReducer()]);
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-pure',
    getWrittenContainerSlots: () => census.writtenContainerSlots,
    getContainerSlotIndex: () => census.containerSlotIndex,
  });
  const owner = parser.pickPath(program, 'VariableDeclarator', p => p.node.id.name === 'box').node;
  const read = parser.pickPath(program, 'CallExpression', p => p.node.callee.name === 'opaque');
  check(
    `${ parser.name }: leaf escape/${ name }`,
    adapter.containerSlotWriteDominatesUsage(['C'], owner, read, read.node.arguments[0]),
    expected,
  );
}
// Constructor-only writes start at an exposure of the class, not at its definition.
// An unknown caller, re-entered read or definition-time exposure keeps the slot written.
for (const parser of adapters) for (const [name, body, expected, sourceType = 'module'] of [
  ['capture first', 'const capture = Bag.of; new Bag();', false],
  ['construct first', 'new Bag(); const capture = Bag.of;', true],
  ['method first', 'Bag.make(); const capture = Bag.of;', true],
  ['alias first', 'const Alias = Bag; const capture = Bag.of;', true],
  ['opaque first', 'use(Bag); const capture = Bag.of;', true],
  ['loop read', 'for (let i = 0; i < 2; i++) { const capture = Bag.of; new Bag(); }', true],
  ['deferred read', 'function read() { const capture = Bag.of; return capture; } read(); new Bag(); read();', true],
  ['argument capture first', 'use(Bag.of, Bag);', false],
  ['argument exposure first', 'use(Bag, Bag.of);', true],
  ['script lexical binding is exposed', 'external(); const capture = Bag.of;', true, 'script'],
  ['exported class is exposed', 'export { Bag }; const capture = Bag.of;', true],
  ['within the caller budget', `const capture = Bag.of; ${ 'Bag.name;'.repeat(60) }`, false],
  ['past the caller budget', `const capture = Bag.of; ${ 'Bag.name;'.repeat(65) }`, true],
]) {
  const source = `class Bag extends Array {
    constructor(...xs) { super(...xs); Bag.of = () => 31; }
    static make() { return new Bag(); }
  } ${ body }`;
  const program = parser.parseAndScope(source, sourceType);
  resolveModuleFormat({ program: program.node, id: sourceType === 'script' ? 'input.js' : 'input.mjs', declaredSourceType: sourceType });
  const census = collectFileCensus(program.node, [mutationShapesReducer()]);
  const resolver = parser.makeResolver();
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-pure',
    getWrittenContainerSlots: () => census.writtenContainerSlots,
    getContainerSlotIndex: () => census.containerSlotIndex,
    collectBindingReferences: resolver.collectBindingReferences,
  });
  const owner = parser.pickPath(program, 'ClassDeclaration', p => p.node.id.name === 'Bag').node;
  const read = parser.collectPaths(program, 'MemberExpression', p => p.node.object.name === 'Bag' && p.node.property.name === 'of').at(-1);
  check(`${ parser.name }: constructor timing/${ name }`, adapter.isWrittenContainerSlot('Bag', ['of'], owner, read, read.node), expected);
}
// A bind captures the argument. The call of the bound value determines when the writer runs.
for (const parser of adapters) for (const [name, before, after, replacement, possible, patch = '', scansExpected = 1, exported = ''] of [
  ['always called', 'held();', '', 'Map', []],
  ['conditionally called', 'if (flag) held();', '', false, ['Map']],
  ['discarded', 'void held;', '', false, []],
  ['called after capture', '', 'held();', false, []],
  ['opaque consumer', 'consume(held);', '', false, ['Map']],
  [
    'own bind can write immediately',
    'void held;',
    '',
    false,
    ['Map'],
    'if (flag) fill.bind = (t, target) => { target.C = Map; return () => {}; };',
    0,
  ],
  [
    'own bind accessor can write immediately',
    'void held;',
    '',
    false,
    ['Map'],
    "if (flag) Object.defineProperty(fill, 'bind', { get() { return (t, target) => { target.C = Map; return () => {}; }; } });",
  ],
  ['caller can replace an exported writer bind', 'held();', '', false, ['Map'], '', 1, 'export { fill };'],
  ['caller can replace bind through an alias', 'held();', '', false, ['Map'], '', 1, 'export const writer = fill;'],
]) {
  const tree = parser.parseAndScope(`function fill(target) { target.C = Map; }
    export function read(flag) { const box = { C: Object }; ${ patch } const held = fill.bind(null, box);
      ${ before } const { C: { groupBy } } = box; ${ after } return groupBy; } ${ exported }`);
  const data = collectFileCensus(tree.node, [mutationShapesReducer(), escapedCtorReferencesReducer()]);
  const resolver = parser.makeResolver();
  let scans = 0;
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-global',
    getMutationRoots: () => data.mutationRoots,
    getWrittenContainerSlots: () => data.writtenContainerSlots,
    getContainerSlotIndex: () => data.containerSlotIndex,
    collectBindingReferences(...args) {
      scans++;
      return resolver.collectBindingReferences(...args);
    },
  });
  const box = parser.pickPath(tree, 'VariableDeclarator', path => path.node.id.name === 'box').node;
  const read = parser.pickPath(tree, 'VariableDeclarator', path => path.node.id.type === 'ObjectPattern');
  const possibleWrites = [];
  function collectWrites(names) { possibleWrites.push(...names); }
  check(
    `${ parser.name }: bound slot/${ name }/replacement`,
    adapter.containerSlotWriteDominatesUsage(['C'], box, read, read.node.init, value => value.name, collectWrites),
    replacement,
  );
  checkDeep(`${ parser.name }: bound slot/${ name }/candidates`, possibleWrites, possible);
  adapter.containerSlotWriteDominatesUsage(['C'], box, read, read.node.init, value => value.name, collectWrites);
  check(`${ parser.name }: bound slot/${ name }/reference scans`, scans, scansExpected);
}

for (const parser of adapters) for (const [initial, written] of [['Object', 'Map'], ['Map', 'Object']]) {
  for (const bound of [false, true]) for (const readFirst of [false, true]) {
    const write = bound ? 'held();' : 'fill(box);';
    const tree = parser.parseAndScope(`function fill(target) { target.C = ${ written }; }
      function read() { const box = { C: ${ initial } }; ${ bound ? 'const held = fill.bind(null, box);' : '' }
        ${ readFirst ? '' : write } const capture = () => box.C.groupBy;
        ${ readFirst ? `capture(); ${ write }` : '' } return capture(); }`);
    const data = collectFileCensus(tree.node, [mutationShapesReducer(), escapedCtorReferencesReducer()]);
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
      method: 'usage-pure',
      getMutationRoots: () => data.mutationRoots,
      getWrittenContainerSlots: () => data.writtenContainerSlots,
      getContainerSlotIndex: () => data.containerSlotIndex,
      collectBindingReferences: parser.makeResolver().collectBindingReferences,
    });
    const path = parser.pickPath(tree, 'MemberExpression', p => p.node.property.name === 'groupBy');
    const selectionSink = [];
    const site = { node: path.node.object, scope: path.scope, adapter, path };
    const primary = staticContainerReceiverName({ ...site, unionSink: [], selectionSink });
    const label = `${ parser.name }: ${ initial } to ${ written }/${ write }/read before write=${ readFirst }`;
    check(`${ label }/receiver`, primary, !readFirst && written === 'Object' ? 'Object' : null);
    checkDeep(`${ label }/guard candidates`, selectionSink, readFirst ? ['Object'] : []);
    check(`${ label }/import source`, staticContainerReceiverName({ ...site, unionSink: [], resolveLeaf: () => null }), null);
  }
}

// Cyclic and deep self-reading container writes must settle without stack overflow while
// keeping literal values, deep direct writes, scope shadowing, wildcard isolation, and
// read-site reachability across both parsers and positionless ASTs.
for (const parser of adapters) {
  const prefixTree = parser.parseAndScope(`
    { const s = { head: {} }; s.head.left.v = Array; s.head.right.v = Map; delete s.escape.mid.end; }
    { const s = { head: {} }; s.only = Set; }
    const empty = {};
  `);
  const prefixCensus = collectFileCensus(prefixTree.node, [mutationShapesReducer()]);
  const prefixAdapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-global',
    getWrittenContainerSlots: () => prefixCensus.writtenContainerSlots,
    getContainerSlotIndex: () => prefixCensus.containerSlotIndex,
  });
  const [deepOwner, flatOwner, emptyOwner] = parser.collectPaths(prefixTree, 'VariableDeclarator').map(path => path.node);
  check(`${ parser.name }: writtenSlotPrefix: empty owner`, prefixAdapter.writtenSlotPrefix('empty', [], emptyOwner), false);
  check(`${ parser.name }: writtenSlotPrefix: flat owner root`, prefixAdapter.writtenSlotPrefix('s', [], flatOwner), true);
  check(`${ parser.name }: writtenSlotPrefix: flat owner leaf`, prefixAdapter.writtenSlotPrefix('s', ['only'], flatOwner), false);
  check(`${ parser.name }: writtenSlotPrefix: deep owner root`, prefixAdapter.writtenSlotPrefix('s', [], deepOwner), true);
  check(`${ parser.name }: writtenSlotPrefix: deep owner shared prefix`, prefixAdapter.writtenSlotPrefix('s', ['head'], deepOwner), true);
  check(`${ parser.name }: writtenSlotPrefix: deep owner branch`, prefixAdapter.writtenSlotPrefix('s', ['head', 'left'], deepOwner), true);
  check(`${ parser.name }: writtenSlotPrefix: deep owner sibling`, prefixAdapter.writtenSlotPrefix('s', ['head', 'right'], deepOwner), true);
  check(`${ parser.name }: writtenSlotPrefix: deep owner leaf`, prefixAdapter.writtenSlotPrefix('s', ['head', 'left', 'v'], deepOwner), false);
  check(`${ parser.name }: writtenSlotPrefix: empty escape prefix ignored`, prefixAdapter.writtenSlotPrefix('s', ['escape'], deepOwner), false);
  check(`${ parser.name }: writtenSlotPrefix: multi-owner union`, prefixAdapter.writtenSlotPrefix('s', ['head', 'left'], null), true);
  const emptyAdapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-global',
    getWrittenContainerSlots: () => new Map(),
  });
  check(`${ parser.name }: writtenSlotPrefix: empty map`, emptyAdapter.writtenSlotPrefix('s', []), false);
  const legacyPrefixAdapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-global',
    getWrittenContainerSlots: () => new Map([['s.head.next.v', []], ['t.only', []]]),
  });
  check(`${ parser.name }: writtenSlotPrefix: legacy root`, legacyPrefixAdapter.writtenSlotPrefix('s', []), true);
  check(`${ parser.name }: writtenSlotPrefix: legacy prefix requires index`, legacyPrefixAdapter.writtenSlotPrefix('s', ['head']), false);
  check(`${ parser.name }: writtenSlotPrefix: legacy leaf`, legacyPrefixAdapter.writtenSlotPrefix('s', ['head', 'next', 'v']), false);
  check(`${ parser.name }: writtenSlotPrefix: legacy flat leaf`, legacyPrefixAdapter.writtenSlotPrefix('t', ['only']), false);
  // An overflowed shared-value slot with empty direct values still records its prefix.
  const sharedTree = parser.parseAndScope(`
    const big = {};
    ${ Array.from({ length: 65 }, (_, i) => `big.p${ i } = ${ i === 64 ? 'Array' : i };`).join(' ') }
    const h = { p: { next: {} }, head: {} };
    while (flag) h.p = h.p.next;
    h.head = big;
  `);
  const sharedCensus = collectFileCensus(sharedTree.node, [mutationShapesReducer()]);
  const sharedAdapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-global',
    getWrittenContainerSlots: () => sharedCensus.writtenContainerSlots,
    getContainerSlotIndex: () => sharedCensus.containerSlotIndex,
  });
  const sharedOwner = parser.collectPaths(sharedTree, 'VariableDeclarator').find(path => path.node.id.name === 'h').node;
  check(`${ parser.name }: writtenSlotPrefix: shared-values overflow prefix`, sharedAdapter.writtenSlotPrefix('h', ['p', 'next'], sharedOwner), true);

  const deep22 = '.left'.repeat(22);
  const cyclicRows = [
    [
      'cyclic list',
      'const h = { head: { value: Object, next: { value: Map, next: { value: Set } } } }; while (flag) h.head = h.head.next; const { head: { value: v } } = h;',
      ['Map', 'Set'],
    ],
    [
      'branching deep direct write',
      `const h = { head: { left: { right: { value: Array } } }, other: {} }; h.other${ deep22 }.value = Map; while (flag) { if (a) h.head = h.head.left; else h.head = h.head.right; } const { head: { value: v } } = h;`,
      ['Array'],
    ],
    [
      'deep direct write in cycle',
      'const h = { head: { next: { next: {} } } }; h.head.next.next.value = Array; while (flag) h.head = h.head.next; const { head: { value: v } } = h;',
      ['Array'],
    ],
    [
      'shadowed const alias in cycle',
      'const val = { value: Map }, alias = { next: val }, h = { head: { next: alias } };'
      + ' { const val = { value: Promise }; while (flag) h.head = h.head.next; const { head: { value: v } } = h; }',
      ['Map'],
    ],
    [
      'exact leaf reset in cycle',
      'const h = { head: { next: { value: Array } } }; h.head = { next: { value: Map } }; while (flag) h.head = h.head.next; const { head: { value: v } } = h;',
      ['Array', 'Map'],
    ],
    [
      'wildcard sibling isolation',
      'const h = { head: { left: { right: {} } }, value: Array }; h.value = Array; while (flag) h[key] = h.head.left; const { head: { value: v } } = h;',
      [],
    ],
    [
      'finite 600-link chain past threshold keeps Array',
      `const s = { k600: { v: Array } }; ${ Array.from({ length: 600 }, (_, i) => `s.k${ 599 - i } = s.k${ 600 - i };`).join(' ') } const { k0: { v } } = s;`,
      ['Array'],
    ],
    [
      'mutual containers',
      'const h = { head: { value: Map, next: { value: Array } } }, g = { t: { next: { value: Set } } };'
      + ' while (flag) { g.t = h.head.next; h.head = g.t.next; } const { head: { value: v } } = h;',
      ['Array', 'Set'],
    ],
  ];
  for (const [name, source, expected] of cyclicRows) {
    for (const strip of [false, true]) {
      const tree = parser.parseAndScope(source);
      if (strip) walkAstNodes({
        root: tree.node,
        visit(node) {
          delete node.start;
          delete node.end;
          delete node.loc;
          delete node.range;
        },
      });
      const census = collectFileCensus(tree.node, [mutationShapesReducer()]);
      const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
        method: 'usage-global',
        getWrittenContainerSlots: () => census.writtenContainerSlots,
        getContainerSlotIndex: () => census.containerSlotIndex,
      });
      const decl = parser.pickPath(tree, 'VariableDeclarator', path => path.node.id.type === 'ObjectPattern');
      const values = writtenPatternSlotValues({
        pattern: decl.node.id,
        init: decl.node.init,
        name: 'v',
        ctx: { scope: decl.scope, adapter, path: decl },
      });
      const names = [...new Set(values.filter(node => node.type === 'Identifier').map(node => node.name))].sort();
      checkDeep(`${ parser.name }: settled slots/${ name }${ strip ? '/bare' : '' }`, names, expected);
    }
  }
  // Reachability (`reached === false`) and prefix-indexed deep direct writes (`deeper`) must stay
  // verified inside `settledSlotValues` itself: a sibling cycle exhausts `room` before the `head` query.
  const settledDirectRows = [
    [
      'capture before write stays unreachable in settled walk',
      'const g = { item: { value: Map } }, h = { p: { next: {} }, head: {} };'
      + ' while (flag) h.p = h.p.next; h.head = g.item; g.item = { value: Set }; const { head: { value: v } } = h;',
      [['p', 'value'], ['head', 'value']],
      ['Map'],
      ['Map', 'Set'],
    ],
    [
      'trailing write after read stays unreachable in settled walk',
      'const h = { p: { next: {} }, head: { value: Map } }; while (flag) h.p = h.p.next; const { head: { value: v } } = h; h.head = { value: Set };',
      [['p', 'value'], ['head', 'value']],
      [],
      ['Set'],
    ],
    [
      'deep direct write after sibling cycle keeps Array via prefix index',
      'const h = { p: { next: {} }, head: { next: {} } }; while (flag) h.p = h.p.next; h.head.next.value = Array; const { head: { next: { value: v } } } = h;',
      [['p', 'value'], ['head', 'next', 'value']],
      ['Array'],
      ['Array'],
    ],
  ];
  for (const [name, source, paths, expected, bareExpected] of settledDirectRows) {
    for (const strip of [false, true]) {
      const tree = parser.parseAndScope(source);
      if (strip) walkAstNodes({
        root: tree.node,
        visit(node) {
          delete node.start;
          delete node.end;
          delete node.loc;
          delete node.range;
        },
      });
      const census = collectFileCensus(tree.node, [mutationShapesReducer()]);
      const baseAdapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
        method: 'usage-global',
        getWrittenContainerSlots: () => census.writtenContainerSlots,
        getContainerSlotIndex: () => census.containerSlotIndex,
      });
      let prefixCalls = 0;
      const adapter = {
        ...baseAdapter,
        writtenSlotPrefix(...args) {
          prefixCalls++;
          return baseAdapter.writtenSlotPrefix(...args);
        },
      };
      const decl = parser.pickPath(tree, 'VariableDeclarator', path => path.node.id.type === 'ObjectPattern');
      const values = writtenContainerSlotValuesAt(decl.node.init, paths, {
        scope: decl.scope,
        adapter,
        path: decl,
      });
      const names = [...new Set(values.filter(node => node.type === 'Identifier').map(node => node.name))].sort();
      check(`${ parser.name }: settled slots/${ name }${ strip ? '/bare' : '' } entered settledSlotValues`, prefixCalls > 0, true);
      checkDeep(`${ parser.name }: settled slots/${ name }${ strip ? '/bare' : '' }`, names, strip ? bareExpected : expected);
    }
  }
  // A member write whose outer MemberExpression has spans while its root Identifier is positionless
  // must keep the read scope in `holdValue` so shadowed scopes cannot suppress the outer binding.
  for (const stripRoot of [false, true]) {
    const memberTree = parser.parseAndScope(`
      const g = { item: { value: Array } }; const h = {};
      h.x = { p: g.item };
      { const g = { item: { value: Set } }; if (a) h.y = h.x; }
      if (b) h.y = h.x;
      while (c) h.y = h.y.n;
      const { y: { p: { value: v } } } = h;
    `);
    if (stripRoot) walkAstNodes({
      root: memberTree.node,
      visit(node) {
        if (node.type === 'MemberExpression' && node.object?.type === 'Identifier' && node.object.name === 'g') {
          delete node.object.start;
          delete node.object.end;
          delete node.object.loc;
          delete node.object.range;
        }
      },
    });
    const memberCensus = collectFileCensus(memberTree.node, [mutationShapesReducer()]);
    const memberAdapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
      method: 'usage-global',
      getWrittenContainerSlots: () => memberCensus.writtenContainerSlots,
      getContainerSlotIndex: () => memberCensus.containerSlotIndex,
    });
    const memberDecl = parser.pickPath(memberTree, 'VariableDeclarator', path => path.node.id.type === 'ObjectPattern');
    const memberValues = writtenPatternSlotValues({
      pattern: memberDecl.node.id,
      init: memberDecl.node.init,
      name: 'v',
      ctx: { scope: memberDecl.scope, adapter: memberAdapter, path: memberDecl },
    });
    checkDeep(
      `${ parser.name }: settled slots/member root coords stripped=${ stripRoot }`,
      [...new Set(memberValues.filter(node => node.type === 'Identifier').map(node => node.name))].sort(),
      stripRoot ? ['Array', 'Set'] : ['Array'],
    );
  }
  // Empty escape writes must not inflate `depths.prefixes`: growing cursor writes and reads together
  // must stay linear in `writtenContainerSlotValues` lookups rather than cubic.
  const patCounts = {};
  for (const n of [32, 64]) {
    const patSource = `const state = { token: null }; function start() { state.token = { text: Map, next: { text: Set } }; } ${
      Array.from({ length: n }, (_, i) => `function r${ i }() { state.token = state.token.next; const { token: { text: v } } = state; return v; }`).join(' ')
    }`;
    const patTree = parser.parseAndScope(patSource);
    const patCensus = collectFileCensus(patTree.node, [mutationShapesReducer()]);
    const baseAdapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
      method: 'usage-global',
      getWrittenContainerSlots: () => patCensus.writtenContainerSlots,
      getContainerSlotIndex: () => patCensus.containerSlotIndex,
    });
    let lookups = 0;
    const countedAdapter = {
      ...baseAdapter,
      writtenContainerSlotValues(...args) {
        lookups++;
        return baseAdapter.writtenContainerSlotValues(...args);
      },
    };
    const patDecl = parser.pickPath(patTree, 'VariableDeclarator', path => path.node.id.type === 'ObjectPattern');
    const patValues = writtenPatternSlotValues({
      pattern: patDecl.node.id,
      init: patDecl.node.init,
      name: 'v',
      ctx: { scope: patDecl.scope, adapter: countedAdapter, path: patDecl },
    });
    patCounts[n] = lookups;
    checkDeep(
      `${ parser.name }: settled slots/cursor scaling pat${ n } values`,
      [...new Set(patValues.filter(node => node.type === 'Identifier').map(node => node.name))].sort(),
      ['Map', 'Set'],
    );
  }
  check(`${ parser.name }: settled slots/cursor scaling pat64 < 2x pat32 (${ patCounts[32] } -> ${ patCounts[64] })`, patCounts[64] < patCounts[32] * 2, true);
  // Merging deeper-than-base slots by inherited `slot.values` keeps multi-branch subfield writes
  // well below the unmerged blowup when branching factor doubles (N=6 -> N=12).
  const branchCounts = {};
  for (const n of [6, 12]) {
    const branchSource = `const h = { head: {} }; while (flag) { ${
      Array.from({ length: n }, (_, i) => `if (g()) h.head = h.head.k${ i }; h.head.k${ i }.x = Map;`).join(' ')
    } } const { head: { v } } = h;`;
    const branchTree = parser.parseAndScope(branchSource);
    const branchCensus = collectFileCensus(branchTree.node, [mutationShapesReducer()]);
    const baseAdapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
      method: 'usage-global',
      getWrittenContainerSlots: () => branchCensus.writtenContainerSlots,
      getContainerSlotIndex: () => branchCensus.containerSlotIndex,
    });
    let lookups = 0;
    const countedAdapter = {
      ...baseAdapter,
      writtenContainerSlotValues(...args) {
        lookups++;
        return baseAdapter.writtenContainerSlotValues(...args);
      },
    };
    const branchDecl = parser.pickPath(branchTree, 'VariableDeclarator', path => path.node.id.type === 'ObjectPattern');
    writtenPatternSlotValues({
      pattern: branchDecl.node.id,
      init: branchDecl.node.init,
      name: 'v',
      ctx: { scope: branchDecl.scope, adapter: countedAdapter, path: branchDecl },
    });
    branchCounts[n] = lookups;
  }
  check(`${ parser.name }: settled slots/value-tail merge N=12 < 16x N=6 (${ branchCounts[6] } -> ${ branchCounts[12] })`, branchCounts[12] < branchCounts[6] * 16, true);
  // Wildcard writes of member chains must deduplicate held member nodes across read sites so
  // settled state allocations stay quadratic rather than cubic when the branch count doubles.
  const wildCounts = {};
  for (const n of [8, 16]) {
    const wildSource = `const h = { head: { k0: { value: Array } } }; while (flag) { ${
      Array.from({ length: n }, (_, i) => `h[k()] = h.head.k${ i };`).join(' ')
    } } const { head: { value: v } } = h;`;
    const wildTree = parser.parseAndScope(wildSource);
    const wildCensus = collectFileCensus(wildTree.node, [mutationShapesReducer()]);
    const wildAdapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
      method: 'usage-global',
      getWrittenContainerSlots: () => wildCensus.writtenContainerSlots,
      getContainerSlotIndex: () => wildCensus.containerSlotIndex,
    });
    const wildDecl = parser.pickPath(wildTree, 'VariableDeclarator', path => path.node.id.type === 'ObjectPattern');
    const { set } = Map.prototype;
    let sets = 0;
    let wildValues;
    /* eslint-disable no-extend-native -- observe settled-walk state allocations for this synchronous query */
    try {
      Map.prototype.set = function (key, value) {
        sets++;
        return set.call(this, key, value);
      };
      wildValues = writtenPatternSlotValues({
        pattern: wildDecl.node.id,
        init: wildDecl.node.init,
        name: 'v',
        ctx: { scope: wildDecl.scope, adapter: wildAdapter, path: wildDecl },
      });
    } finally {
      Map.prototype.set = set;
    }
    /* eslint-enable no-extend-native -- restore Map.prototype.set */
    wildCounts[n] = sets;
    checkDeep(
      `${ parser.name }: settled slots/wildcard member dedup k${ n } values`,
      [...new Set(wildValues.filter(node => node.type === 'Identifier').map(node => node.name))].sort(),
      ['Array'],
    );
  }
  check(
    `${ parser.name }: settled slots/wildcard member dedup k16 < 5x k8 (${ wildCounts[8] } -> ${ wildCounts[16] })`,
    wildCounts[16] < wildCounts[8] * 5,
    true,
  );
  // Source-only query (`path: null`) and stub adapter without `writtenSlotPrefix` open only the root
  // level for safe termination and literal/depth-1 reads; deep direct-write prefixes require an index.
  const stubTree = parser.parseAndScope('const h = { head: { next: { value: Map } } }; while (flag) h.head = h.head.next; const { head: { value: v } } = h;');
  const stubCensus = collectFileCensus(stubTree.node, [mutationShapesReducer()]);
  const fullAdapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-global',
    getWrittenContainerSlots: () => stubCensus.writtenContainerSlots,
    getContainerSlotIndex: () => stubCensus.containerSlotIndex,
  });
  const stubAdapter = {
    hasBinding: fullAdapter.hasBinding,
    getBinding: fullAdapter.getBinding,
    writtenContainerSlotValues: fullAdapter.writtenContainerSlotValues,
  };
  const stubDecl = parser.pickPath(stubTree, 'VariableDeclarator', path => path.node.id.type === 'ObjectPattern');
  const stubValues = writtenPatternSlotValues({
    pattern: stubDecl.node.id,
    init: stubDecl.node.init,
    name: 'v',
    ctx: { scope: stubDecl.scope, adapter: stubAdapter, path: null },
  });
  checkDeep(
    `${ parser.name }: settled slots/no path and stub adapter`,
    [...new Set(stubValues.filter(node => node.type === 'Identifier').map(node => node.name))].sort(),
    ['Map'],
  );
}
finish();
