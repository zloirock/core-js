import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { transformAsync } from '@babel/core';
import plugin from '../../packages/core-js-babel-plugin/index.js';
import createUnplugin from '../../packages/core-js-unplugin/internals/plugin.js';
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { collectFileCensus } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { resolveKey, resolveObjectName } from '../../packages/core-js-polyfill-provider/detect-usage/resolve.js';
import { escapedCtorReferencesReducer, mutationShapesReducer } from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';
import {
  staticContainerReceiverName,
  buildParameterArgumentSynthPlan,
  buildDestructureLeafMeta,
  classifyDestructureLeafHost,
  collectMemberUnionCandidates,
} from '../../packages/core-js-polyfill-provider/detect-usage/destructure.js';
import { adapters, createChecker, scenarioSource } from './harness.mjs';

const { check, finish } = createChecker('parameter-static-sources');

// Open callers carry no static proof, but both methods owe an instance claim for the key.
// Pure dispatches on the actual incoming receiver and preserves its own undefined properties.
for (const parser of adapters) for (const method of ['usage-global', 'usage-pure']) {
  for (const [name, source] of [
    ['export', 'export function read({ at }) { return at; }'],
    ['escape', 'function read({ at }) { return at; } hand(read);'],
    ['callback', 'subscribe(({ at }) => at);'],
    ['unknown invoker', 'function read({ at }) { return at; } invoke(read, foreign);'],
  ]) {
    const program = parser.parseAndScope(source);
    const objectPattern = parser.pickPath(program, 'ObjectPattern');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method });
    const meta = buildDestructureLeafMeta({
      descriptor: classifyDestructureLeafHost({ objectPattern }),
      key: 'at',
      adapter,
      parameterCallSites: parser.makeResolver().parameterCallSites,
    });
    const label = `${ parser.name }/${ method }/instance ${ name }`;
    check(`${ label } claim`, meta?.kind ?? null, 'property');
    check(`${ label } has no static receiver`, meta?.object, null);
    check(`${ label } retains the key`, meta?.key, 'at');
  }
}

