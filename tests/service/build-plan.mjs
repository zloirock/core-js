import { deepStrictEqual, notStrictEqual, ok, rejects, strictEqual } from 'node:assert/strict';
import { mkdir, mkdtemp, readdir, rm, utimes } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import createService from '@core-js/service';
import createBuildPlan from '@core-js/service/container/build-plan';
import buildPlan from '../../packages/core-js-service/internals/application/build-plan.js';
import createMatcher from '../../packages/core-js-service/internals/domain/matcher.js';
import createResolver from '../../packages/core-js-service/internals/domain/resolver.js';
import parseUserAgent from '../../packages/core-js-service/internals/infrastructure/ua-bowser.js';

const data = {
  'es.a': { chrome: '80', safari: '15.4' },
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

deepStrictEqual(declared.byEngine.keys().toArray(), ['chrome'], 'build-plan #1');
deepStrictEqual(declared.byEngine.get('chrome').map(it => it.version), ['90', '95'], 'build-plan #2');
deepStrictEqual(plan(null).byEngine.keys().toArray(), ['chrome', 'safari'], 'build-plan #3');

// the baseline comes from the range as a whole, never from one of the thresholds
deepStrictEqual(plan(null).baseline.modules, ['es.a', 'es.b'], 'build-plan #4');

const legacy = createService({ scope: ['es.array.at'], targets: { ie: '11' } });
const modern = createService({ scope: ['es.array.at'], targets: { chrome: '80' } });
const currentChrome = createService({ scope: ['es.array.at'], targets: { chrome: '140' } });
deepStrictEqual(createBuildPlan({ ...currentChrome.config, targets: { ie: '11' } }, noop), legacy.plan, 'build-plan-1 #1');
deepStrictEqual(legacy.plan.baseline.modules, modern.plan.baseline.modules, 'buckets-3 #6');
notStrictEqual(legacy.plan.baseline.bundleId, modern.plan.baseline.bundleId, 'buckets-3 #7');
notStrictEqual(legacy.plan.byEngine.get('ie')[0].bundleId, modern.plan.byEngine.get('chrome')[0].bundleId,
  'buckets-3 #8');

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

// and now the same thing over the real data: a small scope, thirteen engines, no fixtures
const scope = ['es.array.at', 'es.object.group-by', 'es.string.replace-all', 'es.iterator.map'];
const kept = await mkdtemp(join(tmpdir(), 'core-js-service-plan-'));
const service = createService({ scope, directory: kept, warn: noop });

ok(service.plan.buckets.length > 1, 'build-plan #5');
ok(service.plan.baseline.modules.length >= service.plan.buckets[0].modules.length, 'build-plan #6');

// what the matcher can name, the warm-up will have built. two passes over the data could drift,
// and a name the warm-up never heard of means a build on the request path
const built = new Set([service.plan.baseline.bundleId, ...service.plan.buckets.map(it => it.bundleId)]);

for (const [engine, entries] of service.plan.byEngine) {
  for (const entry of entries) ok(built.has(entry.bundleId), `build-plan #7: ${ engine } ${ entry.version }`);
}

// the whole chain a request goes through, over the real plan: headers to a name that exists
const match = createMatcher(service.plan);
const resolve = createResolver({ parseUserAgent });

// https://unpkg.com/user-agents@2.1.177/dist/user-agents.json
// License: https://unpkg.com/user-agents@2.1.177/LICENSE
const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) '
  + 'Chrome/143.0.0.0 Safari/537.36';
// https://github.com/nielsbasjes/yauaa/blob/ee9cb426330bcf01483cd20dacb1610e44e1f4e8/analyzer/src/main/resources/UserAgents/Additional-Tests.yaml
// License: https://github.com/nielsbasjes/yauaa/blob/ee9cb426330bcf01483cd20dacb1610e44e1f4e8/LICENSE
const IE = 'Mozilla/5.0 (Windows NT 10.0; WOW64; Trident/7.0; rv:11.0) like Gecko';

ok(built.has(match(resolve({ 'user-agent': CHROME }))), 'build-plan #8');

// who the service takes the visitor for is public, and it is the same answer the bundle choice is
// made on: a page that shows one and is served by the other would be a lie with no way to notice
deepStrictEqual(service.identify({ 'user-agent': CHROME }), { engine: 'chrome', version: '143.0.0.0' },
  'build-plan #20');
strictEqual(service.identify({ 'user-agent': 'x' }), null, 'build-plan #21');
strictEqual(match(service.identify({ 'user-agent': CHROME })), service.chooseBundle({ 'user-agent': CHROME }),
  'build-plan #22');
strictEqual(service.chooseBundle({ 'user-agent': 'x' }), service.plan.baseline.bundleId, 'build-plan #23');

