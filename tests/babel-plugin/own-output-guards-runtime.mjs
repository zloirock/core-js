// Reparsed guards preserve native reads, iterator order and dead-value import liveness.
import { createTestDirectory } from '../transpiler-differential/temporary-directory.mjs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import babelPlugin from '../../packages/core-js-babel-plugin/index.js';
import createUnplugin from '../../packages/core-js-unplugin/internals/plugin.js';
import { transformPrePost } from '../unplugin/phase-imports.mjs';
import { runInWorker } from '../transpiler-differential/realm-runner.mjs';
import { createChecker, repeatsDefaultPass, scenarioSource } from '../polyfill-provider/harness.mjs';

const requireBabel = process.env.BABEL_REQUIRE_FROM
  ? createRequire(pathToFileURL(`${ path.resolve(process.env.BABEL_REQUIRE_FROM) }/`).href)
  : createRequire(import.meta.url);
const { transformAsync } = requireBabel('@babel/core');
const { check, finish } = createChecker('own-output-guards-runtime');
const OPTIONS = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
const config = { configFile: false, babelrc: false, filename: 'input.mjs', plugins: [[babelPlugin, OPTIONS]] };
const parameterSources = `function read(Array, C = Array) { return C.from([1]); }
  function group(g) { return g?.Map.groupBy([1], String); }
  read({ from(xs) { return xs; } }); group(globalThis);`;
const shadowedErrors = `const events = [];
  function read(C = Error) {
    const Error = 1;
    const RangeError = 1;
    return C[(events.push(Error), 'isError')]?.(0).toString();
  }
  read(); read(RangeError);`;