for (const parser of adapters) for (const method of ['usage-global', 'usage-pure']) {
  for (const [name, setup, argument, expected, after = ''] of [
    ['member', 'const box = { value: Array };', 'box.value', 'Array'],
    ['literal', '', '({ value: Array }).value', 'Array'],
    ['nested literal', '', '({ box: { value: Array } }).box.value', 'Array'],
    ['returned value', 'function get() { return Array; }', 'get()', 'Array'],
    // Written caller slots prove no primary receiver. Global retains candidates for imports;
    // pure keeps an opaque parameter native, without inventing an identity-guard candidate.
    ['written slot', 'const box = { value: Array }; box.value = custom;', 'box.value', method === 'usage-global' ? ['Array'] : []],
    // a container bound to a NAMED call is indexed through the callee's literal: the write reaches
    // the read the same way
    ['written call-bound slot', 'const f = () => ({ value: Array }); const box = f(); box.value = custom;', 'box.value', method === 'usage-global' ? ['Array'] : []],
    ['assign getter', 'const box = { value: Array }; Object.assign(box, { get value() { return custom; } });', 'box.value', method === 'usage-global' ? ['Array'] : []],
    ['assign spread', 'const box = { value: Array }; Object.assign(box, { ...custom });', 'box.value', method === 'usage-global' ? ['Array'] : []],
    ['assign method', 'const box = { value: Array }; Object.assign(box, { value() {} });', 'box.value', method === 'usage-global' ? ['Array'] : []],
    ['assigned fresh getter', 'const box = { value: Array }; Object.assign(box, { get value() { return { from: () => 1 }; } });', 'box.value', null],
    ['assigned effectful getter', 'const box = { value: Array }; Object.assign(box, { get value() { effect(); return { from: () => 1 }; } });', 'box.value', null],
    ['assigned fresh data', 'const box = { value: Array }; Object.assign(box, { value: { from: () => 1 } });', 'box.value', null],
    ['written fresh data', 'const box = { value: Array }; box.value = { from: () => 1 };', 'box.value', null],
    ['conditional assign', 'const box = { value: Array }; if (flag) Object.assign(box, { get value() { return {}; } });', 'box.value', method === 'usage-global' ? ['Array'] : []],
    ['optional assign', 'const box = { value: Array }; Object.assign?.(box, { get value() { return {}; } });', 'box.value', method === 'usage-global' ? ['Array'] : []],
    [
      'shadowed assign',
      'const Object = custom; const box = { value: Array }; Object.assign(box, { get value() { return {}; } });',
      'box.value',
      method === 'usage-global' ? ['Array'] : [],
    ],
    [
      'patched assign',
      'Object.assign = custom; const box = { value: Array }; Object.assign(box, { get value() { return {}; } });',
      'box.value',
      method === 'usage-global' ? ['Array'] : [],
    ],
    [
      'assign setter target',
      'const box = { get value() { return Array; }, set value(value) {} }; Object.assign(box, { get value() { return {}; } });',
      'box.value',
      method === 'usage-global' ? ['Array'] : [],
    ],
    [
      'assign getter target',
      'const box = { set value(value) {}, get value() { return Array; } }; Object.assign(box, { get value() { return {}; } });',
      'box.value',
      method === 'usage-global' ? ['Array'] : [],
    ],
    [
      'assign duplicate unknown',
      'const box = { value: Array }; Object.assign(box, { get value() { return {}; } }, { value: custom });',
      'box.value',
      method === 'usage-global' ? ['Array'] : [],
    ],
    [
      'assign getter this',
      'const box = { value: Array }; Object.assign(box, { get value() { return this.other; }, other: custom });',
      'box.value',
      method === 'usage-global' ? ['Array'] : [],
    ],
    [
      'assign later restored',
      'const box = { value: Array }; Object.assign(box, { get value() { return {}; } }); box.value = Array;',
      'box.value',
      method === 'usage-global' ? ['Array'] : [],
    ],
    [
      'assign later opaque',
      'const box = { value: Array }; Object.assign(box, { get value() { return {}; } }); Object.assign(box, unknown);',
      'box.value',
      method === 'usage-global' ? ['Array'] : [],
    ],
    ['assign after read', 'const box = { value: Array };', 'box.value', method === 'usage-global' ? ['Array'] : [], 'Object.assign(box, { get value() { return {}; } });'],
    [
      'assign escaped holder',
      'const box = { value: Array }; Object.assign(box, { get value() { return {}; } }); mutate(box);',
      'box.value',
      method === 'usage-global' ? ['Array'] : [],
    ],
    ['assign mixed callers', 'const box = { value: Array }; Object.assign(box, { get value() { return {}; } });', 'box.value); read(Array', null],
    ['scoped callable namesake', 'other(() => { function read(held) { return held.from([2]); } read(custom); }); const box = { value: Array };', 'box.value', 'Array'],
    // a namesake of the callee bound elsewhere (a foreign parameter) is no read of the callee, so
    // its caller set stays closed - and stays closed when an escaping literal makes the escape
    // census ask the accountability question first, the order that once answered on names alone
    ['namesake parameter', 'function swap(read) {} const box = { value: Array };', 'box.value', 'Array'],
    [
      'namesake parameter beside an exported literal',
      'function swap(read) {} export const custom = { of: () => other }; const box = { value: Array };',
      'box.value',
      'Array',
    ],
    [
      'namesake parameter beside a handed-out literal',
      'function swap(read) {} const custom = { of: () => other }; hand(custom); const box = { value: Array };',
      'box.value',
      'Array',
    ],
    [
      'namesake pattern parameter beside an exported literal',
      'function swap({ read }) {} export const custom = { of: () => other }; const box = { value: Array };',
      'box.value',
      'Array',
    ],
    [
      'namesake local beside an exported literal',
      'function swap() { const read = 1; return read; } export const custom = { of: () => other }; const box = { value: Array };',
      'box.value',
      'Array',
    ],
    ['callee handed out through an exported literal', 'export const custom = { of: () => read }; const box = { value: Array };', 'box.value', null],
    // the method of a local literal resolves the way a function does: a namesake of the LITERAL's
    // name read bare, written or destructured in another scope opens nothing, while a bare read
    // of the literal itself does
    ['literal method', 'const lit = { of() { return Array; } };', 'lit.of()', 'Array'],
    ['literal method beside a namesake parameter', 'function swap(lit) { return lit; } const lit = { of() { return Array; } };', 'lit.of()', 'Array'],
    ['literal method beside a namesake pattern parameter', 'function swap({ lit }) { return lit; } const lit = { of() { return Array; } };', 'lit.of()', 'Array'],
    ['literal method beside a namesake local', 'function elsewhere() { const lit = 1; return lit; } const lit = { of() { return Array; } };', 'lit.of()', 'Array'],
    ['literal method beside a namesake member write', 'function elsewhere(lit) { lit.of = 1; } const lit = { of() { return Array; } };', 'lit.of()', 'Array'],
    ['literal method shadowed by a parameter', 'const lit = { of() { return Array; } }; function inner(lit) { read(lit.of()); }', 'custom', null],
    ['literal read bare', 'const lit = { of() { return Array; } }; hand(lit);', 'lit.of()', null],
    ['local shadow', 'function get() { const Array = custom; return Array; }', 'get()', null],
    ['mixed callers', 'const box = { value: Array };', 'box.value); read(custom', null],
  ]) {
    const program = parser.parseAndScope(`${ setup } function read(held) { return held.from([1]); } read(${ argument }); ${ after }`);
    const census = collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
    const read = parser.pickPath(program, 'MemberExpression', path => path.node.object.name === 'held'
      && path.parentPath.node.arguments?.[0]?.elements?.[0]?.value === 1);
    const resolver = parser.makeResolver();
    let scans = 0;
    const options = {
      method,
      getWrittenContainerSlots: () => census.writtenContainerSlots,
      getContainerSlotIndex: () => census.containerSlotIndex,
      getMutationRoots: () => census.mutationRoots,
    };
    const adapter = parser.name === 'babel' ? createBabelAdapter(options) : createEstreeAdapter(options);
    adapter.parameterStaticSources = new WeakMap();
    adapter.parameterCallSites = (...args) => {
      scans++;
      return resolver.parameterCallSites(...args);
    };
    function query() {
      return staticContainerReceiverName({ node: read.node.object, scope: read.scope, adapter, path: read });
    }
    const primary = Array.isArray(expected) ? null : expected;
    check(`${ parser.name }/${ method }/${ name } source`, query(), primary);
    const firstScans = scans;
    check(`${ parser.name }/${ method }/${ name } repeat`, query(), primary);
    check(`${ parser.name }/${ method }/${ name } cached census`, scans, firstScans);
    if (Array.isArray(expected)) {
      const candidates = collectMemberUnionCandidates({
        objectNode: read.node.object,
        computedKeyNode: null,
        primaryObject: null,
        primaryKey: 'from',
        scope: read.scope,
        adapter,
        path: read,
      });
      const names = [...new Set(candidates.filter(candidate => candidate.placement === 'static').map(candidate => candidate.object))].sort();
      check(`${ parser.name }/${ method }/${ name } possible static`, JSON.stringify(names), JSON.stringify(expected));
    }
    if (['assigned fresh getter', 'assigned effectful getter', 'assigned fresh data', 'written fresh data'].includes(name)) {
      const candidates = collectMemberUnionCandidates({
        objectNode: read.node.object,
        computedKeyNode: null,
        primaryObject: null,
        primaryKey: 'from',
        scope: read.scope,
        adapter,
        path: read,
      });
      check(
        `${ parser.name }/${ method }/${ name } has no static fallback`,
        candidates.filter(candidate => candidate.placement === 'static').length,
        0,
      );
    }
  }
}

