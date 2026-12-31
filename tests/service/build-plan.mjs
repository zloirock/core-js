import { deepStrictEqual, notStrictEqual, ok, rejects, strictEqual, throws } from 'node:assert/strict';
import { createContext, runInContext } from 'node:vm';
import { parse } from 'acorn';
import { createServiceWithPlanner } from '@core-js/service/container';
import createService from '@core-js/service';
import createRuntime from '../../packages/core-js-service/service.js';
import createBuildPlan from '@core-js/service/container/build-plan';
import buildPlan from '../../packages/core-js-service/internals/application/build-plan.js';
import createMatcher from '../../packages/core-js-service/internals/domain/matcher.js';
import createResolver from '../../packages/core-js-service/internals/domain/resolver.js';
import parseUserAgent from '../../packages/core-js-service/internals/infrastructure/ua-bowser.js';
import { cacheEntries, generationName, readOrder } from './cache-fixtures.mjs';
import createBundles from '../../packages/core-js-service/internals/infrastructure/bundles.js';
import { CHROME, IE } from './user-agent-fixtures.mjs';
import corpus from './user-agents.json' with { type: 'json' };

const { mkdtemp, rm } = fs.promises;
const { join } = path;
const { tmpdir } = os;

const data = {
  'es.a': { chrome: '80', safari: '15.4', ladybird: '2026.47.7' },
  'es.b': { chrome: '95' },
};

const versions = { coreJS: '4.0.0', compat: '4.0.0' };

function noop() { /* the warnings of a well-formed configuration are not what this suite is about */ }

const electronTargets = { chrome: '120', electron: '22' };
for (const targets of [electronTargets, { browsers: electronTargets }, { electron: '22' }, 'electron 22.0']) {
  const warnings = [];
  const service = createService({ targets, scope: ['es.array.at', 'es.object.group-by'], warn: message => warnings.push(message) });
  const { baseline, byEngine } = service.plan;
  deepStrictEqual(warnings, [], 'targets-1: Electron is a browser target');
  deepStrictEqual(baseline.modules, ['es.object.group-by'], 'build-plan-1: Electron 22 runs Chromium 108');
  strictEqual(byEngine.has('electron'), false, 'build-plan-1: no Electron-specific visitor index');
  const id = service.chooseBundle({ 'user-agent': 'Mozilla/5.0 Chrome/108.0.5359.215 Electron/22.3.27 Safari/537.36' });
  deepStrictEqual(id, baseline.bundleId, 'build-plan-1: the Electron visitor gets the required polyfill');
}

function plan(targets) {
  return buildPlan({ targets, versions, minify: true, scope: [] }, {
    data,
    trafficShares: () => [],
    listModules: spec => spec === null ? ['es.a', 'es.b'] : [`for ${ JSON.stringify(spec) }`],
    warn: () => true,
  });
}

const declared = plan({ chrome: '90' });

deepStrictEqual(declared.byEngine.keys().toArray(), ['chrome'], 'build-plan-1 #5');
deepStrictEqual(declared.byEngine.get('chrome').map(it => it.version), ['90', '95'], 'build-plan-1 #6');
deepStrictEqual(plan(null).byEngine.keys().toArray(), ['chrome', 'safari'], 'build-plan-1 #7');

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

const wrongVersion = { ...currentChrome.config.versions, coreJS: '3.0.0' };
throws(() => createBuildPlan({ ...currentChrome.config, versions: wrongVersion }, noop), RangeError, 'configure-2: compat requires core-js 4');

const readable = createService({ scope: ['es.array.at'], targets: { ie: '11' }, minify: false });
deepStrictEqual(readable.plan.baseline.modules, legacy.plan.baseline.modules, 'build-plan-1: minifying does not change the module set');
notStrictEqual(readable.plan.baseline.bundleId, legacy.plan.baseline.bundleId, 'buckets-3: minification changes the URL');
notStrictEqual(readable.plan.generation, legacy.plan.generation, 'buckets-4: minification changes the generation');

const excluded = createService({ scope: ['es.array.at'], targets: { chrome: '140' }, exclude: ['es.array.at'] });
deepStrictEqual(excluded.plan.baseline.modules, currentChrome.plan.baseline.modules, 'build-plan-1: excluded features are absent from the baseline');
notStrictEqual(excluded.plan.generation, currentChrome.plan.generation, 'buckets-4: exclusions count even for an empty bundle');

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