for (const [host, transform] of [
  ['babel', async source => (await transformAsync(source, config)).code],
  ['unplugin', source => createUnplugin(OPTIONS).transform(source, 'input.mjs')?.code ?? source],
]) {
  const guards = await transform(shadowedErrors);
  check(`shadowed errors/${ host }/one comparison per constructor`, guards.match(/===/gu)?.length, 2);
  check(`shadowed errors/${ host }/second pass`, await transform(guards), guards);
  const call = await transform(shadowedErrors.replace('?.(0).toString()', '(0)'));
  check(`shadowed errors/${ host }/ordinary call keeps method imports`, /\/actual\/range-error["']/u.test(call), false);
  check(`shadowed errors/${ host }/ordinary call second pass`, await transform(call), call);
  const direct = await transform(parameterSources);
  check(`known realm/${ host }/direct static call`, /_Map(?:\.groupBy|\$groupBy)\(/u.test(direct), true);
  const nullable = await transform(`${ parameterSources } group(null);`);
  check(`earlier parameter/${ host }/no global Array.from`, nullable.includes('/actual/array/from'), false);
  check(`nullable realm/${ host }/no unused Map imports`, /\/actual\/map["'/]/u.test(nullable), false);
}
const cases = [
  [
    'shadowed constructor comparator',
    `export const effects = [];
    function read(C = Array) {
      const Array = 1;
      return C[(effects.push(Array), 'from')]?.([8])[0];
    }
    export const r = [read(), read({ from() { return [this.n]; }, n: 29 })];`,
    [8, 29],
    [1, 1],
    false,
    false,
  ],
  [
    'user constructor comparator',
    `export const effects = [];
    const other = { Array: { from: () => [29] } };
    function read(C = Array) { return C === other.Array ? 23 : C.from([8])[0]; }
    export const r = [read(), read(other.Array)];`,
    [8, 23],
    [],
    false,
    false,
  ],
  ['guarded native receiver', `const { Map: { customY: r } } = (globalThis.window?.self);
    globalThis.Map = function PatchedMap() {}; export { r }; export const effects = [];`, 'native'],
  ['nested selection', `const { Array: { of } } = globalThis.setTimeout ? globalThis.window : globalThis.window;
    export const r = of(7)[0]; export const effects = [];`, 7],
  ['sequence prefix', 'const w = globalThis.window; export const r = (w.globalThis, 1); export const effects = [];', 1],
  ['sealed prefix', `export const effects = []; const prefix = () => effects.push('prefix');
    export const r = typeof ((prefix(), globalThis.window)?.Array).from;`, 'function', ['prefix']],
  ['discarded read', 'const w = globalThis.window; w.self; export const r = 1; export const effects = [];', 1, [], true],
  ['void read', 'const w = globalThis.window; void w.self; export const r = 1; export const effects = [];', 1, [], true],
  ['void sequence', 'const w = globalThis.window; void (0, w.self); export const r = 1; export const effects = [];', 1, [], true],
  ['discarded sequence', 'const w = globalThis.window; (0, w.self); export const r = 1; export const effects = [];', 1, [], true],
  ['consumed read', 'const w = globalThis.window; export const r = (0, w.self) === w; export const effects = [];', true],
  ['discarded backed run', 'const w = globalThis.window; w.self.self; export const r = 1; export const effects = [];', 1],
  ['discarded static', 'const w = globalThis.window; w.Map.groupBy; export const r = 1; export const effects = [];', 1],
  ['iterator method', `const { [Symbol.iterator]: { name, bind } } = globalThis;
    export const r = [name, typeof bind]; export const effects = [];`, ['realmIter', 'function'], [], false, false],
  ['mapped iterator', `export const effects = []; const row = [[], 0];
    Object.defineProperty(row, 1, { get() { effects.push(typeof method); return 9; } });
    const { w: [{ at: method }, tail] } = { w: row };
    export const r = [method.call([3, 7], -1), tail];`, [7, 9], ['function'], false, false],
  ['guarded native payload', `import root from '@core-js/pure/actual/global-this';
    const { at } = (null == root.window ? void 0 : root).items;
    export const r = at.call(root.items, -1); export const effects = [];`, 7],
];
const directory = await createTestDirectory('own-guards-');
let serial = 0;
try {
  for (const [name, source, value, effects = [], discarded = false, windowSensitive = true] of cases) {
    scenarioSource(source);
    const outputs = [['native', source]];
    for (const host of ['babel', 'unplugin']) {
      async function transform(code) {
        return host === 'babel' ? (await transformAsync(code, config)).code
          : createUnplugin(OPTIONS).transform(code, 'input.mjs')?.code ?? code;
      }
      const first = await transform(source);
      const second = await transform(first);
      const third = await transform(second);
      check(`${ name }/${ host }/second pass`, second, first);
      check(`${ name }/${ host }/third pass`, third, second);
      if (discarded) check(`${ name }/${ host }/no dead self import`, /["']@core-js\/pure\/actual\/self["']/u.test(first), false);
      if (name === 'consumed read') check(`${ name }/${ host }/keeps self import`, first.includes('/actual/self'), true);
      outputs.push([`${ host }/first`, first], [`${ host }/second`, second]);
      if (host === 'unplugin') {
        const post = transformPrePost(createUnplugin(OPTIONS), source, 'input.mjs')?.code ?? source;
        check(`${ name }/pre+post`, post, first);
        outputs.push(['pre+post', post]);
      }
      const lowered = (await transformAsync(second, {
        configFile: false,
        babelrc: false,
        plugins: [
          requireBabel.resolve('@babel/plugin-transform-object-rest-spread'),
          requireBabel.resolve('@babel/plugin-transform-destructuring'),
          requireBabel.resolve('@babel/plugin-transform-optional-chaining'),
        ],
      })).code;
      outputs.push([`${ host }/lowered`, lowered]);
    }
    for (const [host, output] of outputs) {
      if (!host.endsWith('/lowered') && repeatsDefaultPass(host)) continue;
      const file = path.join(directory, `source-${ serial++ }.mjs`);
      await fs.writeFile(file, output);
      for (const present of windowSensitive ? [false, true] : [true]) {
        const wrapper = path.join(directory, `wrapper-${ serial++ }.mjs`);
        await fs.writeFile(wrapper, `import realm from '@core-js/pure/actual/global-this';
          realm.window = ${ present ? 'realm' : 'undefined' }; realm.self = realm;
          realm.items = [3, 7]; realm.Map.customY = 'native';
          realm[Symbol.iterator] = function realmIter() {};
          ${ host !== 'native' && name === 'discarded backed run' ? 'delete realm.self;' : '' }
          const mod = await import(${ JSON.stringify(pathToFileURL(file).href) });
          export const r = mod.r; export const effects = mod.effects;`);
        for (const strip of host === 'native' ? [false] : [false, true]) {
          const expected = present ? `OK|${ JSON.stringify(value) }|${ JSON.stringify(effects) }` : 'ERR|TypeError';
          check(`${ name }/${ host }/window ${ present }/strip ${ strip }`, await runInWorker(wrapper, { strip }), expected);
        }
      }
    }
  }
} finally {
  await fs.remove(directory);
}
finish();