// A static-looking key is not evidence for a constructor. The unrelated native caller
// keeps the source census active, so these negatives also cover files mixing both kinds.
for (const parser of adapters) for (const key of ['from', 'of', 'resolve', 'allSettled', 'groupBy']) {
  for (const [name, argument, expected] of [
    ['custom literal', `({ ${ key }: value => value })`, []],
    ['opaque receiver', 'custom', []],
    ['nested custom', `({ value: { ${ key }: value => value } }).value`, []],
    ['known and opaque', 'Array); readCustom(custom', ['Array']],
    ['two known constructors', 'Array); readCustom(Uint8Array', ['Array', 'Uint8Array']],
  ]) {
    const program = parser.parseAndScope(`
      function native(held) { return held.from([1]); }
      native(Array);
      function readCustom(customHeld) { return customHeld.${ key }([2]); }
      readCustom(${ argument });
    `);
    const census = collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
    const read = parser.pickPath(program, 'MemberExpression', path => path.node.object.name === 'customHeld');
    const options = {
      method: 'usage-global',
      getWrittenContainerSlots: () => census.writtenContainerSlots,
      getContainerSlotIndex: () => census.containerSlotIndex,
      getMutationRoots: () => census.mutationRoots,
    };
    const adapter = parser.name === 'babel' ? createBabelAdapter(options) : createEstreeAdapter(options);
    adapter.parameterStaticSources = new WeakMap();
    adapter.parameterCallSites = parser.makeResolver().parameterCallSites;
    const primary = staticContainerReceiverName({ node: read.node.object, scope: read.scope, adapter, path: read });
    const candidates = collectMemberUnionCandidates({
      objectNode: read.node.object,
      computedKeyNode: null,
      primaryObject: primary,
      primaryKey: key,
      scope: read.scope,
      adapter,
      path: read,
    });
    const names = [...new Set([primary, ...candidates.filter(candidate => candidate.placement === 'static')
      .map(candidate => candidate.object)].filter(Boolean))].sort();
    check(`${ parser.name }/${ name }/${ key } keeps only supplied constructors`, JSON.stringify(names), JSON.stringify(expected));
  }
}

// Definite stores kill the old slot; uncertain writes retain both sources. A custom
// replacement contributes no constructor merely because the read spells a static key.
for (const parser of adapters) for (const [name, setup, body, argument, key, expected] of [
  ['assignment', '', 'box.M = Map;', '{ M: Object }', 'groupBy', ['Map']],
  ['define property', '', "Object.defineProperty(box, 'M', { value: Map });", '{ M: Object }', 'groupBy', ['Map']],
  ['assign invoker', '', 'Reflect.apply(Object.assign, null, [box, { M: Map }]);', '{ M: Object }', 'groupBy', ['Map']],
  ['alias write', '', 'const alias = box; alias.M = Map;', '{ M: Object }', 'groupBy', ['Map', 'Object']],
  ['empty source alias', '', 'const alias = box; alias.M = Map;', '{}', 'groupBy', ['Map']],
  ['dynamic write', '', 'box[opaque] = Map;', '{ M: Object }', 'groupBy', ['Map', 'Object']],
  ['neighbor slot', '', 'box.other = Map;', '{ M: Object }', 'groupBy', ['Object']],
  ['shadowed constructor', 'const Map = custom;', 'box.M = Map;', '{ M: Object }', 'groupBy', []],
  ['namesake write', 'function other(box) { box.M = Map; return box; } other({});', 'box.M = custom;', '{ M: Object }', 'groupBy', []],
  ['custom returned slot', '', 'box.other = 1;', '{ M: { of: value => value } }', 'of', []],
]) {
  const program = parser.parseAndScope(`${ setup } function swap(box) { ${ body } return box; } swap(${ argument }).M.${ key }([1]);`);
  const census = collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
  const read = parser.pickPath(program, 'MemberExpression', path => path.node.property.name === key);
  const options = {
    method: 'usage-global',
    getWrittenContainerSlots: () => census.writtenContainerSlots,
    getContainerSlotIndex: () => census.containerSlotIndex,
    getMutationRoots: () => census.mutationRoots,
  };
  const adapter = parser.name === 'babel' ? createBabelAdapter(options) : createEstreeAdapter(options);
  const primary = staticContainerReceiverName({ node: read.node.object, scope: read.scope, adapter, path: read });
  const candidates = collectMemberUnionCandidates({
    objectNode: read.node.object,
    computedKeyNode: null,
    primaryObject: primary,
    primaryKey: key,
    scope: read.scope,
    adapter,
    path: read,
  });
  const names = [...new Set([primary, ...candidates.filter(candidate => candidate.placement === 'static')
    .map(candidate => candidate.object)].filter(Boolean))].sort();
  check(`${ parser.name }/${ name } return keeps reachable constructors`, JSON.stringify(names), JSON.stringify(expected));
}

// Recursive return paths must converge even when each call adds another member hop.
for (const parser of adapters) {
  const program = parser.parseAndScope('function recur() { return recur().nested; } recur().value.of(1);');
  collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
  const read = parser.pickPath(program, 'MemberExpression', path => path.node.property.name === 'of');
  const adapter = parser.name === 'babel' ? createBabelAdapter({ method: 'usage-global' }) : createEstreeAdapter({ method: 'usage-global' });
  const candidates = collectMemberUnionCandidates({
    objectNode: read.node.object,
    computedKeyNode: null,
    primaryObject: null,
    primaryKey: 'of',
    scope: read.scope,
    adapter,
    path: read,
  });
  check(`${ parser.name }/recursive return invents no source`, candidates.length, 0);
}