// Changing a compilation floor can leave the selected modules unchanged.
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

const scope = ['es.array.at', 'es.object.group-by'];
const filters = { targets: { ie: '11' }, scope: ['es.array.at|es.object.group-by'] };
deepStrictEqual(createService(filters).plan.baseline.modules.toSorted(), scope, 'configure-3: whole-name pattern');
deepStrictEqual(createService({ ...filters, exclude: ['es/array/at'] }).plan.baseline.modules, ['es.object.group-by'], 'configure-3: exclude an entry point');
deepStrictEqual(createService({ ...filters, exclude: [/group-by/] }).plan.baseline.modules, ['es.array.at'], 'configure-3: exclude a partial match');
for (const option of ['scope', 'exclude']) {
  throws(() => createService({ ...filters, [option]: ['es.fake.example'] }), {
    name: 'TypeError',
    message: new RegExp(`${ option }.*es[.]fake[.]example`),
  }, `configure-3: identify the invalid ${ option } filter`);
}
for (const invalid of [[''], Array(1)]) {
  throws(() => createService({ ...filters, scope: invalid }), /scope.*non-empty/, 'configure-3: empty scope filter');
}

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

const built = new Set([service.plan.baseline.bundleId, ...service.plan.buckets.map(it => it.bundleId)]);

for (const [engine, entries] of service.plan.byEngine) {
  for (const entry of entries) ok(built.has(entry.bundleId), `build-plan-1 #9: ${ engine } ${ entry.version }`);
}

const match = createMatcher(service.plan);
const resolve = createResolver({ parseUserAgent });

ok(built.has(match(resolve({ 'user-agent': CHROME }))), 'build-plan-1 #10');

deepStrictEqual(service.identify({ 'user-agent': CHROME }), { engine: 'chrome', version: '143.0.0.0' }, 'identify returns the desktop Chrome engine and version');
strictEqual(service.identify({ 'user-agent': 'x' }), null, 'resolver-1 #9');
strictEqual(match(service.identify({ 'user-agent': CHROME })), service.chooseBundle({ 'user-agent': CHROME }), 'build-plan-1 #11');
strictEqual(service.chooseBundle({ 'user-agent': 'x' }), service.plan.baseline.bundleId, 'resolver-1 #10');

const mixedCaseHeaders = Object.freeze({ host: 'example.org', 'UsEr-AgEnT': CHROME });
const chromeBundle = match(resolve({ 'user-agent': CHROME }));
deepStrictEqual(service.identify(mixedCaseHeaders), { engine: 'chrome', version: '143.0.0.0' }, 'identify reads a mixed-case User-Agent header');
strictEqual(service.chooseBundle(mixedCaseHeaders), chromeBundle, 'chooseBundle selects Chrome for a mixed-case User-Agent header');
strictEqual(service.srcFor(mixedCaseHeaders), service.urlOf(chromeBundle), 'srcFor returns the Chrome URL for a mixed-case User-Agent header');
for (const headers of [{ 'user-agent': [CHROME] }, { 'user-agent': CHROME, 'UsEr-AgEnT': [CHROME] }]) {
  strictEqual(service.identify(headers), null, 'resolver-1: reject a User-Agent array');
  strictEqual(service.chooseBundle(headers), service.plan.baseline.bundleId, 'resolver-1: fall back for a User-Agent array');
  strictEqual(service.srcFor(headers), service.urlOf(service.plan.baseline.bundleId), 'resolver-1: return the baseline URL');
}
ok(built.has(match(resolve({ 'user-agent': IE }))), 'build-plan-1 #12');
ok(match(resolve({ 'user-agent': CHROME })) !== match(resolve({ 'user-agent': IE })), 'Chrome and IE select different bundles');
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
  [{ android: '110', 'chrome-android': '80' }, []],
  [{ android: '80', 'chrome-android': '110' }, []],
]) {
  const api = createService({ targets, scope: ['es.array.at'] });
  const id = api.chooseBundle({ 'user-agent': webViewUA });
  const bucket = id === api.plan.baseline.bundleId ? api.plan.baseline : api.plan.buckets.find(it => it.bundleId === id);
  deepStrictEqual(bucket.modules, required, `matcher-1 #11: WebView on ${ JSON.stringify(targets) }`);
}

