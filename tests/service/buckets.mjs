import { deepStrictEqual, notStrictEqual, ok, strictEqual } from 'node:assert/strict';
import buildBuckets from '../../packages/core-js-service/internals/domain/buckets.js';

const versions = { coreJS: '4.0.0', compat: '4.0.0', builder: '4.0.0' };
const SCOPE = ['es.array.at', 'es.object.group-by'];

const targets = {
  range: null,
  list: [
    { engine: 'chrome', version: '80', share: 1 },
    { engine: 'chrome', version: '110', share: 2 },
    // Chrome 110 and 120 need the same modules in this scope.
    { engine: 'chrome', version: '120', share: 1 },
    { engine: 'edge', version: '110', share: 4 },
    // A shared compilation target can affect the script even if the resolver never names it.
    { engine: 'yandex-android', version: '20', share: 0 },
    { engine: 'safari', version: '26', share: 8 },
  ],
};

const lists = {
  'chrome 80': ['es.b', 'es.a'],
  'chrome 110': ['es.a'],
  'chrome 120': ['es.a'],
  'edge 110': ['es.a'],
  'yandex-android 20': ['es.a'],
  'safari 26': [],
};

function listModules(spec) {
  if (spec === null) return ['es.a', 'es.b'];
  const [[engine, version]] = Object.entries(spec);
  return lists[`${ engine } ${ version }`];
}

const plan = buildBuckets({ targets, listModules, versions, minify: true, scope: SCOPE });

const safari = buildBuckets({
  targets: { range: { safari: '26.2' }, list: ['26.10', '26.2'].map(version => ({ engine: 'safari', version, share: 0 })) },
  listModules: () => SCOPE,
  scope: SCOPE,
  versions,
  minify: true,
});
strictEqual(safari.buckets[0].targets.safari, '26.2', 'buckets-1: compile for the oldest version in a shared bundle');
deepStrictEqual(safari.byEngine.get('safari').map(it => it.version), ['26.2', '26.10'], 'buckets-1: index versions in numeric order');

const indexed = buildBuckets({
  targets: {
    range: { safari: '26', 'yandex-android': '20' },
    list: [
      { engine: 'safari', version: '26.4', share: 1 },
      { engine: 'yandex-android', version: '20', share: 0 },
    ],
  },
  listModules({ safari: version, ios }) {
    if (version === '26') return SCOPE;
    if (ios && version === '26.2') return ['es.set.intersection'];
    return ['es.array.at'];
  },
  scope: SCOPE,
  versions,
  minify: true,
});
deepStrictEqual(indexed.buckets.map(bucket => bucket.targets), [{ safari: '26.4', 'yandex-android': '20' }], 'buckets-1: skip unrelated fallbacks and keep shared targets');
strictEqual(indexed.byEngine.get('safari')[0].bundleId, indexed.buckets[0].bundleId, 'buckets-2: keep the indexed URL');

const fallback = buildBuckets({
  targets: {
    range: { ios: '18.5', 'yandex-android': '23' },
    list: [
      { engine: 'ios', version: '18.5', share: 1 },
      { engine: 'yandex-android', version: '23', share: 0 },
    ],
  },
  listModules(target) {
    if (target.ios && target['yandex-android']) return SCOPE;
    return [target.safari || target['yandex-android'] ? SCOPE[0] : SCOPE[1]];
  },
  scope: SCOPE,
  versions,
  minify: true,
});
const pair = fallback.buckets.find(bucket => bucket.modules.includes(SCOPE[0]));
deepStrictEqual(pair?.targets, { safari: '26.2', ios: '26.2' }, 'buckets-1: warm the Safari pair even if an unindexed engine has the same modules');
strictEqual(pair.share, 0, 'buckets-1: the fallback has no direct traffic share');
strictEqual(fallback.byEngine.has('yandex-android'), false, 'buckets-2: keep the unsupported engine out of the index');

// Pin the public script URL and cache directory for a fixed plan.
const fixedScope = ['es.array.at'];
const fixedPlan = buildBuckets({
  targets: { range: { ie: '11' }, list: [{ engine: 'ie', version: '11', share: 1 }] },
  listModules: () => fixedScope,
  versions,
  minify: true,
  scope: fixedScope,
  compression: { identity: {} },
});
strictEqual(fixedPlan.baseline.bundleId, '19105230a4734823', 'buckets-3 #11');
strictEqual(fixedPlan.generation, 'a51bd9231ba44d5b', 'buckets-4 #9');

strictEqual(plan.buckets.length, 3, 'buckets-1 #1');
strictEqual(plan.byEngine.get('chrome').at(-1).bundleId, plan.byEngine.get('edge')[0].bundleId, 'buckets-1 #2');

