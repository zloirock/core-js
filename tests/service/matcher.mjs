import { deepStrictEqual, ok, strictEqual } from 'node:assert/strict';
import compat from '@core-js/compat/compat';
import data from '@core-js/compat/data' with { type: 'json' };
import external from '@core-js/compat/external' with { type: 'json' };
import { RESOLVABLE_ENGINES } from '../../packages/core-js-service/internals/domain/resolver.js';
import collectTargets from '../../packages/core-js-service/internals/domain/targets.js';
import buildBuckets from '../../packages/core-js-service/internals/domain/buckets.js';
import createMatcher from '../../packages/core-js-service/internals/domain/matcher.js';

const plan = {
  baseline: { bundleId: 'baseline', modules: ['a', 'b', 'c', 'd'] },
  byEngine: new Map([
    [
      'chrome',
      [
        { version: '80', bundleId: 'chrome-80' },
        { version: '110', bundleId: 'chrome-110' },
        { version: '120', bundleId: 'empty' },
      ],
    ],
    ['chrome-android', [{ version: '80', bundleId: 'chrome-80' }]],
    ['safari', [{ version: '14.1', bundleId: 'safari-14.1' }]],
    [
      'opera',
      [
        { version: '50', bundleId: 'opera-50' },
        { version: '60', bundleId: 'opera-60' },
        { version: '70', bundleId: 'opera-70' },
        { version: '90', bundleId: 'empty' },
      ],
    ],
  ]),
  buckets: [
    { bundleId: 'chrome-80', modules: ['a', 'b', 'c'] },
    { bundleId: 'chrome-110', modules: ['a'] },
    { bundleId: 'safari-14.1', modules: ['a', 'b'] },
    { bundleId: 'opera-50', modules: ['c', 'd'] },
    { bundleId: 'opera-60', modules: ['a', 'b'] },
    { bundleId: 'opera-70', modules: ['c'] },
    { bundleId: 'empty', modules: [] },
  ],
};

const matcher = createMatcher(plan);
function match(engine, version) {
  return matcher({ engine, version });
}

strictEqual(match('chrome', '110'), 'chrome-110', 'matcher-1 #5');
strictEqual(match('chrome', '100'), 'chrome-80', 'matcher-1 #6');
strictEqual(match('chrome', '70'), 'baseline', 'matcher-1 #7');
strictEqual(match('firefox', '100'), 'baseline', 'matcher-1 #8');
strictEqual(matcher(null), 'baseline', 'resolver-1 #12');
strictEqual(match('safari', '14.1.2'), 'safari-14.1', 'matcher-1 #9');
strictEqual(match('safari', '15'), 'safari-14.1', 'matcher-1 #10');

// Indexing must preserve the original version strings in the plan.
deepStrictEqual(plan.byEngine.get('chrome').map(it => it.version), ['80', '110', '120'], 'target-2 #4');

function checkVersionParsing() {
  const reads = {};
  function version(value) {
    return {
      toString() {
        reads[value] = (reads[value] ?? 0) + 1;
        return value;
      },
    };
  }

  const lookup = createMatcher({
    ...plan,
    byEngine: new Map([['chrome', [{ version: version('130'), bundleId: 'empty' }]]]),
  }, {
    listModules: () => ['a', 'b'],
    data: { a: { chrome: version('100'), opera: '80' }, b: { chrome: version('95'), opera: '70' } },
    external: { first: { chrome: version('60'), opera: '50' }, second: { chrome: version('61'), opera: '51' } },
  });
  const visitor = { engine: 'chrome', version: version('120'), alternate: { engine: 'opera', version: version('90') } };
  strictEqual(lookup(visitor), 'empty', 'target-2: both engines qualify through fallback');
  strictEqual(lookup(visitor), 'empty', 'target-2: repeat a lookup with prepared thresholds');
  deepStrictEqual(reads, { 60: 1, 61: 1, 90: 2, 95: 1, 100: 1, 120: 2, 130: 1 }, 'target-2: parse thresholds once across requests');

  strictEqual(match('android', version('151.0.7922.199')), 'chrome-80', 'matcher-1: WebView uses the Chrome Android row');
  strictEqual(reads['151.0.7922.199'], 1, 'target-2: parse the WebView version once');
}