for (const parser of adapters) for (const [name, setup, pattern, argument, count] of [
  ['member', 'const box = { value: Array };', '{ of }', 'box.value', 1],
  ['conditional literal wrappers stay native', '', '{ value: { of } }', 'test() ? { value: Array } : { value: Array }', 0],
  ['effectful getter', 'const box = { get value() { effect(); return Array; } };', '{ of }', 'box.value', 0],
  ['foreign function scope', '', '{ of }', '(() => { const Array = custom; return Array; })()', 0],
  ['caller undefined property', '', '{ of = 7 }', '{ of: undefined }', 0],
]) {
  const program = parser.parseAndScope(`${ setup } function read(${ pattern }) { return of(1); } read(${ argument });`);
  collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
  const leafPatternPath = parser.pickPath(program, 'ObjectPattern', path => path.node.properties.some(prop => prop.key.name === 'of'));
  const adapter = parser.name === 'babel' ? createBabelAdapter({ method: 'usage-pure' }) : createEstreeAdapter({ method: 'usage-pure' });
  const plan = buildParameterArgumentSynthPlan({
    leafPatternPath,
    adapter,
    meta: { object: 'Array', key: 'of', placement: 'static' },
    parameterCallSites: parser.makeResolver().parameterCallSites,
    resolvePure: meta => meta.object === 'Array' && meta.key === 'of'
      ? { kind: 'static', entry: 'array/of', hintName: 'Array$of' } : null,
  });
  check(`${ parser.name }/${ name } caller mirrors`, plan?.targets.length ?? 0, count);
}

// Asking for a parameter key can build a reference index for the entire program.
// Check the direct key and the same key reached through a longer chain.
for (const parser of adapters) for (const [receiver, argument, init, local] of [
  ['obj', 'box', '{}', true],
  ['box', 'box', '({})', true],
  ['box', 'box', '{} as Record<string, any>', true],
  ['box', 'box', '[{ x: { y: 1 } }] as const', true],
  ['obj', 'globalThis', '{}', false],
]) {
  const program = parser.parseAndScope(`
    const box = ${ init };
    function read(obj, k) { return ${ receiver }[(k)].x.y; }
    read(${ argument }, "Promise");
  `);
  collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const member = parser.pickPath(program, 'MemberExpression', path => path.node.computed);
  let queries = 0;
  function resolveStaticKey() {
    queries++;
    return 'Promise';
  }
  const label = `${ parser.name }/key queries for ${ receiver } with ${ argument } and ${ init }`;
  resolveKey({ node: member.node.property, computed: true, scope: member.scope, path: member, adapter, resolveStaticKey });
  check(`${ label } direct`, queries === 0, local);
  queries = 0;
  const path = member.parentPath.parentPath;
  resolveObjectName({ objectNode: member.parentPath.node, scope: path.scope, path, adapter, resolveStaticKey });
  check(`${ label } nested`, queries === 0, local);
}

for (const parser of adapters) for (const [label, calls, expected] of [
  ['same key', 'read("Promise"); read("Promise");', 'Promise'],
  ['constant key', 'const k = "Promise"; read(k);', 'Promise'],
  ['mixed keys', 'read("Promise"); read("Set");', null],
  ['opaque caller', 'hand(read);', null],
  ['ordinary field', 'read("other");', null],
]) {
  const program = parser.parseAndScope(`function read(key) { return globalThis[key]; } ${ calls }`);
  const member = parser.pickPath(program, 'MemberExpression');
  const actual = parser.makeResolver().resolveClaimableComputedKeyName(member.node.property, member.scope, member);
  check(`${ parser.name }/parameter as realm key: ${ label }`, actual, expected);
}

for (const parser of adapters) {
  const program = parser.parseAndScope('(function (root, key) { root[key].prototype.finally = () => 99; })(globalThis, "Promise");');
  const census = collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
  check(`${ parser.name }/computed prototype store reaches the scoped pass`, census.hasMutationShapes, true);
}

