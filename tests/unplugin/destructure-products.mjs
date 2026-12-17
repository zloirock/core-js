// Deferred values publish a fresh receiver role on every render. Defaults and receivers
// are read after child rewrites on the literal route; navigation keeps its prepared
// receiver unless explicitly overridden. A render never borrows the previous result.
import { runInNewContext } from 'node:vm';
import { createRequire } from 'node:module';
import { adapters, createChecker } from '../polyfill-provider/harness.mjs';
import createPlugin from '../../packages/core-js-unplugin/internals/plugin.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { isSynthProxyNav } from '../../packages/core-js-unplugin/internals/destructure-helpers.js';
import createDestructureDrains from '../../packages/core-js-unplugin/internals/destructure-drain.js';
import { noteRenderRetiredWrites } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { identifier, renderDestructurePrefix } from '../../packages/core-js-polyfill-provider/render.js';

const { check, checkDeep, finish } = createChecker('unplugin-destructure-products');
const parser = adapters.find(item => item.name === 'oxc');

// A replaced pattern keeps its source placement. A carried assignment needs its
// live conditional edge, but the structural query never needs a placement search.
for (const carried of [false, true]) {
  const program = parser.parseAndScope('unrelated(); let M; ({ Map: M } = globalThis);');
  const path = parser.pickPath(program, 'AssignmentExpression');
  const adapter = createEstreeAdapter({ method: 'usage-pure' });
  const unrelated = parser.pickPath(program, 'CallExpression').node;
  const { callee } = unrelated;
  const write = path.node;
  const label = carried ? 'carried' : 'replaced';
  let reads = 0;
  Object.defineProperty(unrelated, 'callee', {
    get() {
      reads++;
      return callee;
    },
  });
  check(`alias/${ label }/initial`, adapter.findTrustedAliasWrite(path.scope, 'M') === write, true);
  if (carried) {
    // Replacing a path marks it removed even when the new expression keeps the write.
    path.replaceWith({ type: 'LogicalExpression', operator: '&&', left: identifier('flag'), right: write });
  } else {
    noteRenderRetiredWrites(write.left);
    path.replaceWith(identifier('done'));
  }
  reads = 0;
  check(`alias/${ label }/placement`, adapter.findTrustedAliasWrite(path.scope, 'M') === write, !carried);
  if (!carried) check('replaced pattern skips the program search', reads, 0);
  reads = 0;
  check(`alias/${ label }/structure`, adapter.findTrustedAliasWrite(path.scope, 'M', { requirePlacement: false }) === write, true);
  check(`alias/${ label }/structural search`, reads, 0);
}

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

