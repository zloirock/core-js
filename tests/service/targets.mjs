import { deepStrictEqual, strictEqual, throws } from 'node:assert/strict';
import compatData from '@core-js/compat/data' with { type: 'json' };
import { RESOLVABLE_ENGINES } from '../../packages/core-js-service/internals/domain/resolver.js';
import { canonicalEngine } from '../../packages/core-js-service/internals/domain/target.js';
import collectTargets from '../../packages/core-js-service/internals/domain/targets.js';

const data = {
  'es.a': { chrome: '80', safari: '14.1', node: '16', cloudflare: '0', gas: '0' },
  'es.b': { chrome: '95', safari: '15.4' },
  'es.c': { chrome: '110' },
};

function collect(options) {
  const warned = [];
  const result = collectTargets({ data, warn: (condition, message) => warned.push([condition, message]), ...options });
  return { ...result, warned };
}

for (const versions of [['10', '10.0'], ['10.0', '10']]) {
  const thresholds = collect({ data: { 'es.a': { safari: versions[0] }, 'es.b': { safari: versions[1] } } });
  deepStrictEqual(thresholds.list.map(it => it.version), ['10.0'], 'targets-1: index equivalent Safari thresholds once in either order');
}

const all = collect({});

deepStrictEqual(all.list.map(it => `${ it.engine } ${ it.version }`), [
  'chrome 80',
  'chrome 95',
  'chrome 110',
  'safari 14.1',
  'safari 15.4',
], 'targets-1 #16');
strictEqual(all.range, null, 'targets-1 #17');

// Classify new compat engines before they can silently narrow the baseline.
const unrecognized = new Set(collect({ data: compatData }).list.map(it => it.engine)).difference(RESOLVABLE_ENGINES);
deepStrictEqual(unrecognized, new Set(['ladybird', 'yandex-android']), 'targets-1 #21');

const queryArray = collect({ declaredTargets: ['chrome 80'] });
deepStrictEqual(queryArray.range, { chrome: '80' }, 'targets-1: Browserslist query array');
deepStrictEqual(queryArray.warned, [], 'targets-1: query indices are not engine names');
deepStrictEqual(queryArray.list.map(it => it.version), ['80', '95', '110'], 'targets-1: the floor occurs once');

const thresholds = collect({
  declaredTargets: { safari: '26.2', android: '4.4.2' },
  data: {
    'es.a': { safari: '26.10', android: '4.4.3' },
    'es.b': { safari: '26.1', android: '4.4.1' },
  },
});
for (const [engine, expected] of [['safari', ['26.2', '26.10']], ['android', ['4.4.2', '4.4.3']]]) {
  const versions = thresholds.list.filter(it => it.engine === engine).map(it => it.version);
  deepStrictEqual(versions, expected, `targets-1: compare all ${ engine } version components`);
}

const declared = collect({ declaredTargets: { chrome: '90', wkwebview: '5', node: '20' } });

deepStrictEqual(declared.range, { chrome: '90' }, 'targets-1 #9');
deepStrictEqual(declared.list.map(it => `${ it.engine } ${ it.version }`), ['chrome 90', 'chrome 95', 'chrome 110'], 'targets-1 #1');
deepStrictEqual(declared.warned.map(([key]) => key).sort(), ['targets:server:node', 'targets:unknown:wkwebview'], 'targets-1 #2');
for (const engine of ['cloudflare', 'gas']) {
  const server = collect({ declaredTargets: { [engine]: 'latest' } });
  deepStrictEqual(server.range, {}, `targets-1 #18: ${ engine }`);
  deepStrictEqual(server.warned.map(([key]) => key).sort(), ['targets:empty', `targets:server:${ engine }`], `targets-1 #19: ${ engine }`);
  const mixed = collect({ declaredTargets: { [engine]: 'latest', chrome: '90' } });
  deepStrictEqual(mixed.range, { chrome: '90' }, `targets-1 #20: ${ engine }`);
}

const nested = collect({ declaredTargets: { browsers: { chrome: '90', wkwebview: '5', node: '20' } } });
deepStrictEqual(nested, declared, 'targets-1 #11');
deepStrictEqual(collect({ declaredTargets: { Browsers: { chrome: '90', wkwebview: '5', node: '20' } } }), nested, 'targets-1: mixed case Browsers');
deepStrictEqual(collect({ declaredTargets: { browsers: null, chrome: '90' } }), collect({ declaredTargets: { chrome: '90' } }), 'targets-1: null browsers');
const typo = collect({ declaredTargets: { esmodules: 'intersect', browsers: { chrome: '90', typo: '1' } } });
deepStrictEqual(typo.warned.map(([key]) => key), ['targets:unknown:typo'], 'targets-1: warn about unknown engines before intersection');
const modules = collect({ declaredTargets: { esmodules: true } });
deepStrictEqual(collect({ declaredTargets: { ESModules: true } }), modules, 'targets-1 #12');
deepStrictEqual(modules.warned, [], 'targets-1 #22: implicit server engines do not trigger warnings');
strictEqual(Object.hasOwn(modules.range, 'cloudflare'), false, 'targets-1 #23');
strictEqual(Object.hasOwn(modules.range, 'chrome'), true, 'targets-1 #24');
for (const declaredTargets of [
  { browsers: { typo: '1' }, esmodules: true },
  { browsers: { typo: '1' }, Browsers: { chrome: '100' } },
]) deepStrictEqual(collect({ declaredTargets }).warned, [], 'targets-1: ignore shadowed browser names');

