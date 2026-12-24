import { deepStrictEqual, notStrictEqual, ok, rejects, strictEqual } from 'node:assert/strict';
import createService from '@core-js/service';
import createRuntime from '../../packages/core-js-service/service.js';
import createBuildPlan from '@core-js/service/container/build-plan';
import buildPlan from '../../packages/core-js-service/internals/application/build-plan.js';
import createMatcher from '../../packages/core-js-service/internals/domain/matcher.js';
import createResolver from '../../packages/core-js-service/internals/domain/resolver.js';
import parseUserAgent from '../../packages/core-js-service/internals/infrastructure/ua-bowser.js';
import { generationFolder, generationName, setState, times } from './cache-fixtures.mjs';
import createBundles from '../../packages/core-js-service/internals/infrastructure/bundles.js';
import { CHROME, IE } from './user-agent-fixtures.mjs';
import corpus from './user-agents.json' with { type: 'json' };

const { mkdtemp, readdir, rm } = fs.promises;
const { join } = path;
const { tmpdir } = os;

const data = {
  'es.a': { chrome: '80', safari: '15.4', ladybird: '2026.47.7' },
  'es.b': { chrome: '95' },
};

const versions = { coreJS: '4.0.0', compat: '4.0.0' };

function noop() { /* the warnings of a well-formed configuration are not what this suite is about */ }

function plan(targets) {
  return buildPlan({ targets, versions, minify: true, scope: [] }, {
    data,
    trafficShares: () => [],
    listModules: spec => spec === null ? ['es.a', 'es.b'] : [`for ${ JSON.stringify(spec) }`],
    warn: () => true,
  });
}

// the declaration reaches the thresholds: an engine outside it has no entries at all, and its
// visitors fall through to the baseline
const declared = plan({ chrome: '90' });

deepStrictEqual(declared.byEngine.keys().toArray(), ['chrome'], 'build-plan-1 #5');
deepStrictEqual(declared.byEngine.get('chrome').map(it => it.version), ['90', '95'], 'build-plan-1 #6');
deepStrictEqual(plan(null).byEngine.keys().toArray(), ['chrome', 'safari'], 'build-plan-1 #7');

// the baseline comes from the range as a whole, never from one of the thresholds
deepStrictEqual(plan(null).baseline.modules, ['es.a', 'es.b'], 'build-plan-1 #8');

// An explicit floor still constrains the baseline when no request can select that engine.
const mixed = plan({ chrome: '90', ladybird: '2026.47.7' });
deepStrictEqual(mixed.baseline.targets, { chrome: '90', ladybird: '2026.47.7' }, 'build-plan-1 #14');
deepStrictEqual(mixed.byEngine, declared.byEngine, 'build-plan-1 #15');
deepStrictEqual(mixed.buckets, declared.buckets, 'build-plan-1 #16');
deepStrictEqual(plan({ ladybird: '2026.47.7' }).buckets, [], 'build-plan-1 #17');

const legacy = createService({ scope: ['es.array.at'], targets: { ie: '11' } });
const modern = createService({ scope: ['es.array.at'], targets: { chrome: '80' } });
const currentChrome = createService({ scope: ['es.array.at'], targets: { chrome: '140' } });
deepStrictEqual(createBuildPlan({ ...currentChrome.config, targets: { ie: '11' } }, noop), legacy.plan, 'build-plan-1 #1');
deepStrictEqual(legacy.plan.baseline.modules, modern.plan.baseline.modules, 'buckets-3 #6');
notStrictEqual(legacy.plan.baseline.bundleId, modern.plan.baseline.bundleId, 'buckets-3 #7');
notStrictEqual(legacy.plan.byEngine.get('ie')[0].bundleId, modern.plan.byEngine.get('chrome')[0].bundleId, 'buckets-3 #8');

// The baseline stays available while the first caller's hook holds the warm-up.
const gate = Promise.withResolvers();
const entered = Promise.withResolvers();
let hasSecondHookRun = false;
const started = modern.start({
  beforeBuckets() {
    entered.resolve();
    return gate.promise;
  },
});
await Promise.race([entered.promise, started.warmed]);
const repeated = modern.start({ beforeBuckets() { hasSecondHookRun = true; } });
strictEqual(repeated, started, 'warm-1 #5');
strictEqual(await Promise.race([started.ready, Promise.resolve('pending')]), true, 'warm-1 #6');
const hookError = new Error('fixture hook failed');
gate.reject(hookError);
await rejects(started.warmed, error => error === hookError, 'warm-1 #7');
strictEqual(hasSecondHookRun, false, 'warm-1 #8');

