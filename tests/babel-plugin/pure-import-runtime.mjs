// Source ownership and import flavor survive printing, reparsing and a fresh plugin instance.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import babelPlugin from '../../packages/core-js-babel-plugin/index.js';
import createUnplugin from '../../packages/core-js-unplugin/internals/plugin.js';
import { runInWorker } from '../transpiler-differential/realm-runner.mjs';
import { runtimeKey } from '../transpiler-differential/serialize.mjs';
import { createChecker, repeatsDefaultPass, scenarioSource } from '../polyfill-provider/harness.mjs';

const requireBabel = process.env.BABEL_REQUIRE_FROM
  ? createRequire(pathToFileURL(`${ path.resolve(process.env.BABEL_REQUIRE_FROM) }/`).href)
  : createRequire(import.meta.url);
const { transformAsync } = requireBabel('@babel/core');
const { check, finish } = createChecker('pure-import-runtime');
const OPTIONS = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
const TMP = path.join(import.meta.dirname, '../transpiler-differential/tmp');
await fs.ensureDir(TMP);
const DIR = await fs.mkdtemp(path.join(TMP, 'pure-import-'));
let count = 0;

async function transform(source, host, options = {}, filename = path.join(DIR, 'input.mjs')) {
  scenarioSource(source);
  const config = { ...OPTIONS, ...options };
  if (host === 'babel') return (await transformAsync(source, {
    configFile: false,
    babelrc: false,
    filename,
    plugins: [[babelPlugin, config]],
    ...filename.endsWith('.mts') && { parserOpts: { plugins: ['typescript'] } },
  })).code;
  return createUnplugin(config).transform(source, filename)?.code ?? source;
}

async function cycleStages(source, host, options, file) {
  const first = await transform(source, host, options, file);
  const stages = [['first', first], ['reparse', await transform(first, host, options, file)]];
  if (host === 'unplugin') {
    const plugin = createUnplugin({ ...OPTIONS, ...options });
    const pre = plugin.transform(source, file, 'pre')?.code ?? source;
    stages.push(['pre+post', plugin.transform(pre, file, 'post')?.code ?? pre]);
  }
  return stages;
}