// Bodyless destructuring assignment heads, sequence prefix effects, and guarded bodyless slots.
{
  const babelParser = createRequire(import.meta.url)('@babel/parser');
  const pure = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
  function transform(source, id = '/input.mjs') {
    return createPlugin(pure).transform(source, id)?.code ?? source;
  }
  // A sequence capture replaces the parent job as well as its pattern.
  // Running that job afterwards would still declare its temporary.
  const captured = transform(`function read(obj, flag) {
    let at, a, x;
    flag && (({ values: { a, data: { at } = [] } = {}, x } = obj.box), 0);
    return [at, a, x];
  }`);
  const refs = captured.match(/\b_ref\d*\b/gu) ?? [];
  check('sequence capture keeps the inner method', captured.includes('/instance/at'), true);
  check('every temporary in the sequence has a use', refs.every(name => refs.indexOf(name) !== refs.lastIndexOf(name)), true);

  // The key effect separates the nested exclusion from its matching write.
  const excluded = transform(`let all, x;
    const box = {};
    flag && (({ Promise: { [(effect(), 'all')]: all }, x, ...box.rest } = globalThis), 0);
    use(all, x, box.rest);`);
  check('nested exclusion extracts the static', excluded.includes('/promise/all'), true);
  check('nested exclusion is stable on the next pass', transform(excluded), excluded);

  const unusedRest = transform('let cond = true, from, other, rest;\nif (cond) ({ Array: { from }, other, ...rest } = globalThis);');
  check('bodyless assignment declares _unused for surviving residual', /\bvar _unused;/u.test(unusedRest), true);
  const restRuntime = runInNewContext(`"use strict";\n${ unusedRest
    .replace(/^import _Array\$from .*$/m, 'const _Array$from = Array.from;')
    .replace(/^import _globalThis .*$/m, 'const _globalThis = { Array, other: 5, extra: 9 };')
  }\nJSON.stringify({ ok: from === Array.from, other, extra: rest.extra })`);
  check('bodyless assignment residual runtime', restRuntime, '{"ok":true,"other":5,"extra":9}');

  const sentinelPrefix = transform('let ready = true, n = 0, obj = {};\nif (ready) ({ [(n += 2, "from")]: obj[n] } = (n++, Array));');
  const sentinelRuntime = runInNewContext(`"use strict";\n${ sentinelPrefix
    .replace(/^import _Array\$from .*$/m, 'const _Array$from = Array.from;')
  }\nJSON.stringify({ n, keys: Object.keys(obj), ok: obj[3] === Array.from })`);
  check('bodyless assignment keeps prefix ahead of sentinel key', sentinelRuntime, '{"n":3,"keys":["3"],"ok":true}');

  const sentinelSetter = transform(
    'let k = 0, writes = 0, out = {};\n'
    + 'const box = { set value(v) { if (++writes > 1) throw new Error("dup"); } };\n'
    + 'if (ok) ({ [(++k, "from")]: out[k] } = box.value = Array);',
  );
  const setterRuntime = runInNewContext(`"use strict"; const ok = true;\n${ sentinelSetter
    .replace(/^import _Array\$from .*$/m, 'const _Array$from = Array.from;')
  }\nJSON.stringify({ k, writes, ok: out[1] === Array.from })`);
  check('bodyless assignment sentinel runs kept setter once', setterRuntime, '{"k":1,"writes":1,"ok":true}');

  const sentinelGetter = transform('let k = 0, reads = 0, out = {};\nconst box = { get v() { reads++; return 1; } };\nif (ok) ({ [(++k, "from")]: out[k] } = (box.v, Array));');
  const getterRuntime = runInNewContext(`"use strict"; const ok = true;\n${ sentinelGetter
    .replace(/^import _Array\$from .*$/m, 'const _Array$from = Array.from;')
  }\nJSON.stringify({ k, reads, ok: out[1] === Array.from })`);
  check('bodyless assignment sentinel keeps getter prefix', getterRuntime, '{"k":1,"reads":1,"ok":true}');

  const computedGetter = transform(
    'let hits = 0, dst = [];\n'
    + 'const state = { get ready() { hits++; throw new Error("boom"); } };\n'
    + 'if (ok) ({ from: dst[0] } = (state.ready, Array));',
  ).replace(/^import _Array\$from .*$/m, 'const _Array$from = Array.from;');
  let threw = false;
  try {
    runInNewContext(`"use strict"; const ok = true;\n${ computedGetter }`);
  } catch (error) {
    threw = error.message === 'boom';
  }
  check('bodyless assignment full consume keeps getter before computed target', threw, true);
  check('bodyless assignment full consume skips getter when guard false', runInNewContext(`"use strict"; const ok = false;\n${ computedGetter }\nhits`), 0);

  const strictFn = transform('export const r = (function({ from, ...rest } = Array) { function from() { return 17; } return from([1]); })();');
  check('strict direct function avoids duplicate let', !!babelParser.parse(strictFn, { sourceType: 'module' }), true);
  check('strict direct function keeps shadowed body binding', runInNewContext(`"use strict";\n${ strictFn.replace('export const r = ', '') }`), 17);

  const fieldMemo = transform('let a, from, isArray, rest;\nclass K { x = ({ inner: { a, from, isArray, ...rest } } = { inner: Array }); }\nnew K();');
  const fieldRuntime = runInNewContext(`"use strict";\n${ fieldMemo
    .replace(/^import _Array\$from .*$/m, 'const _Array$from = Array.from;')
  }\nJSON.stringify([typeof from, typeof isArray])`);
  check('field initializer shares outer varless memo slot', fieldRuntime, '["function","function"]');

  const classNameSrc = 'class Registry {\n'
    + '  Handler = class { static key = ["a", "b"].at(-1); };\n'
    + '  Sub = class extends ([Array].at(0)) {};\n'
    + '}\n'
    + 'function pick(C = class { static key = [1, 2].at(-1); }) { return C.name; }\n';
  const classNameOut = transform(classNameSrc);
  const classNameRt = runInNewContext(`"use strict";\n${ classNameOut
    .replaceAll(/^import _atMaybeArray .*$/gm, 'const _atMaybeArray = a => i => a[i < 0 ? a.length + i : i];')
    .replaceAll(/^import _nameMaybeFunction .*$/gm, 'const _nameMaybeFunction = fn => fn.name;')
  }\nconst reg = new Registry();\nJSON.stringify([reg.Handler.name, reg.Handler.key, reg.Sub.name, pick()])`);
  check('varless memo keeps inferred anonymous class names', classNameRt, '["Handler","b","Sub","C"]');

  const bodylessGuarded = transform('const M = cond ? Array : custom;\nlet from, of, foo;\nif (flag) ({ from, foo } = M);\nif (flag) ({ from, of, foo } = M);');
  check('bodyless if guarded alias injects from', bodylessGuarded.includes('@core-js/pure/actual/array/from'), true);
  check('bodyless if guarded alias injects of', bodylessGuarded.includes('@core-js/pure/actual/array/of'), true);
  const guardedRt = runInNewContext(`"use strict"; const cond = true, flag = true, custom = {};\n${ bodylessGuarded
    .replace(/^import _Array\$from .*$/m, 'const _Array$from = () => "poly-from";')
    .replace(/^import _Array\$of .*$/m, 'const _Array$of = () => "poly-of";')
  }\nJSON.stringify([from(), of()])`);
  check('bodyless if guarded alias runtime', guardedRt, '["poly-from","poly-of"]');

  const seqGetter = transform('let m;\nconst box = { get v() { throw new Error("boom"); } };\nok && (({ Map: m } = (box.v, globalThis)), 0);');
  check('sequence assignment injects Map', seqGetter.includes('@core-js/pure/actual/map'), true);
  const runnableSeqGetter = seqGetter.replace(/^import _Map .*$/m, 'const _Map = Map;');
  let seqThrew = false;
  try {
    runInNewContext(`"use strict"; const ok = true;\n${ runnableSeqGetter }`);
  } catch (error) {
    seqThrew = error.message === 'boom';
  }
  check('sequence assignment runs getter prefix when guard true', seqThrew, true);
  check('sequence assignment skips getter prefix when guard false', runInNewContext(`"use strict"; const ok = false;\n${ runnableSeqGetter }\nm`), undefined);

  const tsWrappedSeq = transform('let m, rest;\nif (c) (eff(), ({ Map: m, ...rest } = globalThis), 0) as any;', '/input.ts');
  check('TS-wrapped sequence injects Map', tsWrappedSeq.includes('@core-js/pure/actual/map'), true);
  check('TS-wrapped sequence keeps prefix under bodyless if', /if \(c\) \(\s*eff\(\),/u.test(tsWrappedSeq), true);

  const stmtSeqLog = [];
  const stmtSeq = transform('let m, rest;\n(log.push(1), ({ Map: m, ...rest } = globalThis), log.push(2));');
  runInNewContext(`"use strict";\n${ stmtSeq
    .replace(/^import _Map .*$/m, 'const _Map = Map;')
    .replace(/^import _globalThis .*$/m, 'const _globalThis = { Map, extra: 1 };')
    .replace(/^import _pushMaybeArray .*$/m, 'const _pushMaybeArray = a => a.push;')
    .replace(/^import _pushInstanceProperty .*$/m, 'const _pushInstanceProperty = a => a.push;')
  }`, { log: stmtSeqLog });
  check('statement sequence lifts leading effect once in order', JSON.stringify(stmtSeqLog), '[1,2]');

  const multiVarTail = transform('const log = [];\nconst box = { get arr() { log.push(1); return Array; } };\nif (c) var x = 1, { from } = (log.push("p"), box.arr);');
  const multiVarRuntime = runInNewContext(`"use strict"; const c = true;\n${ multiVarTail
    .replace(/^import _Array\$from .*$/m, 'const _Array$from = Array.from;')
    .replace(/^import _pushMaybeArray .*$/m, 'const _pushMaybeArray = a => a.push;')
  }\nJSON.stringify(log)`);
  check('multi-declarator bodyless var keeps tail getter after prefix', multiVarRuntime, '["p",1]');

  for (const [label, source, expected] of [
    ['or-assign', 'const log = []; const o = { set k(v) { log.push(1); } }; if (c) var x = 1, { Promise: P } = (o.k = globalThis) || self;', '[1]'],
    ['and-seq', 'const log = []; if (c) var x = 1, { Promise: P } = (log.push(1), globalThis) && globalThis;', '[1]'],
    ['nullish-assign', 'const log = []; const o = { set k(v) { log.push(1); } }; if (c) var x = 1, { Promise: P } = (o.k = globalThis) ?? self;', '[1]'],
    ['seq-write-tail', 'const log = []; const o = { set k(v) { log.push(2); } }; if (c) var x = 1, { Promise: P } = (log.push(1), o.k = globalThis);', '[1,2]'],
    ['seq-default-recv', 'const log = []; const box = { get arr() { log.push(2); return [9]; } }; if (c) var x = 1, { at = () => 0 } = (log.push(1), box.arr);', '[1,2]'],
    ['seq-inline-recv', 'const log = []; const box = { get arr() { log.push(2); return [9]; } }; if (c) var x = 1, { at } = (log.push(1), box.arr);', '[1,2]'],
    ['seq-nested-write', 'const log = []; const o = { set k(v) { log.push(2); } }; if (c) var x = 1, { from } = (log.push(1), (o.k = Array));', '[1,2]'],
  ]) {
    const out = transform(source);
    const result = runInNewContext(`"use strict"; const c = true;\n${ out
      .replaceAll(/^import _globalThis .*$/gm, 'const _globalThis = { Promise };')
      .replaceAll(/^import _Promise .*$/gm, 'const _Promise = Promise;')
      .replaceAll(/^import _Array\$from .*$/gm, 'const _Array$from = Array.from;')
      .replaceAll(/^import _atMaybeArray .*$/gm, 'const _atMaybeArray = a => a.at;')
      .replaceAll(/^import _pushMaybeArray .*$/gm, 'const _pushMaybeArray = a => a.push;')
    }\nJSON.stringify(log)`);
    check(`multi-declarator bodyless var runs discarded init once/${ label }`, result, expected);
  }
  const memoSeqLog = [];
  const memoSeq = transform('let f, o;\n(log.push(1), ({ at: f, flat: o } = (log.push(2), [1, 2])), log.push(3));');
  runInNewContext(`"use strict";\n${ memoSeq
    .replaceAll(/^import _atMaybeArray .*$/gm, 'const _atMaybeArray = a => a.at;')
    .replaceAll(/^import _flatMaybeArray .*$/gm, 'const _flatMaybeArray = a => a.flat;')
    .replaceAll(/^import _pushMaybeArray .*$/gm, 'const _pushMaybeArray = a => a.push;')
    .replaceAll(/^import _pushInstanceProperty .*$/gm, 'const _pushInstanceProperty = a => a.push;')
  }`, { log: memoSeqLog });
  check('statement sequence hoists initialized memo after leading effect', JSON.stringify(memoSeqLog), '[1,2,3]');
}

finish();