// Also pin the identity of a non-baseline bucket. Changing its compilation floor
// can leave its selected modules unchanged.
function chromeBucket(floor) {
  const options = { scope: ['es.array.at', 'es.object.group-by'], targets: { chrome: floor, ie: '11' } };
  const { plan: browserPlan } = createService(options);
  const [{ bundleId }] = browserPlan.byEngine.get('chrome');
  return browserPlan.buckets.find(bucket => bucket.bundleId === bundleId);
}
const chrome100 = chromeBucket('100');
const chrome110 = chromeBucket('110');
deepStrictEqual(chrome100.modules, chrome110.modules, 'buckets-3 #9');
notStrictEqual(chrome100.bundleId, chrome110.bundleId, 'buckets-3 #10');

const serverOnly = createService({ scope: ['es.array.at'], targets: { node: '22' }, warn: noop });
deepStrictEqual(serverOnly.plan.baseline.modules, ['es.array.at'], 'targets-1 #9');
deepStrictEqual(plan({ node: '22', chrome: '90' }).baseline.targets, { chrome: '90' }, 'targets-1 #10');

// Check the full browser range without warming its bundles.
const scope = ['es.array.at', 'es.object.group-by'];
const service = createService({ scope, ignoreBrowserslistConfig: true, warn: noop });

const engines = new Set(corpus.map(row => row.engine).filter(Boolean));
deepStrictEqual(new Set(service.plan.byEngine.keys()), engines, 'build-plan-1 #18');
ok(service.plan.buckets.length > 1, 'the full browser range needs distinct bundles');
ok(service.plan.buckets.some(bucket => bucket.share > 0), 'warm-1 #19: the plan carries traffic shares');
const narrowed = createService({ scope, targets: { ie: '11' }, exclude: ['es.array.at'], minify: false });
deepStrictEqual(narrowed.plan.baseline.modules, ['es.object.group-by'], '`exclude` removes modules from the bundles');
strictEqual(narrowed.config.minify, false, '`minify: false` is not lost');
const baselineModules = new Set(service.plan.baseline.modules);
for (const { bundleId, modules } of service.plan.buckets) {
  for (const name of modules) ok(baselineModules.has(name), `the baseline must include ${ name } from bucket ${ bundleId }`);
}

// what the matcher can name, the warm-up will have built. two passes over the data could drift,
// and a name the warm-up never heard of means a build on the request path
const built = new Set([service.plan.baseline.bundleId, ...service.plan.buckets.map(it => it.bundleId)]);

for (const [engine, entries] of service.plan.byEngine) {
  for (const entry of entries) ok(built.has(entry.bundleId), `build-plan-1 #9: ${ engine } ${ entry.version }`);
}

// the whole chain a request goes through, over the real plan: headers to a name that exists
const match = createMatcher(service.plan);
const resolve = createResolver({ parseUserAgent });

ok(built.has(match(resolve({ 'user-agent': CHROME }))), 'build-plan-1 #10');

// who the service takes the visitor for is public, and it is the same answer the bundle choice is
// made on: a page that shows one and is served by the other would be a lie with no way to notice
deepStrictEqual(service.identify({ 'user-agent': CHROME }), { engine: 'chrome', version: '143.0.0.0' }, 'identify returns the desktop Chrome engine and version');
strictEqual(service.identify({ 'user-agent': 'x' }), null, 'resolver-1 #9');
strictEqual(match(service.identify({ 'user-agent': CHROME })), service.chooseBundle({ 'user-agent': CHROME }), 'build-plan-1 #11');
strictEqual(service.chooseBundle({ 'user-agent': 'x' }), service.plan.baseline.bundleId, 'resolver-1 #10');

const mixedCaseHeaders = Object.freeze({ host: 'example.org', 'UsEr-AgEnT': CHROME });
const chromeBundle = match(resolve({ 'user-agent': CHROME }));
deepStrictEqual(service.identify(mixedCaseHeaders), { engine: 'chrome', version: '143.0.0.0' }, 'serve-2 #1');
strictEqual(service.chooseBundle(mixedCaseHeaders), chromeBundle, 'serve-2 #2');
strictEqual(service.srcFor(mixedCaseHeaders), service.urlOf(chromeBundle), 'serve-2 #3');
ok(built.has(match(resolve({ 'user-agent': IE }))), 'build-plan-1 #12');
// the two ends of the floor do not share a bundle: a current Chrome needs less than IE 11
ok(match(resolve({ 'user-agent': CHROME })) !== match(resolve({ 'user-agent': IE })), 'Chrome and IE select different bundles');
// an unrecognized visitor gets the baseline, which is what the project would have shipped anyway
strictEqual(match(resolve({ 'user-agent': 'x' })), service.plan.baseline.bundleId, 'resolver-1 #11');