checkVersionParsing();

// A Chromium derivative needs a bundle covering both reported engines.
strictEqual(matcher({ engine: 'opera', version: '60', alternate: { engine: 'chrome', version: '110' } }), 'opera-60', 'matcher-2 #1');
strictEqual(matcher({ engine: 'opera', version: '70', alternate: { engine: 'chrome', version: '80' } }), 'chrome-80', 'matcher-2 #2');
const opera = { engine: 'opera', version: '50' };
const chrome = { engine: 'chrome', version: '110' };
strictEqual(matcher({ ...opera, alternate: chrome }), 'baseline', 'matcher-2: the larger primary set lacks a');
strictEqual(matcher({ ...chrome, alternate: opera }), 'baseline', 'matcher-2: the larger alternate set lacks a');
const joint = createMatcher(plan, {
  listModules: () => plan.baseline.modules,
  data: { a: { opera: '50' }, b: { opera: '50', chrome: '110' }, c: { chrome: '110' }, d: { opera: '50', chrome: '110' } },
  external: { syntax: { chrome: '60', opera: '50' } },
});
const opera70 = { engine: 'opera', version: '70' };
strictEqual(joint({ ...opera70, alternate: chrome }), 'chrome-80', 'matcher-2: a third bucket covers both mandatory modules');
strictEqual(joint({ ...chrome, alternate: opera70 }), 'chrome-80', 'matcher-2: cover the same pair in either order');
// Opera 70 needs c and Chrome 110 needs a. Neither candidate covers both.
strictEqual(matcher({ engine: 'opera', version: '70', alternate: { engine: 'chrome', version: '110' } }), 'baseline', 'matcher-2 #3');
strictEqual(matcher({ engine: 'opera', version: '70' }), 'opera-70', 'matcher-2 #4');
strictEqual(matcher({ engine: 'opera', version: '90', alternate: { engine: 'chrome', version: '110' } }), 'chrome-110', 'matcher-2 #5');
strictEqual(matcher({ engine: 'opera', version: '70', alternate: { engine: 'chrome', version: '120' } }), 'opera-70', 'matcher-2 #6');
strictEqual(matcher({ engine: 'opera', version: '90', alternate: { engine: 'chrome', version: '120' } }), 'empty', 'matcher-2 #7');
strictEqual(matcher({ engine: 'opera', version: '70', alternate: { engine: 'chrome', version: '70' } }), 'baseline', 'matcher-2 #8');
// Repeat the pair after other lookups to exercise the cached result.
strictEqual(matcher({ engine: 'opera', version: '70', alternate: { engine: 'chrome', version: '80' } }), 'chrome-80', 'matcher-2 #9');

// Choosing the lower threshold is safe only if it covers every module needed at the next one.
const targets = collectTargets({ data, warn: () => true });
const byEngine = new Map();

for (const { engine, version } of targets.list) {
  let versions = byEngine.get(engine);
  if (!versions) byEngine.set(engine, versions = []);
  versions.push(version);
}

let hasAdjacentThresholds = false;

for (const [engine, versions] of byEngine) {
  let lower = null;

  for (const version of versions) {
    const modules = new Set(compat({ modules: 'full', targets: { [engine]: version } }).list);
    if (lower !== null) {
      hasAdjacentThresholds = true;
      const gained = [...modules].filter(name => !lower.has(name));
      ok(!gained.length, `matcher-1 #1: ${ engine } ${ version } needs ${ gained.join(', ') }, `
        + 'which the threshold below it does not');
    }
    lower = modules;
  }
}

ok(hasAdjacentThresholds, 'matcher-1 #2: no adjacent thresholds');

// WebView and Chrome Android share Chromium version numbers from 37.
for (const version of new Set(['37', ...byEngine.get('android'), ...byEngine.get('chrome-android')])) {
  if (Number.parseInt(version, 10) < 37) continue;
  deepStrictEqual(compat({ modules: 'full', targets: { android: version } }).list, compat({ modules: 'full', targets: { 'chrome-android': version } }).list, `matcher-1 #12: Android WebView and Chrome Android ${ version }`);
}