const shuffled = buildBuckets({
  targets,
  versions,
  minify: true,
  scope: SCOPE,
  listModules: spec => [...listModules(spec)].reverse(),
});

strictEqual(shuffled.byEngine.get('chrome')[0].bundleId, plan.byEngine.get('chrome')[0].bundleId, 'buckets-1 #3');

// Every bundle the matcher can select must be reachable by warm-up.
const built = new Set([plan.baseline.bundleId, ...plan.buckets.map(it => it.bundleId)]);

for (const [engine, entries] of plan.byEngine) {
  for (const entry of entries) ok(built.has(entry.bundleId), `buckets-2 #1: ${ engine } ${ entry.version }`);
}

deepStrictEqual(plan.buckets.map(it => it.share).toSorted(), [1, 7, 8], 'buckets-2 #2');

// The lowest version in each engine determines the syntax of a shared bundle.
const sharedTargets = { chrome: '110', edge: '110', 'yandex-android': '20' };
deepStrictEqual(plan.buckets.find(it => it.share === 7).targets, sharedTargets, 'buckets-2 #3');
strictEqual(plan.byEngine.has('yandex-android'), false, 'build-plan-1 #19');

// A lower version can join an existing bucket after its higher threshold.
const reversedTargets = { ...targets, list: targets.list.toReversed() };
const reversedPlan = buildBuckets({ targets: reversedTargets, listModules, versions, minify: true, scope: SCOPE });
deepStrictEqual(reversedPlan.byEngine.get('chrome'), plan.byEngine.get('chrome'), 'buckets-2 #5');
const edgeBucketId = reversedPlan.byEngine.get('edge')[0].bundleId;
const sharedBucket = reversedPlan.buckets.find(bucket => bucket.bundleId === edgeBucketId);
deepStrictEqual(sharedBucket.targets, sharedTargets, 'buckets-1 #4');

const noTraffic = { ...targets, list: targets.list.map(target => ({ ...target, share: 0 })) };
const noTrafficPlan = buildBuckets({ targets: noTraffic, listModules, versions, minify: true, scope: SCOPE });
deepStrictEqual(noTrafficPlan.byEngine, plan.byEngine, 'buckets-3 #12: traffic only affects warm-up order');
strictEqual(noTrafficPlan.generation, plan.generation, 'buckets-4 #21: traffic changes reuse the cache');

const empty = plan.buckets.find(it => !it.modules.length);

ok(empty && empty.bundleId, 'buckets-2 #6');
strictEqual(plan.byEngine.get('safari')[0].bundleId, empty.bundleId, 'buckets-2 #7');

// Changing the script behind an immutable URL would leave clients serving stale bytes.
const unminified = buildBuckets({ targets, listModules, versions, minify: false, scope: SCOPE });
const nextCoreJS = buildBuckets({ targets, listModules, versions: { ...versions, coreJS: '4.1.0' }, minify: true, scope: SCOPE });
const nextCompat = buildBuckets({ targets, listModules, versions: { ...versions, compat: '4.1.0' }, minify: true, scope: SCOPE });
const nextBuilder = buildBuckets({ targets, listModules, versions: { ...versions, builder: '4.1.0' }, minify: true, scope: SCOPE });

notStrictEqual(unminified.baseline.bundleId, plan.baseline.bundleId, 'buckets-3 #1');
notStrictEqual(nextCoreJS.baseline.bundleId, plan.baseline.bundleId, 'buckets-3 #2');
notStrictEqual(nextCompat.baseline.bundleId, plan.baseline.bundleId, 'buckets-3 #3');
notStrictEqual(nextCompat.baseline.bundleId, nextCoreJS.baseline.bundleId, 'buckets-3 #4');
notStrictEqual(nextBuilder.baseline.bundleId, plan.baseline.bundleId, 'buckets-3 #5');
notStrictEqual(nextBuilder.generation, plan.generation, 'buckets-4 #5d');

deepStrictEqual(plan.baseline.modules, ['es.a', 'es.b'], 'targets-1 #14');
strictEqual(plan.baseline.targets, null, 'targets-1 #15');

strictEqual(buildBuckets({ targets, listModules, versions, minify: true, scope: [...SCOPE].reverse() }).generation, plan.generation, 'buckets-4 #1');
notStrictEqual(buildBuckets({ targets, listModules, versions, minify: true, scope: ['es.array.at'] }).generation, plan.generation, 'buckets-4 #2');
notStrictEqual(unminified.generation, plan.generation, 'buckets-4 #3');
notStrictEqual(nextCoreJS.generation, plan.generation, 'buckets-4 #4');
notStrictEqual(nextCompat.generation, plan.generation, 'buckets-4 #22');