const explicit = collect({ declaredTargets: { ESModules: true, Cloudflare: 'latest', node: '20' } });
deepStrictEqual(explicit.warned.map(([key]) => key).sort(), ['targets:server:cloudflare', 'targets:server:node'], 'targets-1 #25');
const intersect = collect({ declaredTargets: { esmodules: 'intersect', browsers: 'node 18, chrome 90' } });
deepStrictEqual(intersect.warned.map(([key]) => key), ['targets:server:node'], 'targets-1 #26');
const filtered = collect({ declaredTargets: { ESModules: 'intersect', browsers: { chrome: '90', gas: '0' } } });
deepStrictEqual(filtered.warned.map(([key]) => key), ['targets:server:gas'], 'targets-1: warn even when intersection drops the engine');
const repeated = collect({ declaredTargets: { esmodules: true, ESModules: 'intersect', browsers: { chrome: '90', gas: '0' } } });
deepStrictEqual(repeated, filtered, 'targets-1: the last spelling of esmodules governs both the plan and its warnings');

const variables = ['BROWSERSLIST', 'BROWSERSLIST_CONFIG', 'BROWSERSLIST_ROOT_PATH'];
const environment = variables.map(key => [key, process.env[key]]);
try {
  for (const key of variables) delete process.env[key];
  process.env.BROWSERSLIST_ROOT_PATH = import.meta.dirname;
  deepStrictEqual(collect({ declaredTargets: {} }).warned.map(([condition]) => condition), ['targets:empty'], 'targets-1 #6');
  process.env.BROWSERSLIST = 'chrome 90';
  for (const key of ['configPath', 'browserslistEnv', 'ignoreBrowserslistConfig']) {
    strictEqual(canonicalEngine(key), null, `target-1: ${ key } cannot inherit the project browser`);
  }
  deepStrictEqual(collect({ declaredTargets: {} }).range, { chrome: '90' }, 'targets-1: an empty object uses project targets');

  for (const declaredTargets of [{ esmodules: 'intersect' }, { ESModules: 'intersect', browsers: '' }]) {
    process.env.BROWSERSLIST = 'node 18, chrome 90';
    const project = collect({ declaredTargets });
    deepStrictEqual(project.range, { chrome: '90' }, 'targets-1: intersect the project targets with module support');
    deepStrictEqual(project.warned, [], 'targets-1: ignore undeclared servers in project targets');

    process.env.BROWSERSLIST = 'invalid browser query';
    throws(() => collect({ declaredTargets }), { name: 'BrowserslistError' }, 'targets-1: reject an invalid project query');
    const empty = collect({ declaredTargets: { ...declaredTargets, ignoreBrowserslistConfig: true } });
    deepStrictEqual(empty.range, {}, 'targets-1: respect the opt-out for an empty intersection');
    deepStrictEqual(empty.warned.map(([key]) => key), ['targets:empty'], 'targets-1: warn about the empty range');
  }
} finally {
  for (const [key, value] of environment) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

deepStrictEqual(collect({ declaredTargets: { chrome: '90', ConfigPath: '.' } }).warned.map(([condition]) => condition), ['targets:unknown:ConfigPath'], 'targets-1 #13');

// An explicit empty range must stay distinct from an omitted declaration.
const nothing = collect({ declaredTargets: { wkwebview: '5' } });

deepStrictEqual(nothing.range, {}, 'targets-1 #10');
deepStrictEqual(nothing.list, [], 'targets-1 #4');
deepStrictEqual(nothing.warned.map(([key]) => key).sort(), ['targets:empty', 'targets:unknown:wkwebview'], 'targets-1 #5');
deepStrictEqual(all.warned, [], 'targets-1 #7');

// Traffic between thresholds contributes to the bundle those visitors receive.
const shares = collect({
  shares: engine => engine === 'chrome' ? [['80', 1], ['94', 2], ['95', 4], ['120', 8], ['79', 16]] : [],
});

deepStrictEqual(shares.list.filter(it => it.engine === 'chrome').map(it => [it.version, it.share]), [['80', 3], ['95', 4], ['110', 8]], 'target-3 #9');