// Check the selected bundle against compat at thresholds and in the gaps between them.
const scope = compat({ modules: [/^es\./], targets: { ignoreBrowserslistConfig: true } }).list.slice(0, 120);
const wholeData = buildBuckets({
  targets,
  listModules: declared => compat({ modules: scope, targets: declared ?? { ignoreBrowserslistConfig: true } }).list,
  versions: { coreJS: '4.0', compat: '4.0', builder: '4.0' },
  minify: true,
  scope,
});
const served = createMatcher(wholeData);
const carried = new Map(wholeData.buckets.map(bucket => [bucket.bundleId, new Set(bucket.modules)]));

carried.set(wholeData.baseline.bundleId, new Set(wholeData.baseline.modules));

const asked = new Map();

for (const row of Object.values(data)) {
  for (const [engine, version] of Object.entries(row)) {
    if (!wholeData.byEngine.has(engine) || typeof version != 'string') continue;
    if (!asked.has(engine)) asked.set(engine, new Set());
    const [major, minor = '0'] = version.split('.', 2);
    asked.get(engine).add(version).add(`${ major }.${ Number(minor) + 1 }`).add(`${ Number(major) + 1 }.0`);
  }
}

ok(scope.length, 'matcher-1 #4: no modules to check');
ok(asked.size, 'matcher-1 #4: no visitors to check');

for (const [engine, versions] of asked) {
  for (const version of versions) {
    const bundle = carried.get(served({ engine, version }));
    const short = compat({ modules: scope, targets: { [engine]: version } }).list.filter(module => !bundle.has(module));

    ok(!short.length, `matcher-1 #3: ${ engine } ${ version } is served a bundle without ${ short.slice(0, 3).join(', ') }`);
  }
}

// Only a modern engine with known syntax support can use a bucket built for another engine.
const fallbackPlan = {
  baseline: { bundleId: 'full', modules: ['es.array.at', 'es.object.assign'] },
  buckets: [{ bundleId: 'partial', modules: ['es.array.at'] }],
  byEngine: new Map(),
};
const inputs = { data, external, listModules: () => fallbackPlan.baseline.modules };
const select = createMatcher(fallbackPlan, inputs);
const modern = { engine: 'chrome', version: '120' };
const tied = [
  { bundleId: 'z', modules: ['es.array.at'] },
  { bundleId: 'a', modules: ['es.object.assign'] },
];
for (const buckets of [tied, tied.toReversed()]) {
  const chooseTied = createMatcher({ ...fallbackPlan, buckets }, inputs);
  strictEqual(chooseTied(modern), 'a', 'matcher-1: break ties by bundle ID regardless of plan order');
}
for (const engine of RESOLVABLE_ENGINES) {
  strictEqual(select({ engine, version: '150' }), engine === 'ie' ? 'full' : 'partial', `matcher-1: syntax data for ${ engine }`);
}
for (const older of [{ engine: 'safari', version: '9.1' }, { engine: 'chrome', version: '60' }]) {
  strictEqual(select(older), 'full', 'matcher-1: unsupported syntax');
  strictEqual(select({ ...modern, alternate: older }), 'full', 'matcher-2: the second target must support the emitted syntax');
}
strictEqual(createMatcher(fallbackPlan, { ...inputs, external: {} })(modern), 'full', 'matcher-1: missing syntax data');
strictEqual(createMatcher(fallbackPlan, { ...inputs, data: {} })(modern), 'full', 'matcher-1: no support data for an omitted module');
strictEqual(select({ ...modern, alternate: { engine: 'unknown', version: '150' } }), 'full', 'matcher-2: missing alternate syntax');
const required = createMatcher(fallbackPlan, { ...inputs, data: { 'es.object.assign': data['es.object.assign'] } });
strictEqual(required(modern), 'partial', 'matcher-1: use a candidate containing the mandatory module');