// Chrome 110 already supports includes, so the baseline alone cannot reveal that iOS needs it.
const outside = { targets: { chrome: '110' }, scope: ['es.array.includes', 'es.promise.with-resolvers', 'es.promise.try'] };
const ios = { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148' };
for (const exclude of [[], ['es.array.includes']]) {
  const api = createService({ ...outside, exclude });
  const id = api.chooseBundle(ios);
  if (exclude.length) {
    deepStrictEqual(api.plan.buckets.find(bucket => bucket.bundleId === id)?.modules, ['es.promise.try'], 'matcher-1: iOS still needs Promise.try');
  } else strictEqual(id, api.plan.baseline.bundleId, 'matcher-1: iOS needs includes outside the declared Chrome range');
}

const shared = createService({ targets: { chrome: '100', ie: '11' }, scope: ['es.array.at', 'es.promise.try', 'es.regexp.escape'] });
const operaMobile = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/135.0 Mobile Safari/537.36 OPR/90.0';
for (const [chrome, needed] of [['135', ['es.promise.try', 'es.regexp.escape']], ['136', ['es.promise.try']]]) {
  const id = shared.chooseBundle({ 'user-agent': operaMobile.replace('135', chrome) });
  deepStrictEqual(shared.plan.buckets.find(it => it.bundleId === id)?.modules.toSorted(), needed, 'matcher-2: cover both Opera and Chromium');
}

const opera = createService({ targets: { 'opera-android': '20', 'chrome-android': '30' }, scope: ['es.object.set-prototype-of'] });
const operaUA = corpus.find(row => row.engine === 'opera-android' && row.version.startsWith('30.')).userAgent;
strictEqual(opera.chooseBundle({ 'user-agent': operaUA }), opera.plan.baseline.bundleId, 'matcher-2 #10: Chrome 33 needs the polyfill');
notStrictEqual(opera.chooseBundle({ 'user-agent': operaUA.replace('Chrome/33', 'Chrome/37') }), opera.plan.baseline.bundleId, 'matcher-2 #11');

const legacyAndroid = createService({ targets: { 'chrome-android': '30' }, scope: ['es.object.set-prototype-of'] });
const legacyBrowser = webViewUA.replace('Version/4.0 Chrome/100.0.0.0', 'Version/36.0');
strictEqual(legacyAndroid.chooseBundle({ 'user-agent': legacyBrowser }), legacyAndroid.plan.baseline.bundleId, 'matcher-1 #13');
notStrictEqual(legacyAndroid.chooseBundle({ 'user-agent': webViewUA.replace('Chrome/100', 'Chrome/37') }), legacyAndroid.plan.baseline.bundleId, 'matcher-1 #14');

const safariOptions = {
  scope: ['es.set.intersection', 'es.iterator.concat', 'es.set.union'],
  targets: { safari: '26.6', ios: '18.5' },
};
const safari = createService(safariOptions);
const desktop = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15' };
const desktopZstd = { ...desktop, 'accept-encoding': 'gzip, zstd' };
const ipad = createService({ ...safariOptions, targets: { ios: '17.4' } });
const ipadBundle = ipad.plan.buckets.find(bucket => bucket.bundleId === ipad.chooseBundle(desktopZstd));
deepStrictEqual(ipadBundle?.modules.toSorted(), ['es.iterator.concat', 'es.set.intersection'], 'matcher-3: cover desktop Safari on an iPad with only iOS declared');
strictEqual(ipad.chooseBundle(desktop), ipad.plan.baseline.bundleId, 'matcher-3: keep the older iPad baseline without zstd');
const pairedId = safari.chooseBundle(desktopZstd);
const paired = safari.plan.buckets.find(bucket => bucket.bundleId === pairedId);
deepStrictEqual(paired?.targets, { safari: '26.2', ios: '26.2' }, 'builder-1: compile for both possible engines');
deepStrictEqual(paired.modules.toSorted(), ['es.iterator.concat', 'es.set.intersection'], 'matcher-3: include each engine requirement');
strictEqual(safari.chooseBundle(desktop), safari.plan.baseline.bundleId, 'matcher-3: retain the older iPad floor without zstd');
deepStrictEqual((await createServiceWithPlanner(safariOptions, createBuildPlan)).plan, safari.plan, 'buckets-1: both planners include the pair');
await safari.start().warmed;
strictEqual(safari.chooseBundle(desktopZstd), pairedId, 'matcher-3: stable selection after warm-up');
parse(new TextDecoder().decode(await safari.bundles.get(pairedId, 'identity')), { ecmaVersion: 2015 });

const webkit = createService({ targets: { ios: '16', safari: '16' }, scope: ['es.promise.with-resolvers'] });
deepStrictEqual(webkit.plan.baseline.modules, ['es.promise.with-resolvers'], 'matcher-3 #1');
for (const [platform, suffix, rule] of [
  ['Macintosh; Intel Mac OS X 10_15_7', 'Safari/605.1.15', 'matcher-3'],
  ['iPhone; CPU iPhone OS 18_7 like Mac OS X', 'Mobile/15E148 Safari/604.1', 'resolver-4'],
]) {
  const userAgent = `Mozilla/5.0 (${ platform }) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.4 ${ suffix }`;
  const headers = { 'user-agent': userAgent };
  strictEqual(webkit.chooseBundle(headers), webkit.plan.baseline.bundleId, `${ rule }: baseline without zstd for ${ platform }`);
  notStrictEqual(webkit.chooseBundle({ ...headers, 'accept-encoding': 'br, zstd' }), webkit.plan.baseline.bundleId, `${ rule }: smaller bundle with zstd for ${ platform }`);
}

for (const [route, expected] of [
  [undefined, '/__core-js/polyfills.js'],
  ['/', '/polyfills.js'],
  ['/menu-\u00E9 files/%2Fassets/', '/menu-%C3%A9%20files/%2Fassets/polyfills.js'],
]) {
  const fixed = createService({ scope, delivery: 'fixed', route, targets: { chrome: '100', ie: '11' } });
  strictEqual(fixed.scriptUrl, expected, 'serve-5: encode the route once');
  strictEqual(fixed.urlOf('abc'), expected.replace('polyfills.js', 'abc.js'), 'serve-5: preserve escapes in bundle URLs');
  strictEqual(fixed.srcFor(mixedCaseHeaders), expected, 'serve-4: fixed URL for Chrome');
  strictEqual(fixed.srcFor({ 'user-agent': IE }), expected, 'serve-4: fixed URL for IE');
}

const mounted = createService({ scope, route: '/', warn: noop });

ok(/^\/[\da-f]+\.js$/.test(mounted.urlOf(mounted.plan.baseline.bundleId)), 'serve-5 #15');
ok(/^\/__core-js\/[\da-f]+\.js$/.test(service.urlOf(service.plan.baseline.bundleId)), 'serve-5 #16');

const directory = await mkdtemp(join(tmpdir(), 'core-js-service-plan-'));
try {
  await checkDiskWarmup();
} finally {
  try {
    await rm(directory, { force: true, recursive: true });
  } catch (error) {
    console.warn(`could not remove ${ directory }: ${ error.message }`);
  }
}

async function checkDiskWarmup() {
  const kept = join(directory, 'core-js-service');
  const diskOptions = { scope, targets: { chrome: '100', ie: '11' }, directory, warn: noop };
  const previous = '0123456789abcdef';
  const older = 'fedcba9876543210';

  for (const generation of [older, previous]) {
    const cache = createBundles({ directory, generation, compression: { identity: {} }, warn: noop });
    await cache.put('old', { modules: [], script: '' });
  }

  const blocked = createService({ ...diskOptions, retain: 0 });
  const blockedStart = blocked.start({ beforeBuckets: () => Promise.reject(hookError) });
  await blockedStart.ready;
  await rejects(blockedStart.warmed, error => error === hookError, 'warm-1: propagate the hook failure');
  for (const bucket of blocked.plan.buckets) {
    if (bucket.bundleId !== blocked.plan.baseline.bundleId) {
      strictEqual(await blocked.bundles.has(bucket.bundleId), false, 'warm-1: a rejected hook prevents bucket builds');
    }
  }
  deepStrictEqual((await readOrder(kept)).confirmed, [], 'warm-1: a rejected hook prevents confirmation');
  deepStrictEqual(
    (await cacheEntries(kept)).toSorted(),
    [blocked.plan.generation, previous, older].map(generationName).toSorted(),
    'warm-1: a rejected hook prevents cleanup even at zero retention',
  );

  const buildWarnings = [];
  const { service: interrupted, bundles } = createRuntime({ ...diskOptions, warn: message => buildWarnings.push(message) });
  const { has } = bundles;
  bundles.has = async id => {
    if (id !== interrupted.plan.baseline.bundleId) throw new Error('fixture bucket lookup failed');
    return has(id);
  };
  const partial = interrupted.start();
  await partial.ready;
  const failedIds = interrupted.plan.buckets.map(bucket => bucket.bundleId).filter(id => id !== interrupted.plan.baseline.bundleId);
  ok(failedIds.length, 'warm-1: the plan includes buckets beyond the baseline');
  deepStrictEqual((await partial.warmed).failed.toSorted(), failedIds.toSorted(), 'warm-1: report every failed bucket');
  ok(buildWarnings.some(message => message.includes('fixture bucket lookup failed')), 'warm-1: report the cause to the application');
  deepStrictEqual(
    (await cacheEntries(kept)).toSorted(),
    [interrupted.plan.generation, previous, older].map(generationName).toSorted(),
    'bundles-4 #2: failed warm-up preserves older generations',
  );
  deepStrictEqual((await readOrder(kept)).confirmed, [], 'bundles-4 #125');

  const cancellationWarnings = [];
  const cancelled = createService({ ...diskOptions, warn: message => cancellationWarnings.push(message) });
  ok(cancelled.plan.buckets.some(bucket => bucket.bundleId !== cancelled.plan.baseline.bundleId), 'warm-1: a bucket is still pending');
  const controller = new AbortController();
  const { warmed: cancelledWarmup } = cancelled.start({
    signal: controller.signal,
    beforeBuckets: () => controller.abort(),
  });
  deepStrictEqual(await cancelledWarmup, { built: [], failed: [] }, 'warm-1 #18: skip unclaimed buckets');
  deepStrictEqual(cancellationWarnings, [], 'warm-1: cancellation before the first bucket is not a disk failure');
  deepStrictEqual(
    (await cacheEntries(kept)).toSorted(),
    [cancelled.plan.generation, previous, older].map(generationName).toSorted(),
    'bundles-4 #58: cancelled warm-up preserves older generations',
  );
  deepStrictEqual((await readOrder(kept)).confirmed, [], 'bundles-4 #126');

  const diskService = createService(diskOptions);
  const { ready, warmed } = diskService.start({ beforeBuckets: () => legacy.start().ready });

  await ready;
  ok(await diskService.bundles.get(diskService.plan.baseline.bundleId, 'identity') instanceof Uint8Array, 'bundles-1 #7');

  const { failed } = await warmed;

  deepStrictEqual(failed, [], 'warm-1 #9');

  for (const bucket of diskService.plan.buckets) {
    ok(await diskService.bundles.has(bucket.bundleId), `build-plan-1 #13: ${ JSON.stringify(bucket.targets) }`);
  }

  const forChrome = await diskService.bundles.get(diskService.chooseBundle({ 'user-agent': CHROME }), 'identity');
  const forIE = await diskService.bundles.get(diskService.chooseBundle({ 'user-agent': IE }), 'identity');

  for (const [script, expected] of [[forIE, 'function'], [forChrome, 'undefined']]) {
    const context = createContext();
    runInContext('delete Array.prototype.at; delete Object.groupBy;', context);
    runInContext(new TextDecoder().decode(script), context);
    strictEqual(runInContext('typeof Array.prototype.at', context), expected, 'build-plan-1: serve Array.at only to IE');
    strictEqual(runInContext('typeof Object.groupBy', context), expected, 'build-plan-1: serve Object.groupBy only to IE');
    if (expected === 'function') {
      strictEqual(runInContext('Object.groupBy([1, 2, 3], n => n % 2)[1].at(-1)', context), 3, 'build-plan-1: both polyfills work together');
    }
  }
  strictEqual(diskService.start().ready, ready, 'warm-1 #10');

  deepStrictEqual((await cacheEntries(kept)).toSorted(), [diskService.plan.generation, previous].map(generationName).toSorted(), 'bundles-4 #50');
}