const declared = { ...targets, range: { chrome: '80' } };

notStrictEqual(buildBuckets({ targets: declared, listModules, versions, minify: true, scope: SCOPE }).generation, plan.generation, 'buckets-4 #5');

// A compression change must invalidate stored representations.
notStrictEqual(
  buildBuckets({ targets, listModules, versions, minify: true, scope: SCOPE, compression: { gzip: { level: 1 } } }).generation,
  buildBuckets({ targets, listModules, versions, minify: true, scope: SCOPE, compression: { gzip: { level: 9 } } }).generation,
  'buckets-4 #5e',
);

const gzipOptions = { level: 9, strategy: 0 };
const reorderedOptions = { strategy: 0, level: 9 };
function generationWithCompression(compression) {
  return buildBuckets({ targets, listModules, versions, minify: true, scope: SCOPE, compression }).generation;
}
strictEqual(generationWithCompression({ identity: {}, gzip: gzipOptions }), generationWithCompression({ gzip: reorderedOptions, identity: {} }), 'buckets-4 #10');
notStrictEqual(generationWithCompression({ br: { params: { 1: 4 } } }), generationWithCompression({ br: { params: { 1: 11 } } }), 'buckets-4 #20');

const bytes = Uint8Array.of(0, 17, 42, 255);
const dictionaryGeneration = generationWithCompression({ gzip: { dictionary: Buffer.from([17, 42]) } });
for (const dictionary of [bytes.subarray(1, 3), new DataView(bytes.buffer, 1, 2), bytes.buffer.slice(1, 3)]) {
  strictEqual(generationWithCompression({ gzip: { dictionary } }), dictionaryGeneration, 'buckets-4 #14: hash dictionary bytes');
}
notStrictEqual(
  generationWithCompression({ gzip: { dictionary: Uint8Array.of(17, 43) } }),
  dictionaryGeneration,
  'buckets-4 #15: different dictionary bytes get distinct generations',
);

const repeated = buildBuckets({ targets, listModules, versions, minify: true, scope: [...SCOPE, SCOPE[0]] });
strictEqual(repeated.generation, plan.generation, 'buckets-4: repeated scope entries reuse the cache');

// Exclusions can change every bucket without changing the scope.
function generationWithExclusions(...exclude) {
  return buildBuckets({ targets, listModules, versions, minify: true, scope: SCOPE, exclude }).generation;
}

const pattern = /es\.array\.at|es\.object\.group-by|es\.promise\.try/;
notStrictEqual(generationWithExclusions(pattern), generationWithExclusions(String(pattern)), 'buckets-4: string patterns match whole names');
strictEqual(generationWithExclusions(pattern, pattern), generationWithExclusions(pattern), 'buckets-4: repeated exclusions reuse the cache');
notStrictEqual(generationWithExclusions(SCOPE[0]), plan.generation, 'buckets-4 #5a');
notStrictEqual(generationWithExclusions(/at/), generationWithExclusions(/group/), 'buckets-4 #5b');
notStrictEqual(generationWithExclusions(/at/), generationWithExclusions(/at/i), 'buckets-4 #23: preserve flags');
strictEqual(generationWithExclusions('a', 'b'), generationWithExclusions('b', 'a'), 'buckets-4 #5c');

function planForRange(range, scope = SCOPE) {
  return buildBuckets({ targets: { range, list: [] }, listModules: () => scope, versions, minify: true, scope });
}

const lines = ['es.array.at|es.object.group-by', 'es.promise.try'];
notStrictEqual(planForRange(null, [lines.join('\n')]).generation, planForRange(null, lines).generation, 'buckets-4: distinguish multiline scope from two filters');
notStrictEqual(generationWithExclusions(lines.join('\nexclude ')), generationWithExclusions(...lines), 'buckets-4: distinguish multiline exclusions');

const chromeFirst = planForRange({ chrome: '80', edge: '110' });
const edgeFirst = planForRange({ edge: '110', chrome: '80' });
strictEqual(chromeFirst.generation, edgeFirst.generation, 'buckets-4 #6');
strictEqual(chromeFirst.baseline.bundleId, edgeFirst.baseline.bundleId, 'buckets-3 #13');
notStrictEqual(chromeFirst.baseline.bundleId, planForRange(chromeFirst.baseline.targets, fixedScope).baseline.bundleId, 'buckets-3 #14: different modules');

strictEqual(plan.byEngine.get('chrome')[0].bundleId, plan.baseline.bundleId, 'buckets-2 #4');