try {
  // A fresh worker loads the actual ESM cycle for each output. The dependency
  // observes the exported function and its identity before the main body starts.
  const cycleFile = path.join(DIR, 'cycle.mjs');
  const launcher = path.join(DIR, 'launch.mjs');
  await fs.outputFile(launcher, `import { createRequire } from 'node:module';
const load = createRequire(import.meta.url);
export const effects = [];
globalThis.require = source => { effects.push(source); return load(source); };
export const { r } = await import('./cycle.mjs');`);
  await fs.outputFile(path.join(DIR, 'back.mjs'), `import { read } from './cycle.mjs';
export function observe() {
  try { const f = read(); return [f, f === undefined ? 'absent' : f([3])[0]]; }
  catch (error) { return [null, error.name]; }
}
export const early = observe();`);
  await fs.outputJson(path.join(DIR, 'node_modules/cycle-pure/package.json'), {
    name: 'cycle-pure',
    type: 'module',
    exports: { './actual/array': './array.mjs', './actual/array/from': './from.mjs' },
  });
  await fs.outputFile(path.join(DIR, 'node_modules/cycle-pure/from.mjs'), 'export default xs => xs;');
  await fs.outputFile(path.join(DIR, 'node_modules/cycle-pure/array.mjs'), 'import from from "./from.mjs"; export default { from };');
  const dependency = "import { early, observe } from './back.mjs';";
  const array = "import C from '@core-js/pure/actual/array';";
  const realm = "import C from '@core-js/pure/actual/global-this';";
  const realmNamespace = "import * as C from '@core-js/pure/actual/global-this';";
  const narrowMap = "import C from '@core-js/pure/actual/map/constructor';";
  const customArray = `${ dependency } import C from 'cycle-pure/actual/array'; export function read() { return C.from; }`;
  const computedMap = `${ dependency } ${ narrowMap }
export function read() {
  let keys = 0;
  try { return C[(keys++, 'groupBy')]([Array.from], () => 1).get(1)[0]; }
  finally { if (keys !== 1) throw new RangeError(); }
}`;
  const forced = { importStyle: 'require' };
  for (const host of ['babel', 'unplugin']) {
    if (repeatsDefaultPass(host)) continue;
    const body = 'function local() { return Array.from; }';
    for (const input of [`import './back.mjs'; ${ body } export const r = local();`, `${ body } module.exports = local;`]) {
      const code = await transform(input, host, forced);
      check(`${ host }/ordinary require binding`, /var [\w$]+ = require\(/.test(code), true);
    }
  }
  const cycleCases = [
    ['generated', `${ dependency } export function read(require, value = Array.from) { return value; }`, forced, 3],
    ['declaration first', `export default function read() { return Array.from([Array.from])[0]; } export { read }; ${ dependency }`, forced, 3],
    ['authored require', `const prior = require('@core-js/pure/actual/array/from'); ${ dependency } export function read() { return Array.from; }`, forced, 3],
    ['namespace', `${ dependency } ${ array } export function read() { return C.from; }`, {}, 'TypeError'],
    ['opted-out import', `${ dependency }\n// core-js-disable-next-line\n${ array }\nexport function read() { return C.from; }`, {}, 'TypeError'],
    ['namespace alias', `${ dependency } ${ array } export function read() { const held = C; return held.from; }`, {}, 'TypeError'],
    ['namespace fallback', `${ dependency } ${ array } export function read() { const { from } = C ?? { from: () => [99] }; return from; }`, {}, 99],
    [
      'stored narrow fallback',
      `${ dependency } ${ narrowMap } export function read() {
        let held;
        const { groupBy } = (held = C) ?? { groupBy: null };
        if (held !== C) throw new RangeError();
        return groupBy ? groupBy([Array.from], () => 1).get(1)[0] : undefined;
      }`,
      {},
      'absent',
      'absent',
    ],
    [
      'ESM fallback',
      `${ dependency } import C from 'cycle-pure/actual/array'; export function read() { const { from } = C ?? {}; return from; }`,
      { additionalPackages: ['cycle-pure'] },
      'ReferenceError',
    ],
    ['narrow namespace', `${ dependency } ${ narrowMap } export function read() { return C.groupBy([Array.from], () => 1).get(1)[0]; }`, {}, 'TypeError', 'TypeError'],
    ['narrow computed key', computedMap, {}, 'TypeError', 'TypeError'],
    ['namespace first', `${ array } ${ dependency } export function read() { return C.from; }`, {}, 3],
    ['realm', `${ dependency } ${ realm } export function read(Array) { return C.Array.from; }`, {}, 'TypeError'],
    ['destructured realm', `${ dependency } ${ realm } export function read() { const { Array: { from } } = C; return from; }`, {}, 'TypeError'],
    ['namespace default realm', `${ dependency } ${ realmNamespace } export function read() { return C.default.Array.from; }`, {}, 'TypeError'],
    ['prefixed realm', `${ dependency } ${ realm } export function read() { return (0, C).Array.from; }`, {}, 'TypeError'],
    ['optional realm', `${ dependency } ${ realm } export function read(Array) { return C?.[(C.Array, 'Array')].from; }`, {}, 'absent'],
    ['ESM default', customArray, { package: 'cycle-pure' }, 'ReferenceError'],
    ['additional package', customArray, { additionalPackages: ['cycle-pure'] }, 'ReferenceError'],
    ['ESM default with require output', customArray, { ...forced, package: 'cycle-pure' }, 'ReferenceError', 3, false],
    ['additional ESM package with require output', customArray, { ...forced, additionalPackages: ['cycle-pure'] }, 'ReferenceError', 3, false],
    ['constructor presence', `${ dependency } ${ realm } export function read() { return C ? Array.from : undefined; }`, {}, 'absent'],
    ['static presence', `${ dependency } ${ array } export function read() { return typeof C.from === 'function' ? Array.from : undefined; }`, {}, 'TypeError'],
    ['static membership', `${ dependency } ${ array } export function read() { return 'from' in C ? Array.from : undefined; }`, {}, 'TypeError'],
    ['narrow membership', `${ dependency } ${ narrowMap } export function read() { return 'groupBy' in C ? Array.from : undefined; }`, {}, 'TypeError', 'absent'],
    ['multiple statics', `${ dependency } ${ realm } export function read() { const { from, of } = C.Array; return of(from)[0]; }`, {}, 'TypeError'],
    ['default parameter', `${ dependency } ${ narrowMap } export function read({ groupBy } = C) { return groupBy([Array.from], () => 1).get(1)[0]; }`, {}, 'TypeError', 'TypeError'],
    ['realm property', `${ dependency } ${ realm } export function read() { const { structuredClone: clone } = C; return clone(1) === 1 ? Array.from : undefined; }`, {}, 'TypeError'],
  ];
  for (const [label, body, options, early, nativeLater = 3, generatedRequire = options.importStyle === 'require'] of cycleCases) {
    const source = `${ body }
const later = observe();
export const r = [early[1], later[1], early[0] === later[0], observe()[0] === later[0]];`;
    function expected(later) { return `OK|${ JSON.stringify([early, later, early === later, true]) }|`; }
    const calls = label === 'authored require' ? ['@core-js/pure/actual/array/from'] : [];
    await fs.outputFile(cycleFile, source);
    if (!repeatsDefaultPass('native')) check(`cycle/${ label }/native`, await runInWorker(launcher, { strip: false }), expected(nativeLater) + JSON.stringify(calls));
    if (generatedRequire) calls.push('@core-js/pure/actual/array/from');
    for (const host of ['babel', 'unplugin']) {
      if (repeatsDefaultPass(host)) continue;
      for (const [stage, output] of await cycleStages(source, host, options, cycleFile)) {
        await fs.outputFile(cycleFile, output);
        const stripGlobals = label === 'realm property' ? ['structuredClone'] : [];
        check(`cycle/${ label }/${ host }/${ stage }`, await runInWorker(launcher, { stripGlobals }), expected(3) + JSON.stringify(calls));
      }
    }
  }

  // Inline type specifiers can leave a runtime dependency even when every binding disappears.
  for (const host of ['babel', 'unplugin']) {
    if (repeatsDefaultPass(host)) continue;
    for (const [head, eager] of [['import { type Marker }', true], ['export { type Marker }', true], ['import type { Marker }', false]]) {
      const source = `${ head } from './back.mjs'; export function read() { return Array.from; }`;
      const output = await transform(source, host, forced, path.join(DIR, 'input.mts'));
      check(`type-only dependency/${ host }/${ head }`, /function _load/.test(output), eager);
    }
    const source = `var _from = _loadFrom(); ${ dependency }
export function read() { return _loadFrom(); }
export const later = Array.from([2]);
function _loadFrom() { var value = require('@core-js/pure/actual/array/from'); _loadFrom = function () { return value; }; return value; }`;
    const output = await transform(source, host, forced, cycleFile);
    check(`cached loader reused at module scope/${ host }`, output.match(/\brequire\(/g)?.length, 1);
  }

  // A second pass must recognize both the hoisted loader and a local initialized by that loader.
  for (const [slot, read, expected] of [
    ['Object.values', 'const value = Object.values({ a: 17 })[0]; if (patch) globalThis.Object = []; return value;', [17, 'TypeError']],
    [
      'Promise.withResolvers',
      'const { withResolvers } = Promise; const value = withResolvers.call(Promise); '
        + 'if (patch) globalThis.Promise = { withResolvers() { return { resolve: "shim" }; } }; return typeof value.resolve;',
      ['function', 'string'],
    ],
  ]) {
    const source = `import 'node:path'; export const effects = [];
      export function read(patch) { try { ${ read } } catch (error) { return error.name; } }
      export const r = [read(true), read(false)];`;
    const options = { ...forced, targets: slot === 'Object.values' ? { ie: 11 } : { chrome: 100 } };
    const file = path.join(DIR, 'guarded-require.mjs');
    for (const host of ['babel', 'unplugin']) {
      if (repeatsDefaultPass(host)) continue;
      const first = await transform(source, host, options, file);
      const second = await transform(first, host, options, file);
      check(`guarded require/${ slot }/${ host }/stable output`, second, first);
      await fs.outputFile(file, `import { createRequire } from 'node:module'; globalThis.require = createRequire(import.meta.url);
        const savedObject = Object, savedPromise = Promise; delete Array.prototype.values;
        ${ second }
        globalThis.Object = savedObject; globalThis.Promise = savedPromise;`);
      check(`guarded require/${ slot }/${ host }`, await runInWorker(file, { stripGlobals: [], missing: [slot] }), `OK|${ JSON.stringify(expected) }|[]`);
    }
  }

  // Run the fixture inputs themselves on both sides of module initialization.
  await fs.outputFile(path.join(DIR, 'back.mjs'), `import { read } from './cycle.mjs';
export const early = globalThis.probe(read);`);
  const fromEntry = '@core-js/pure/actual/array/from';
  const storeTrace = ['set missing', 'get other', 'fallback call', 'set ready'];
  const fixtureCases = [
    {
      name: 'hoisted-function-require',
      setup: `globalThis.require = id => {
  effects.push(id);
  if (effects.length === 1) throw new RangeError();
  return false;
};
function observe(read) { const method = read(); return method === false ? false : typeof method; }`,
      native: { r: ['function', 'function'], effects: [] },
      pure: { r: ['RangeError', false], effects: [fromEntry, fromEntry] },
    },
    {
      name: 'stored-namespace-fallback',
      setup: `delete Map.groupBy;
const box = { set held(value) { effects.push(value === undefined ? 'set missing' : 'set ready'); } };
const fallback = {
  groupBy() { effects.push('fallback call'); return 99; },
  get other() { effects.push('get other'); return 7; },
};
function observe(read) {
  const [method, other] = read(box, fallback);
  let thrown;
  try { read({ set held(value) { throw new RangeError(); } }, fallback); }
  catch (error) { thrown = error.name; }
  return [method === fallback.groupBy ? method() : method?.([3], () => 1).get(1)[0], other, thrown];
}`,
      native: { r: [[99, 7, 'RangeError'], [undefined, undefined, 'RangeError']], effects: storeTrace },
      pure: { r: [[99, 7, 'RangeError'], [3, undefined, 'RangeError']], effects: storeTrace },
    },
    {
      name: 'guarded-realm-read',
      setup: `delete globalThis.self;
function observe(read) { return read(() => effects.push('mark')); }`,
      native: { r: ['TypeError', [undefined, 'undefined']], effects: ['mark', 'mark'] },
      pure: { r: ['TypeError', [undefined, 'object']], effects: ['mark', 'mark'] },
    },
  ];
  for (const { name, setup, native, pure } of fixtureCases) {
    const dir = path.join(import.meta.dirname, '../transpiler-fixtures/usage-pure/esm-cycle-imports', name);
    const source = await fs.readFile(path.join(dir, 'input.mjs'), 'utf8');
    const { plugins } = await fs.readJson(path.join(dir, 'options.json'));
    const [, options] = plugins.find(([plugin]) => plugin === '@core-js');
    await fs.outputFile(launcher, `export const effects = [];
${ setup }
globalThis.probe = read => { try { return observe(read); } catch (error) { return error.name; } };
const { read } = await import('./cycle.mjs');
const { early } = await import('./back.mjs');
export const r = [early, globalThis.probe(read)];`);
    await fs.outputFile(cycleFile, source);
    if (!repeatsDefaultPass('native')) check(`cycle fixture/${ name }/native`, await runInWorker(launcher, { strip: false }), runtimeKey({ ok: true, ...native }));
    for (const host of ['babel', 'unplugin']) {
      if (repeatsDefaultPass(host)) continue;
      for (const [stage, output] of await cycleStages(source, host, options, cycleFile)) {
        await fs.outputFile(cycleFile, output);
        check(`cycle fixture/${ name }/${ host }/${ stage }`, await runInWorker(launcher, { stripGlobals: [] }), runtimeKey({ ok: true, ...pure }));
      }
    }
  }

  // Lowering exposes a new static read through the namespace that pre loaded.
  await fs.outputFile(path.join(DIR, 'side.cjs'), '');
  const loweredFile = path.join(DIR, 'lowered.js');
  const pattern = 'const [{ [Symbol.iterator]: iterator, Array: { from }, ...rest }] = [globalThis]; return typeof from;';
  const moduleSource = `import './side.cjs';
export function early() { ${ pattern } }
export const later = () => { ${ pattern } };
function probe(run) { try { return typeof run(); } catch (error) { return error.name; } }
let w;
export const r = [early(), later(), probe(() => globalThis.window.window?.Array),
  probe(() => (w = globalThis.window.window?.Array)?.from([1])),
  probe(() => { const { setTimeout: timer } = globalThis.window; return timer; })];
export const effects = [];`;
  const pair = createUnplugin({ ...OPTIONS, ...forced });
  const beforeLowering = pair.transform(moduleSource, loweredFile, 'pre').code;
  const plugins = [requireBabel('@babel/plugin-transform-destructuring'), requireBabel('@babel/plugin-transform-modules-commonjs')];
  const lowered = (await transformAsync(beforeLowering, { configFile: false, babelrc: false, plugins })).code;
  const commonJSFile = path.join(DIR, 'result.cjs');
  for (const [host, output] of [
    ['pre+post', pair.transform(lowered, loweredFile, 'post')?.code ?? lowered],
    ['unplugin', await transform(lowered, 'unplugin', forced, commonJSFile)],
    ['babel', await transform(lowered, 'babel', forced, commonJSFile)],
  ]) {
    await fs.outputFile(commonJSFile, output);
    check(
      `lowered cycle source/${ host }`,
      await runInWorker(commonJSFile, { sourceType: 'script', stripGlobals: [] }),
      'OK|["function","function","function","TypeError","TypeError"]|[]',
    );
  }
  const replacedLoader = `function _loadRealm() {
  var value = require('@core-js/pure/actual/global-this');
  _loadRealm = function () { return value; };
  return value;
}
_loadRealm = () => ({ Array: { from: () => [97] } });
var held = _loadRealm();
module.exports = { r: held.Array.from([1])[0], effects: [] };`;
  for (const host of ['babel', 'unplugin']) {
    if (repeatsDefaultPass(host)) continue;
    await fs.outputFile(commonJSFile, await transform(replacedLoader, host, forced, commonJSFile));
    check(`reassigned loader/${ host }`, await runInWorker(commonJSFile, { sourceType: 'script', stripGlobals: [] }), 'OK|97|[]');
  }

  await fs.outputFile(path.join(DIR, 'features/array.mjs'), 'export default { from(value) { return ["foreign", value[0]]; } };');
  await fs.outputFile(path.join(DIR, 'features/list/get-list.mjs'), 'export default function getList() { return [3, 9]; }');
  await fs.outputFile(path.join(DIR, 'vendor/@core-js/pure/actual/map/constructor.js'), 'module.exports = [3, 9];');
  await fs.outputFile(path.join(DIR, 'consume.mjs'), 'export default function consume(value) { return value; }');
  for (const pkg of ['my-pure', '@vendor/pure']) {
    await fs.outputFile(
      path.join(DIR, `node_modules/${ pkg }/actual/iterator.js`),
      'function Iterator() {} Iterator.range = function (start, end) { return [this === Iterator, start, end]; }; module.exports = Iterator;',
    );
    await fs.outputFile(
      path.join(DIR, `node_modules/${ pkg }/actual/promise.js`),
      'module.exports = { resolve: function resolve(value) { return ["custom", value]; }, token: 17 };',
    );
    await fs.outputFile(path.join(DIR, `node_modules/${ pkg }/actual/reflect/apply.js`), 'module.exports = Reflect.apply;');
    await fs.outputFile(
      path.join(DIR, `node_modules/${ pkg }/actual/self.js`),
      'var events = []; module.exports = { events: events, get Promise() { events.push("Promise"); '
      + 'return { get any() { events.push("any"); return 7; }, prototype: { catch: 13 }, extra: 17 }; } };',
    );
    await fs.outputFile(path.join(DIR, `node_modules/${ pkg }/actual/set.js`), 'module.exports = {};');
    await fs.outputFile(
      path.join(DIR, `node_modules/${ pkg }/actual/map.js`),
      'function Map() {} Map.prototype.has = function () { return this.constructor === Map; }; module.exports = Map;',
    );
  }
  const absoluteCases = [
    ['absolute-write', 'globalThis.Array.from = () => \'patched\'; export const r = globalThis.Array.from([1]);', 'patched'],
    ['absolute-delete', 'delete globalThis.Array.from; export const r = typeof globalThis.Array.from;', 'undefined'],
    ['absolute-ctor', 'globalThis.Map = function Map() { this.value = 23; }; export const r = new globalThis.Map().value;', 23],
  ];
  const consumeURL = pathToFileURL(path.join(DIR, 'consume.mjs')).href;
  const cases = [
    ['same-name-prototype-key', `import Map from 'my-pure/actual/map.js'; const key = 'prototype';
export const r = [Map[key].has.call(new Map()), Map[key].has === new Map().has];`, [true, true], { package: 'my-pure' }],
    [
      'alias-prototype-key',
      `import C from '@vendor/pure/actual/map.js'; const Map = C; const key = 'prototype';
export const r = [Map[key].has.call(new C()), Map[key].has === C.prototype.has];`,
      [true, true],
      { additionalPackages: ['@vendor/pure'] },
    ],
    ['same-name-prototype', `import Map from 'my-pure/actual/map.js';
export const r = [Map.prototype.has.call(new Map()), Map.prototype.has === new Map().has];`, [true, true], { package: 'my-pure' }],
    [
      'alias-prototype',
      `import C from '@vendor/pure/actual/map.js'; const Map = C;
export const r = [Map.prototype.has.call(new C()), Map.prototype.has === C.prototype.has];`,
      [true, true],
      { additionalPackages: ['@vendor/pure'] },
    ],
    [
      'custom-static-fallback',
      'import I from \'my-pure/actual/iterator.js\'; export const r = I.range(3, 7);',
      [true, 3, 7],
      { package: 'my-pure' },
    ],
    [
      'additional-static-fallback',
      'import I from \'@vendor/pure/actual/iterator.js\'; const C = I; export const r = C.range(5, 9);',
      [true, 5, 9],
      { additionalPackages: ['@vendor/pure'] },
    ],
    [
      'owned-pattern-default',
      `import R from '@vendor/pure/actual/self.js'; import C from '@vendor/pure/actual/set.js';
const { Promise: { any: _unused2, prototype: { catch: rescue }, ...pooled } = C } = R;
export const r = [rescue, pooled.extra, R.events];`,
      [13, 17, ['Promise', 'any']],
      { additionalPackages: ['@vendor/pure'], exclude: ['es.promise.constructor'] },
    ],
    ['foreign-static', 'import array from "./features/array.mjs"; export const r = array.from([7]);', ['foreign', 7]],
    ['foreign-call', 'import getList from "./features/list/get-list.mjs"; export const r = getList().at(-1);', 9],
    ['foreign-package-segment', `import C from './vendor/@core-js/pure/actual/map/constructor.js';
const { at } = C; export const r = at.call(C, -1);`, 9],
    ...absoluteCases.map(row => [...row, { absoluteImports: true }]),
    ...absoluteCases.map(([name, source, expected]) => [
      `${ name }-require`,
      source,
      expected,
      { absoluteImports: true, importStyle: 'require' },
    ]),
    [
      'absolute-file-url',
      `import consume from ${ JSON.stringify(consumeURL) }; export const r = consume(Array.from([7]))[0];`,
      7,
      { absoluteImports: true },
    ],
    ['custom-index', `import P from 'my-pure/actual/promise.js'; const { resolve, ...rest } = P;
export const r = [resolve === P.resolve, resolve(8), rest.token];`, [true, ['custom', 8], 17], { package: 'my-pure' }],
    ['additional-index', `import P from '@vendor/pure/actual/promise.js'; const { resolve, ...rest } = P;
export const r = [resolve === P.resolve, resolve(8), rest.token];`, [true, ['custom', 8], 17], { additionalPackages: ['@vendor/pure'] }],
    ['additional-invoker', `import invoke from '@vendor/pure/actual/reflect/apply.js';
function receiver() { return Array; }
invoke(receiver, null, []).from = () => 17;
export const r = Array.from([1]);`, 17, { additionalPackages: ['@vendor/pure'] }],
    ['shadowed-hint', `import C from '@core-js/pure/actual/map/constructor';
export function read(C) { const target = C ?? ['fallback']; return target.at(-1); }
export const r = [read([7]), read('ab'), typeof C];`, [7, 'b', 'function']],
    ['local-hint', `import C from '@core-js/pure/actual/map/constructor';
function read() { const C = { prototype: [7] }; const { at } = C.prototype; return at.call([9], -1); }
export const r = [read(), typeof C];`, [9, 'function']],
    ['other-flavor', `import M from '@core-js/pure/stable/map/constructor'; const m = new M([[3, 7]]);
export const r = m.keys().next().value;`, 3],
    ['captured-index', `import consume from './consume.mjs'; consume(Promise);
const { Promise: Captured } = globalThis;
const { all } = Captured;
export const r = all === Captured.all;`, true, { mode: 'full' }],
    ['hoisted-symbol', `{ var { iterator: key } = Symbol; }
export const r = [7][key]().next().value;`, 7],
  ];
  for (const [name, source, expected, options] of cases) {
    const nativeFile = path.join(DIR, `native-${ count++ }.mjs`);
    const input = `${ source }\nexport const effects = [];`;
    let native = `OK|${ JSON.stringify(expected) }|[]`;
    if (!repeatsDefaultPass('native')) {
      await fs.outputFile(nativeFile, input);
      const actual = await runInWorker(nativeFile, { strip: false });
      check(`${ name }/native`, actual, native);
      native = actual;
    }
    for (const host of ['babel', 'unplugin']) {
      const first = await transform(input, host, options);
      const second = await transform(first, host, options);
      const stages = [['first', first], ['reparse', second]];
      if (name.startsWith('absolute-') && host === 'unplugin') {
        const plugin = createUnplugin({ ...OPTIONS, ...options });
        const filename = path.join(DIR, 'staged.mjs');
        const pre = plugin.transform(input, filename, 'pre')?.code ?? input;
        stages.push(['pre+post', plugin.transform(pre, filename, 'post')?.code ?? pre]);
      }
      for (const [phase, output] of stages) {
        // Lower the named exports only for the CommonJS cases. ESM imports can be file URLs.
        const script = options?.importStyle === 'require';
        if (!script && repeatsDefaultPass(host)) continue;
        const executable = script ? (await transformAsync(output, {
          configFile: false,
          babelrc: false,
          plugins: [requireBabel('@babel/plugin-transform-modules-commonjs')],
        })).code : output;
        const file = path.join(DIR, `${ count++ }.${ script ? 'cjs' : 'mjs' }`);
        await fs.outputFile(file, executable);
        const sourceType = script ? 'script' : 'module';
        check(`${ name }/${ host }/${ phase }/full`, await runInWorker(file, { strip: false, sourceType }), native);
        check(`${ name }/${ host }/${ phase }/stripped`, await runInWorker(file, { sourceType }), native);
      }
      switch (name) {
        case 'owned-pattern-default':
          check(`${ name }/${ host }/no second extraction`, /promise\/(?:any|constructor)/.test(first), false);

          break;
        case 'other-flavor':
          check(`${ name }/${ host }/no generic helper`, /\/instance\//.test(first), false);

          break;
        case 'custom-index':
        case 'additional-index':
          check(`${ name }/${ host }/no foreign static`, /promise\/resolve/.test(first), false);

          break;
        case 'captured-index':
          check(`${ name }/${ host }/full index owns its static`, /promise\/all/.test(first), false);

          break;
      // No default
      }
    }
  }

  // These existing snapshot deltas remove helpers for a proven constructor surface.
  // Check both the selected constructor and the live fallback/throw paths.
  const controls = [
    ['promise-alias', `const base = Promise; const P = base ?? AggregateError;
export const r = typeof P.withResolvers().resolve;`, 'function'],
    ['promise-chain-nullish', `const base = Promise; const Q = base ?? Iterator; const C = Q ?? AggregateError;
export const r = await C.try(() => 17);`, 17],
    ['promise-chain-truthy', `const base = Promise; const Q = base || Iterator; const C = Q || AggregateError;
export const r = await C.try(() => 19);`, 19],
    ['promise-chain-import', `import base from '@core-js/pure/actual/promise';
const Q = base ?? Iterator; const C = Q ?? AggregateError;
export const r = await C.try(() => 23);`, 23],
    ['promise-chain-effects', `const order = [];
const base = Promise; const Q = (order.push('base'), base) ?? Iterator; const C = Q ?? AggregateError;
export const r = [await C[(order.push('key'), 'try')]?.((order.push('arg'), () => 29)), order];`, [29, ['base', 'key', 'arg']]],
    ['promise-reassigned', `const base = Promise; let Q = base ?? Iterator;
Q = { try(fn) { return [this === Q, fn()]; } }; const C = Q ?? AggregateError;
export const r = C.try(() => 31);`, [true, 31]],
    ['promise-captured-before-init', `var C = Q ?? { try() { return 37; } }; var Q = Promise;
export const r = C.try(() => 0);`, 37],
    ['promise-patched', `const base = Promise; const Q = base ?? Iterator; const C = Q ?? AggregateError;
C.try = function (fn) { return [this === C, fn()]; };
export const r = C.try(() => 41);`, [true, 41]],
    ['promise-shadow', `const base = Promise; const Q = base ?? Iterator;
function read(Q) { const C = Q ?? AggregateError; return C.try(() => 43); }
export const r = read({ try(fn) { return fn(); } });`, 43],
    ['promise-narrow', `import base from '@core-js/pure/actual/promise/constructor';
const Q = base ?? Iterator; const C = Q ?? AggregateError;
export const r = await C.try(() => 47);`, 47],
    ['map-selected', `const M = Map ?? Object;
export const r = M.groupBy([1, 2], value => value % 2).get(0);`, [2]],
    ['iterator-selected', `const I = Iterator || Array;
export const r = I.from([53]).next().value;`, 53],
    ['reassigned-static-owner', `let Q = Iterator ?? Object; Q = Array;
const C = Q ?? AggregateError; export const r = C.from([59])[0];`, 59],
    ['conditional-container', `function read(on) {
  if (on) { var box = { I: Iterator }; }
  return () => box.I.concat;
}
let missing;
try { read(false)(); } catch (error) { missing = error.name; }
export const r = [typeof read(true)(), missing];`, ['function', 'TypeError']],
    ['conditional-write', `let held = Set;
function write(on) { if (on) { var box = { I: Iterator }; } held = box.I; }
const before = typeof held.concat;
let missing;
try { write(false); } catch (error) { missing = error.name; }
write(true);
export const r = [before, missing, typeof held.concat];`, ['undefined', 'TypeError', 'function']],
  ];
  for (const [name, source, expected] of controls) {
    for (const host of ['babel', 'unplugin']) {
      if (repeatsDefaultPass(host)) continue;
      const output = await transform(`${ source }\nexport const effects = [];`, host);
      if (name.startsWith('promise-chain-')) {
        check(`${ name }/${ host }/full index owns try`, /promise\/try/.test(output), false);
        check(`${ name }/${ host }/no identity guard`, /===/.test(output), false);
      }
      if (name === 'promise-narrow') check(`${ name }/${ host }/narrow index needs try`, /promise\/try/.test(output), true);
      const file = path.join(DIR, `${ count++ }.mjs`);
      await fs.outputFile(file, output);
      for (const strip of [false, true]) {
        check(`${ name }/${ host }/${ strip }`, await runInWorker(file, { strip }), `OK|${ JSON.stringify(expected) }|[]`);
      }
    }
  }

  for (const family of ['iterator', 'map']) {
    for (const body of [
      'const { map, forEach } = C.prototype; use(map, forEach);',
      'const { prototype: { map, forEach } } = C; use(map, forEach);',
      'const selected = flag ? C : { at: 8 }; use(selected.at);',
    ]) {
      for (const host of ['babel', 'unplugin']) {
        if (repeatsDefaultPass(host)) continue;
        const entry = `@core-js/pure/stable/${ family }/constructor`;
        const esm = await transform(`import C from '${ entry }'; ${ body }`, host);
        const cjs = await transform(`const C = require('${ entry }'); ${ body }`, host);
        check(`${ family }/${ host }/${ body }/ESM`, /\/instance\//.test(esm), false);
        check(`${ family }/${ host }/${ body }/CJS`, /\/instance\//.test(cjs), false);
      }
    }
  }

  for (const host of ['babel', 'unplugin']) {
    if (repeatsDefaultPass(host)) continue;
    const different = await transform('import M from \'@core-js/pure/stable/map/constructor\'; use(M, new Map());', host);
    check(`${ host }/dedup keeps flavor`, different.includes('actual/map/constructor'), true);
    const same = await transform('import M from \'@core-js/pure/actual/map/constructor\'; use(M, new Map());', host);
    check(`${ host }/same flavor dedup`, (same.match(/actual\/map\/constructor/g) ?? []).length, 1);
    for (const pkg of ['my-pure', '@vendor/pure']) {
      for (const method of ['usage-pure', 'usage-global', 'entry-global']) {
        const input = method === 'entry-global' ? 'import "core-js/actual";' : 'module.exports = Object.hasOwn;';
        const output = await transform(
          input,
          host,
          { method, package: 'my-pure', additionalPackages: ['@vendor/pure'] },
          path.join(DIR, `node_modules/${ pkg }/internals/check.js`),
        );
        check(`${ host }/${ method }/${ pkg }/self exclusion`, /(?:my-pure|@vendor\/pure|core-js)\/modules\//.test(output), false);
        check(`${ host }/${ method }/${ pkg }/no helper`, output.includes('object/has-own'), false);
        check(`${ host }/${ method }/${ pkg }/retains input read`, output.includes(method === 'entry-global' ? 'core-js/actual' : 'Object.hasOwn'), true);
      }
    }
  }
} finally {
  await fs.remove(DIR);
}

finish();