for (const { fork, firefox, floor, scope: required } of [
  { fork: 'SeaMonkey/2.53.24', firefox: '140.0', floor: '60', scope: ['es.promise.any', 'es.array.to-sorted'] },
  {
    fork: 'Waterfox/56.6.2022.11',
    firefox: '68.0',
    floor: '56',
    scope: ['es.array.unscopables.flat', 'es.array.unscopables.flat-map'],
  },
]) {
  const api = createService({ targets: { firefox: floor }, scope: required });
  const gecko = `Mozilla/5.0 (X11; Linux x86_64; rv:${ firefox }) Gecko/20100101 Firefox/${ firefox }`;
  deepStrictEqual(api.plan.baseline.modules.toSorted(), required.toSorted(), `resolver-6 #22: ${ fork }`);
  strictEqual(api.chooseBundle({ 'user-agent': `${ gecko } ${ fork }` }), api.plan.baseline.bundleId, `resolver-6 #23: ${ fork }`);
  notStrictEqual(api.chooseBundle({ 'user-agent': gecko }), api.plan.baseline.bundleId, `resolver-6 #24: Firefox ${ firefox }`);
}

const samsung = createService({ targets: { samsung: '1.0', ios: '11' }, scope: ['es.array.reverse', 'es.array.at'] });
const tv = 'Mozilla/5.0 (SMART-TV; Linux; Tizen 2.4.0) AppleWebKit/538.1 SamsungBrowser/1.1 TV Safari/538.1';
strictEqual(samsung.chooseBundle({ 'user-agent': tv }), samsung.plan.baseline.bundleId, 'resolver-6 #44');
const phone = tv.replace('SMART-TV; ', '').replace(' TV ', ' Mobile ');
strictEqual(samsung.chooseBundle({ 'user-agent': phone }), samsung.plan.baseline.bundleId, 'resolver-6 #45');
notStrictEqual(samsung.chooseBundle({ 'user-agent': phone.replace('Tizen 2.4.0', 'Android 4.2') }), samsung.plan.baseline.bundleId, 'resolver-6 #49');

const webViewUA = 'Mozilla/5.0 (Linux; Android 12; Mobile; wv) AppleWebKit/537.36 (KHTML, like Gecko) '
  + 'Version/4.0 Chrome/100.0.0.0 Mobile Safari/537.36';
for (const [targets, required] of [
  [{ android: '80' }, []],
  [{ 'chrome-android': '80' }, []],
  [{ android: '110', 'chrome-android': '80' }, ['es.array.at']],
  [{ android: '80', 'chrome-android': '110' }, []],
]) {
  const api = createService({ targets, scope: ['es.array.at'] });
  const id = api.chooseBundle({ 'user-agent': webViewUA });
  const bucket = id === api.plan.baseline.bundleId ? api.plan.baseline : api.plan.buckets.find(it => it.bundleId === id);
  deepStrictEqual(bucket.modules, required, `matcher-1 #11: WebView on ${ JSON.stringify(targets) }`);
}

const legacyAndroid = createService({ targets: { 'chrome-android': '30' }, scope: ['es.object.set-prototype-of'] });
const legacyBrowser = webViewUA.replace('Version/4.0 Chrome/100.0.0.0', 'Version/36.0');
strictEqual(legacyAndroid.chooseBundle({ 'user-agent': legacyBrowser }), legacyAndroid.plan.baseline.bundleId, 'matcher-1 #13');
notStrictEqual(legacyAndroid.chooseBundle({ 'user-agent': webViewUA.replace('Chrome/100', 'Chrome/37') }), legacyAndroid.plan.baseline.bundleId, 'matcher-1 #14');

const webkit = createService({ targets: { ios: '16', safari: '16' }, scope: ['es.promise.with-resolvers'] });
deepStrictEqual(webkit.plan.baseline.modules, ['es.promise.with-resolvers'], 'matcher-3 #1');
for (const [platform, suffix] of [
  ['Macintosh; Intel Mac OS X 10_15_7', 'Safari/605.1.15'],
  ['iPhone; CPU iPhone OS 18_7 like Mac OS X', 'Mobile/15E148 Safari/604.1'],
]) {
  const userAgent = `Mozilla/5.0 (${ platform }) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.4 ${ suffix }`;
  const headers = { 'user-agent': userAgent };
  strictEqual(webkit.chooseBundle(headers), webkit.plan.baseline.bundleId, `matcher-3 #2: ${ platform }`);
  notStrictEqual(webkit.chooseBundle({ ...headers, 'accept-encoding': 'br, zstd' }), webkit.plan.baseline.bundleId, `matcher-3 #5: ${ platform }`);
}