// A computed parameter key only proves a constructor read. Slot replacement
// and deletion must still leave the fallback available on paths without a store.
for (const [label, targets, source, present, absent] of [
  ...[
    [{ ie: 11 }, 'if (!root.Promise) root.Promise = function Custom() {}; return [prev, root.Promise?.name];'],
    [{ ie: 11 }, 'if (typeof root.Promise === "function") return root.Promise.name; return prev ?? "none";'],
    [{ chrome: 60 }, 'if (!root.Promise.try) root.Promise.try = () => 99; return root.Promise.try(() => 7);'],
  ].map(([target, body]) => [
    `reading an unrelated global keeps the native probe in ${ body }`,
    target,
    `export const r = (function (root, name) { const prev = root[name]; ${ body } })(globalThis, "MyLib");`,
    '/actual/global-this',
    '/actual/promise',
  ]),
  ...[
    'const prev = root[name]; return prev === root.Promise;',
    'void root[key]; root[name].try = () => 99; return root.Promise.try(() => 7);',
    'root[key].try = () => 99; return root[name].try(() => 7);',
    'const { [key]: P } = root; return P === root.Promise;',
  ].map(body => [
    `preserve one receiver for ${ body }`,
    { chrome: 60 },
    `export function run(name) { return (function (root, key) { ${ body } })(globalThis, "Promise"); }`,
    '/actual/global-this',
    '/actual/promise',
  ]),
  ...[
    ['{ key }', 'globalThis, { key: "Promise" }'],
    ['[key]', 'globalThis, ["Promise"]'],
    ['key = "Promise"', 'globalThis'],
    ['key', '...[globalThis, "Promise"]'],
    ['key', 'globalThis,\n// core-js-disable-next-line -- leave the key untouched\n"Promise"'],
  ].map(([parameter, args]) => [
    `preserve one receiver through ${ parameter } with ${ args }`,
    { chrome: 60 },
    `function read(root, ${ parameter }) { root[key].try = () => 99; return root.Promise.try(() => 7); }\n`
    + `export const r = read(${ args });`,
    '/actual/global-this',
    '/actual/promise',
  ]),
  ...[
    'root.self[key] = custom',
    'globalThis.self[key] = custom',
    'const k = key; root.self[k] = custom',
    'Object.defineProperty(root.self, key, { value: custom })',
    'Object.defineProperties(root.self, { [key]: { value: custom } })',
    'Object.assign(root.self, { [key]: custom })',
    'Reflect.set(root.self, key, custom)',
    'Object.defineProperty(root, key, { value: custom })',
    'Reflect.defineProperty(root, key, { value: custom })',
    'Reflect.set(root, key, custom)',
    'Object.assign(root, { [key]: custom })',
    'Object.defineProperties(root, { [key]: { value: custom } })',
    '({ a: root[key] } = { a: custom })',
    'for (root[key] of [custom]) {}',
    'root[key]++',
  ].map(store => [
    `read before ${ store }`,
    { ie: 11 },
    `export const r = Promise.try(() => 7); (function (root, key) { ${ store }; })(globalThis, "Promise");`,
    '/promise/try',
  ]),
  ...[
    '{ const dp = "deleteProperty"; Reflect[dp](root[key], "try"); }',
    'Reflect.deleteProperty(root[key], "try")',
    '({ a: root[key].try } = { a: () => 99 })',
    'for (root[key].try of [() => 99]) {}',
  ].map(store => [
    `conditional ${ store }`,
    { chrome: 115 },
    `(function (root, key) { if (install) ${ store }; })(globalThis, "Promise"); export const r = Promise.try(() => 7);`,
    '/promise/try',
  ]),
  [
    'capture before the computed store',
    { chrome: 60 },
    'function f(root, key) { const P = root.Promise; root[key].try = () => 99; return P.try(() => 7); }'
    + ' export const r = f(globalThis, "Promise");',
    '/actual/promise"',
    'root.Promise',
  ],
  [
    'a direct static read through a computed parameter needs the method, too',
    { chrome: 60 },
    'function f(root, key) { return root[key].try(() => 7); } export const r = f(globalThis, "Promise");',
    '/promise/try',
    '/promise/constructor',
  ],
  [
    'an early native write of undefined still sets the flag',
    { chrome: 115 },
    'import "cycle"; export function run() {\n// core-js-disable-next-line -- preserve the native receiver\nconst P = Promise;\n'
    + 'function put(t) { t.try = undefined; } put(globalThis);\n'
    + '// core-js-disable-next-line -- native constructor\nif (install) put(Promise);\nreturn typeof P.try; }',
    '_Promise$tryWritten',
    '_nativePromise$try',
  ],
  ...[
    'Reflect.set(root[key], "try", () => 99)',
    'Object.assign(root[key], { try: () => 99 })',
  ].map(store => [
    store,
    { chrome: 60 },
    `(function (root, key) { ${ store }; })(globalThis, "Promise"); export const r = Promise.try(() => 7);`,
    '/actual/promise"',
    '/promise/constructor',
  ]),
  [
    'early call from a cyclic importer',
    { chrome: 60 },
    'import "cycle"; export function run() {\n// core-js-disable-next-line -- preserve the native receiver\nconst P = Promise;\n'
    + 'function put(t) { t.try = () => 99; } put(globalThis);\n'
    + '// core-js-disable-next-line -- pass the native constructor\nif (install) put(Promise);\nreturn P.try(() => 7); }',
    '/promise/try',
    '_nativeglobalThis$Promise[0]',
  ],
  [
    'native and imported constructors have distinct write flags',
    { chrome: 60 },
    'import Q from "@core-js/pure/actual/promise/constructor";\n// core-js-disable-next-line -- native\nconst P = Promise;\n'
    + 'function put(t) { t.try = undefined; } put(globalThis);\n'
    + '// core-js-disable-next-line -- native\nif (install) put(Promise);\nexport const r = [typeof Q.try, typeof P.try];',
    '_Promise$tryWritten2',
  ],
  [
    'guarded static shares a previously imported namespace',
    { ie: 11 },
    'const R = Reflect; let o = {}; function read(k) { return o[k].get({ x: 7 }, "x"); } o = globalThis; export const r = read("Reflect");',
    '/actual/reflect"',
    '/reflect/namespace',
  ],
  ...[
    'new (o[k])(done => done(7))',
    // eslint-disable-next-line no-template-curly-in-string -- interpolation in the transformed source
    '`${o[k]}`',
  ].map(expression => [
    `guarded constructor without a static in ${ expression }`,
    { ie: 11 },
    `let o = {}; function read(k) { return ${ expression }; } o = globalThis; export const r = read("Promise");`,
    '/promise/constructor',
    '/actual/promise"',
  ]),
  [
    'read before global replacement',
    { ie: 11 },
    'export const r = Promise.try(() => 7); (function (root, key) { root[key] = custom; })(globalThis, "Promise");',
    '/promise/try',
  ],
  [
    'conditional deletion',
    { chrome: 115 },
    '(function (root, key) { if (install) delete root[key].try; })(globalThis, "Promise"); export const r = Promise.try(() => 7);',
    '/promise/try',
  ],
  [
    'hoisted reader',
    { chrome: 60 },
    'function use() { return P.try(() => 7); } function put(t) { t.try = () => 99; }'
    + ' const P = Promise; put(globalThis); if (install) put(Promise); export const r = use();',
    '/actual/promise"',
    '/promise/try',
  ],
  [
    'disabled caller keeps the literal selection',
    { ie: 11 },
    'function pick(flag) { return (flag ? Array : Set).from([1]); }\n'
    + '// core-js-disable-next-line -- only the call is disabled\nexport const r = pick(true);',
    '/array/from',
    '/set/constructor',
  ],
  [
    'disabled alias and installer share the native constructor',
    { chrome: 60 },
    '// core-js-disable-next-line -- preserve the native receiver\nconst P = Promise;\n'
    + 'function put(t) { t.try = undefined; } put(globalThis);\n'
    + '// core-js-disable-next-line -- pass the native constructor\nif (install) put(Promise);\nexport const r = typeof P.try;',
    '/promise/try',
    '/actual/promise"',
  ],
]) {
  const options = { method: 'usage-pure', version: '4.0', targets };
  const babel = (await transformAsync(source, { filename: 'input.mjs', configFile: false, babelrc: false, plugins: [[plugin, options]] })).code;
  const unplugin = createUnplugin(options).transform(source, 'input.mjs')?.code ?? source;
  for (const [emitter, code] of Object.entries({ babel, unplugin })) {
    check(`${ emitter }/${ label } keeps ${ present }`, code.includes(present), true);
    if (absent) check(`${ emitter }/${ label } omits ${ absent }`, code.includes(absent), false);
  }
}