const mixedCaseHeaders = Object.freeze({ host: 'example.org', 'UsEr-AgEnT': CHROME });
const chromeBundle = match(resolve({ 'user-agent': CHROME }));
deepStrictEqual(service.identify(mixedCaseHeaders), { engine: 'chrome', version: '143.0.0.0' }, 'serve-2 #1');
strictEqual(service.chooseBundle(mixedCaseHeaders), chromeBundle, 'serve-2 #2');
strictEqual(service.srcFor(mixedCaseHeaders), service.urlOf(chromeBundle), 'serve-2 #3');
ok(built.has(match(resolve({ 'user-agent': IE }))), 'build-plan #9');
// the two ends of the floor do not share a bundle: a current Chrome needs less than IE 11
ok(match(resolve({ 'user-agent': CHROME })) !== match(resolve({ 'user-agent': IE })), 'build-plan #10');
// an unrecognized visitor gets the baseline, which is what the project would have shipped anyway
strictEqual(match(resolve({ 'user-agent': 'x' })), service.plan.baseline.bundleId, 'build-plan #11');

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

const webkit = createService({ targets: { ios: '16', safari: '16' }, scope: ['es.promise.with-resolvers'] });
deepStrictEqual(webkit.plan.baseline.modules, ['es.promise.with-resolvers'], 'matcher-3 #1');
for (const [platform, suffix] of [
  ['Macintosh; Intel Mac OS X 10_15_7', 'Safari/605.1.15'],
  ['iPhone; CPU iPhone OS 18_7 like Mac OS X', 'Mobile/15E148 Safari/604.1'],
]) {
  const userAgent = `Mozilla/5.0 (${ platform }) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.4 ${ suffix }`;
  const headers = { 'user-agent': userAgent };
  strictEqual(webkit.chooseBundle(headers), webkit.plan.baseline.bundleId, `matcher-3 #2: ${ platform }`);
  notStrictEqual(webkit.chooseBundle({ ...headers, 'accept-encoding': 'br, zstd' }), webkit.plan.baseline.bundleId,
    `matcher-3 #5: ${ platform }`);
}

// the address that goes into the tag, at the edge form of the route: one slash, never two
const mounted = createService({ scope, route: '/', warn: noop });

ok(/^\/[\da-f]+\.js$/.test(mounted.urlOf(mounted.plan.baseline.bundleId)), 'build-plan #17');
ok(/^\/__core-js\/[\da-f]+\.js$/.test(service.urlOf(service.plan.baseline.bundleId)), 'build-plan #18');

// two generations left by deploys that are gone, planted before anything is built
const previous = join(kept, '0123456789abcdef');
const older = join(kept, 'fedcba9876543210');

await mkdir(previous, { recursive: true });
await mkdir(older, { recursive: true });
await utimes(older, new Date(Date.now() - 60_000), new Date(Date.now() - 60_000));

const interrupted = createService({ scope, directory: kept, warn: noop });
const { has } = interrupted.bundles;
interrupted.bundles.has = async id => {
  if (id !== interrupted.plan.baseline.bundleId) throw new Error('fixture bucket lookup failed');
  return has(id);
};
const partial = interrupted.start();
await partial.ready;
ok((await partial.warmed).failed.length > 0, 'bundles-4 #1: a later bucket failed');
deepStrictEqual((await readdir(kept)).toSorted(),
  [interrupted.plan.generation, '0123456789abcdef', 'fedcba9876543210'].toSorted(), 'bundles-4 #2: failed warm-up preserves older generations');

// and the whole of it once more with the bundles actually built: the identifier a request resolves
// to is one the warm-up has put bytes behind
const { ready, warmed } = service.start();

await ready;
ok(await service.bundles.get(service.plan.baseline.bundleId, 'identity') instanceof Uint8Array, 'build-plan #12');

const { failed } = await warmed;

deepStrictEqual(failed, [], 'build-plan #13');

for (const bucket of service.plan.buckets) {
  ok(await service.bundles.has(bucket.bundleId), `build-plan #14: ${ JSON.stringify(bucket.targets) }`);
}

const forChrome = await service.bundles.get(match(resolve({ 'user-agent': CHROME })), 'identity');
const forIE = await service.bundles.get(match(resolve({ 'user-agent': IE })), 'identity');

ok(forIE.length > forChrome.length, 'build-plan #15');
// starting twice is starting once: the middleware may be installed on more than one router
strictEqual(service.start().ready, ready, 'build-plan #16');

// the generations left behind are pruned once the new one is warm, and never before it: a prune
// that ran first would take the only bundles anything could be served from if this build failed. one
// stays - the page of the deploy just replaced is in a browser already
deepStrictEqual((await readdir(kept)).toSorted(),
  [service.plan.generation, '0123456789abcdef'].toSorted(), 'build-plan #19');

try {
  await rm(kept, { force: true, recursive: true });
} catch (error) {
  // a leftover temporary directory cannot break a run; a failure to remove it must not speak for
  // the assertions above
  console.warn(`could not remove ${ kept }: ${ error.message }`);
}