for (const [route, expected] of [
  [undefined, '/__core-js/polyfills.js'],
  ['/', '/polyfills.js'],
  ['/menu-\u00E9 files/%2Fassets/', '/menu-%C3%A9%20files/%2Fassets/polyfills.js'],
]) {
  const fixed = createService({ scope, delivery: 'fixed', route, targets: { chrome: '100', ie: '11' } });
  strictEqual(fixed.scriptUrl, expected, 'serve-5: encode the route once');
  strictEqual(fixed.srcFor(mixedCaseHeaders), expected, 'serve-4: fixed URL for Chrome');
  strictEqual(fixed.srcFor({ 'user-agent': IE }), expected, 'serve-4: fixed URL for IE');
}

// the address that goes into the tag, at the edge form of the route: one slash, never two
const mounted = createService({ scope, route: '/', warn: noop });

ok(/^\/[\da-f]+\.js$/.test(mounted.urlOf(mounted.plan.baseline.bundleId)), 'serve-5 #15');
ok(/^\/__core-js\/[\da-f]+\.js$/.test(service.urlOf(service.plan.baseline.bundleId)), 'serve-5 #16');

// two generations left by deploys that are gone, planted before anything is built
const directory = await mkdtemp(join(tmpdir(), 'core-js-service-plan-'));
const kept = join(directory, 'core-js-service');
const diskOptions = { scope, targets: { chrome: '100', ie: '11' }, directory, warn: noop };
const previous = '0123456789abcdef';
const older = 'fedcba9876543210';

for (const [generation, time] of [[older, 1], [previous, 2]]) {
  const cache = createBundles({ directory, generation, compression: { identity: {} }, warn: noop });
  await cache.put('old', { modules: [], script: '' });
  await setState(generationFolder(kept, generation), time);
}

const { service: interrupted, bundles } = createRuntime(diskOptions);
const { has } = bundles;
bundles.has = async id => {
  if (id !== interrupted.plan.baseline.bundleId) throw new Error('fixture bucket lookup failed');
  return has(id);
};
const partial = interrupted.start();
await partial.ready;
ok((await partial.warmed).failed.length > 0, 'bundles-4 #1: a later bucket failed');
deepStrictEqual(
  (await readdir(kept)).toSorted(),
  [interrupted.plan.generation, previous, older].map(generationName).toSorted(),
  'bundles-4 #2: failed warm-up preserves older generations',
);
strictEqual((await times(generationFolder(kept, interrupted.plan.generation)))[1], 0, 'bundles-4 #125');

const cancelled = createService(diskOptions);
const controller = new AbortController();
const { warmed: cancelledWarmup } = cancelled.start({
  signal: controller.signal,
  beforeBuckets: () => controller.abort(),
});
deepStrictEqual(await cancelledWarmup, { built: [], failed: [] }, 'warm-1 #18: skip unclaimed buckets');
deepStrictEqual(
  (await readdir(kept)).toSorted(),
  [cancelled.plan.generation, previous, older].map(generationName).toSorted(),
  'bundles-4 #58: cancelled warm-up preserves older generations',
);
strictEqual((await times(generationFolder(kept, cancelled.plan.generation)))[1], 0, 'bundles-4 #126');

// and the whole of it once more with the bundles actually built: the identifier a request resolves
// to is one the warm-up has put bytes behind
const diskService = createService(diskOptions);
const { ready, warmed } = diskService.start();

await ready;
ok(await diskService.bundles.get(diskService.plan.baseline.bundleId, 'identity') instanceof Uint8Array, 'bundles-1 #7');

const { failed } = await warmed;

deepStrictEqual(failed, [], 'warm-1 #9');

for (const bucket of diskService.plan.buckets) {
  ok(await diskService.bundles.has(bucket.bundleId), `build-plan-1 #13: ${ JSON.stringify(bucket.targets) }`);
}

const forChrome = await diskService.bundles.get(diskService.chooseBundle({ 'user-agent': CHROME }), 'identity');
const forIE = await diskService.bundles.get(diskService.chooseBundle({ 'user-agent': IE }), 'identity');

ok(forIE.length > forChrome.length, 'the IE bundle is larger than the Chrome bundle');
// Starting twice must reuse the same warm-up.
strictEqual(diskService.start().ready, ready, 'warm-1 #10');

// the generations left behind are pruned once the new one is warm, and never before it: a prune
// that ran first would take the only bundles anything could be served from if this build failed. one
// stays - the page of the deploy just replaced is in a browser already
deepStrictEqual((await readdir(kept)).toSorted(), [diskService.plan.generation, previous].map(generationName).toSorted(), 'bundles-4 #50');

try {
  await rm(directory, { force: true, recursive: true });
} catch (error) {
  // a leftover temporary directory cannot break a run; a failure to remove it must not speak for
  // the assertions above
  console.warn(`could not remove ${ directory }: ${ error.message }`);
}