// A full entry requested by a sibling after pre must not redeclare the binding already in the source.
for (const esm of [true, false]) {
  const filename = esm ? 'late.mjs' : 'late.cjs';
  const instance = createUnplugin({ method: 'usage-pure', version: '4.0', targets: { chrome: 60 }, importStyle: esm ? 'import' : 'require' });
  const first = instance.transform('new Promise(() => {});', filename, 'pre').code;
  const added = esm ? 'export const P = Promise;' : 'module.exports = Promise;';
  const { code } = instance.transform(`${ first }\n${ added }`, filename, 'post');
  if (esm) {
    const { ast } = await transformAsync(code, { ast: true, code: false, configFile: false, babelrc: false });
    check('post binds both Promise entries', ast.program.body.filter(node => node.type === 'ImportDeclaration').length, 2);
  } else {
    const module = {};
    runInNewContext(code, { module, require: createRequire(import.meta.url) });
    check('post exports the full Promise entry', typeof module.exports.resolve, 'function');
  }
}

// A member key from an enum can still name the method being written.
{
  const source = 'enum E { K = "from" } Array[E.K] = () => [99]; export const r = Array.from([1]);';
  const options = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
  scenarioSource(source);
  const babel = (await transformAsync(source, {
    filename: 'input.ts',
    configFile: false,
    babelrc: false,
    parserOpts: { plugins: ['typescript'] },
    plugins: [[plugin, options]],
  })).code;
  const unplugin = createUnplugin(options).transform(source, 'input.ts')?.code ?? source;
  for (const [emitter, code] of Object.entries({ babel, unplugin })) {
    check(`${ emitter } keeps the enum-keyed write`, code.includes('Array[E.K]'), true);
    check(`${ emitter } calls the installed method`, code.includes('Array.from([1])'), true);
  }
}

// eslint-disable-next-line no-template-curly-in-string -- the interpolation belongs to the source under test
const templateReceiver = 'root[`${key}`]';
const patch = 'const out = root || {}; const P = out.Promise; if (!P.try) P.try = () => 99;';
for (const [targets, body, expected, prefix = null, standalone = false, classic = false] of [
  [{ chrome: 60 }, 'let n = 0; const result = root[(n++, key)].try(() => 7); return n === 1 ? result : 0;', 7],
  [{ chrome: 60 }, `return ${ templateReceiver }.try(() => 7);`, 7],
  [{ chrome: 60 }, 'return root[key || "Promise"].try(() => 7);', 7],
  [{ chrome: 60 }, 'function get() { return "Promise"; } return root[get()].try(() => 7);', 7],
  [{ chrome: 60 }, 'var fake = { Promise: { try: () => 55 } }; void root[(eval("root = fake"), key)]; return root[key].try(() => 7);', 55, ''],
  [{ chrome: 60 }, 'return root[(key)].try(() => 7);', 7],
  // The local read must not invalidate the outer parameter's constructor proof.
  [{ ie: 11 }, 'if (!flag) { const root = {}; return root[key]; } return typeof root[key];', 'function'],
  ...['parseInt', 'parseFloat'].flatMap(key => [
    [{ ie: 11 }, `function f(obj, k) { return obj[k]("10"); } f(Number, "${ key }");`, 10, '', true],
    [{ ie: 11 }, `function f(k) { function g(obj = Number) { return obj[k]("10"); } return g(); } f("${ key }");`, 10, '', true],
  ]),
  [
    { chrome: 60 },
    'let o = {}; function read(k) { return "resolve" in o[k]; } o = globalThis; read("Promise") ? 7 : 0;',
    7,
    '',
    true,
  ],
  [
    { chrome: 60 },
    'let o = {}; function read(k) { return o[k].keyFor(Symbol.for("test")); } o = globalThis; read("Symbol");',
    'test',
    '',
    true,
  ],
  // The result of a destructuring assignment is the entire constructor.
  ...[
    'o[k].hasOwnProperty("resolve") ? 7 : 0',
    'o[k].valueOf().resolve(7)',
    '({ name } = o[k]).resolve(7)',
  ].map(expression => [
    { chrome: 60 },
    `let o = {}; function read(k) { let name; return ${ expression }; } o = globalThis; read("Promise");`,
    7,
    '',
    true,
  ]),
  [
    { chrome: 60 },
    'let o = {}; function read(k) { let name; return ({ name } = o[k]); } o = globalThis; read("Promise").resolve(7);',
    7,
    '',
    true,
  ],
  // A native constructor can still need a missing method.
  [{ chrome: 115 }, 'let o = {}; function read(k) { return o[k].try(() => 7); } o = globalThis; read("Promise");', 7, '', true],
  // The key may only become known after the escape census. The guarded constructor still owes its statics.
  ...[
    ['o[k].resolve(7)'],
    ['o[k].try(() => 7)'],
    ['o[k]?.resolve(7)'],
    ['o[k]["resolve"](7)'],
    ['o[k][method](7)', 'const method = "resolve";'],
    ['get(k).resolve(7)', 'function get(key) { return o[key]; }'],
  ].map(([expression, setup = '']) => [
    { chrome: 60 },
    `new Promise(() => {}); let o = {}; ${ setup } function read(k) { return ${ expression }; } o = globalThis; read("Promise");`,
    7,
    '',
    true,
  ]),
  [
    { ie: 11 },
    'const obj = { Promise }; function put(k) { obj[k].try = () => 99; } put("Promise"); Promise.try(() => 7);',
    99,
    '',
    true,
  ],
  // Files with direct eval or with retain the original receiver even in a separate function.
  [{ chrome: 60 }, 'return root[key].try(() => 7);', TypeError, 'function other() { eval("1"); }'],
  [{ chrome: 60 }, 'return root[key].try(() => 7);', 7, 'eval?.("1");'],
  [{ chrome: 60 }, 'var fake = { Promise: { try: () => 55 } }; eval("root = fake"); return root[key].try(() => 7);', 55, ''],
  [{ chrome: 60 }, 'return root[key].try(() => 7);', TypeError, 'function other(o) { with (o) { return x; } }'],
  ...['with ({ prop: key }) { var k = prop; }', 'if (true) { with ({ prop: key }) { var k = prop; } }'].map(statement => [
    { chrome: 60 },
    `var prop = "Object"; ${ statement } root[k].try = () => 99; return root.Promise.try(() => 7);`,
    99,
    '',
  ]),
  // The actual constructor still needs its inherited static guard in a dynamic scope.
  ...['eval("1");', 'with ({}) {}', 'let count = 0; count++;'].map(prelude => [
    { ie: 11 },
    'function read(g) { return g?.RangeError.isError(0); } read(null);'
    + ' read(globalThis) === false && read({ RangeError: { isError() { return this.value; }, value: 29 } });',
    29,
    prelude,
    true,
    true,
  ]),
  // A classic script's top-level var and its global property share a slot.
  ...[
    'globalThis.g = fake;',
    'this.g = fake;',
    'function set() { eval("g = fake"); } globalThis.set();',
    'Object.defineProperty(globalThis, "g", { value: fake });',
    '(0, eval)("g = fake");',
    'eval?.("g = fake");',
    'Function("g = fake")();',
  ].map(write => [
    { chrome: 60 },
    `${ write } (function (root, key) { return root[key].try(() => 7); })(g, "Promise");`,
    55,
    'var g = globalThis; const fake = { Promise: { try: () => 55 } };',
    true,
    true,
  ]),
  [
    { chrome: 60 },
    '(function (root, key) { root[key].try = () => 99; return root.Promise.try(() => 7); })(globalThis, k);',
    99,
    'var k = "Object"; globalThis.k = "Promise";',
    true,
    true,
  ],
  [{ chrome: 60 }, 'return root[key].try(() => 7);', 7, 'var unrelated = 1;', false, true],
  [
    { chrome: 60 },
    '(function (root, key) { return root[key].try(() => 7); })(g, "Promise");',
    7,
    'const g = globalThis;',
    true,
    true,
  ],
  [
    { chrome: 60 },
    'if (true) { function run() { with ({ k: "Promise" }) { return put(globalThis, k); } } } run();',
    99,
    'var k = "Object"; function put(root, key) { root[key].try = () => 99; return root.Promise.try(() => 7); }',
    true,
  ],
  // The caller can supply a shadowed name or an alias changed by a called function.
  ...[
    'with ({ window: fake }) { read(window, "Promise"); }',
    'var g = globalThis; with ({ g: fake }) { var alias = g; } read(alias, "Promise");',
    'var g = globalThis; function set() { eval("g = fake"); } set(); read(g, "Promise");',
    'var g = globalThis; if (true) { function set() { eval("g = fake"); } } set(); read(g, "Promise");',
    'var g = globalThis; { function set() { eval("g = fake"); } } [0].forEach(set); read(g, "Promise");',
    'let g = globalThis; const o = { set() { eval("g = fake"); } }; const prev = o.set; const { set } = o; set(); read(g, "Promise");',
    'let g = globalThis; class C { static set() { eval("g = fake"); } } const prev = C.set; const { set } = C; set(); read(g, "Promise");',
    'var g = globalThis; function h() { eval("g = fake"); } [0].forEach(h); read(g, "Promise");',
  ].map(call => [
    { chrome: 60 },
    call,
    55,
    `
      var fake = { Promise: { try: () => 55 } };
      function read(root, key) { return root[key].try(() => 7); }
    `,
    true,
  ]),
  [
    { chrome: 60 },
    'with ({ k: "Promise" }) { put(globalThis, k); }',
    99,
    `
      var k = "Object";
      function put(root, key) { root[key].try = () => 99; return root.Promise.try(() => 7); }
    `,
    true,
  ],
  [{ chrome: 60 }, 'with ({ root: { Promise: { try: () => 55 } } }) { return root[key].try(() => 7); }', 55, ''],
  [{ ie: 11 }, 'const lib = root.MyLib; return typeof root[key];', 'undefined'],
  [{ ie: 11 }, 'delete root.self[key]; return root[key] === undefined;', true],
  [{ ie: 11 }, 'const s = "self"; root[s][key] = 1; return root[key] === 1;', true],
  // A fallback alias, an unresolved key or a replaced slot keeps the original receiver.
  ...[
    'const P = (root || {}).Promise; root[key].try = () => 99; return P.try(() => 7);',
    'root[key].try = () => 99; const out = root || {}; return out.Promise.try(() => 7);',
    'const f = () => { root[k].try = () => 99; return root.Promise.try(() => 7); }; const k = "Promise"; return f();',
    'let k; if (flag) k = "Promise"; if (flag) root[k].try = () => 99; return flag ? root.Promise.try(() => 7) : 0;',
    'if (flag) key = "Promise"; root[key].try = () => 99; return root.Promise.try(() => 7);',
    'root[key + ""].try = () => 99; return root.Promise.try(() => 7);',
    'const out = root || {}; root[key].try = () => 99; return out[name].try(() => 7);',
    ...[
      'read.bind(null, ...[globalThis, "Promise"])()',
      'read.apply(null, [...[globalThis, "Promise"]])',
      'Reflect.apply(read, null, [globalThis,\n// core-js-disable-next-line -- preserve the key\n"Promise"])',
    ].map(call => `function read(r, k) { r[k].try = () => 99; return r.Promise.try(() => 7); } return ${ call };`),
  ].map(source => [{ chrome: 60 }, source, 99]),
  ...[
    'root[key] = Custom',
    'root[name] = Custom',
    'root.self[key] = Custom',
    'root.globalThis[key] = Custom',
    'Object.defineProperty(root.self, key, { value: Custom })',
    'Object.assign(root.self, { [key]: Custom })',
    'Reflect.set(root.self, key, Custom)',
    'Object.defineProperty(root, key, { value: Custom })',
    'Object.assign(root, { [key]: Custom })',
    'Reflect.set(root, key, Custom)',
  ].map(store => [
    { ie: 11 },
    `function Custom() {} if (!root[key]) ${ store }; return root[key] === Custom && root.Promise === Custom;`,
    true,
  ]),
  ...[
    'if (!root[key].try) root[key].try = () => 99; return Promise.try(() => 7);',
    'let n = 0; root[(n++, key)].try = () => 99; return n === 1 ? Promise.try(() => 7) : 0;',
    `${ templateReceiver }.try = () => 99; return Promise.try(() => 7);`,
    'root[key || "Promise"].try = () => 99; return Promise.try(() => 7);',
    'if (!root[(key)].try) root[(key)].try = () => 99; return Promise.try(() => 7);',
    'if (!root[key]["try"]) root[key]["try"] = () => 99; return Promise.try(() => 7);',
    ...[
      'Object.defineProperty(root[key], "try", { value: () => 99 })',
      'Object.defineProperties(root[key], { try: { value: () => 99 } })',
      'Object.assign(root[key], { try: () => 99 })',
      'Reflect.set(root[key], "try", () => 99)',
    ].map(store => `if (!root[key].try) ${ store }; return Promise.try(() => 7);`),
    `void root[key]; ${ patch } return P.try(() => 7);`,
    `${ patch } void root[key]; return P.try(() => 7);`,
  ].map(source => [{ chrome: 115 }, source, 99]),
]) {
  const options = { method: 'usage-pure', version: '4.0', targets, importStyle: 'require' };
  const script = prefix !== null;
  const source = standalone ? prefix + body : `${ prefix ?? '' }(function (root, key) { ${ body } })(globalThis, "Promise");`;
  const filename = classic ? 'input.js' : script ? 'input.cjs' : 'input.mjs';
  const babelOptions = {
    filename,
    sourceType: script ? 'script' : 'module',
    parserOpts: { createParenthesizedExpressions: true },
    configFile: false,
    babelrc: false,
    plugins: [[plugin, options]],
  };
  let babel = source;
  let unplugin = source;
  for (const pass of [1, 2]) {
    babel = (await transformAsync(babel, babelOptions)).code;
    unplugin = createUnplugin(options).transform(unplugin, filename)?.code ?? unplugin;
    for (const [emitter, code] of Object.entries({ babel, unplugin })) {
      // Writes through the global-this import must stay in this VM, even across passes.
      const setup = `
        const require = id => id.endsWith('/global-this') ? globalThis : load(id);
        globalThis.self = globalThis;
        delete Promise.try;
        delete Error.isError;
        delete Number.parseInt;
        delete Number.parseFloat;
        ${ targets.ie ? 'delete globalThis.Promise;' : '' }
      `;
      const label = `${ emitter }/pass ${ pass }/${ body }`;
      if (targets.chrome === 60) check(`${ label } uses a Promise import`, code.includes('/actual/promise'), expected === 7);
      if (targets.chrome === 60 && standalone && expected === 7) {
        check(`${ label } shares one full Promise import`, code.includes('/actual/promise/constructor'), false);
      }
      const context = { load: createRequire(import.meta.url), flag: true, name: 'Promise' };
      if (expected === TypeError) {
        assert.throws(() => runInNewContext(setup + code, { ...context }), { name: 'TypeError', message: /try is not a function/u }, label);
        const installed = runInNewContext(`${ setup }Promise.try = fn => fn();\n${ code }`, context);
        check(`${ label } calls the supplied method`, await installed, 7);
        continue;
      }
      const result = runInNewContext(setup + code, context);
      check(label, await result, expected);
    }
  }
}

finish();
