import { deepStrictEqual, notStrictEqual, ok, strictEqual } from 'node:assert/strict';
import buildBuckets from '../../packages/core-js-service/internals/domain/buckets.js';

const versions = { coreJS: '4.0.0', compat: '4.0.0', builder: '4.0.0' };
const SCOPE = ['es.array.at', 'es.object.group-by'];

const targets = {
  range: null,
  list: [
    { engine: 'chrome', version: '80', share: 1 },
    { engine: 'chrome', version: '110', share: 2 },
    // the same engine twice in one bucket: two thresholds that differ only outside the scope
    { engine: 'chrome', version: '120', share: 1 },
    // the same module list as chrome 110, from another engine: one bucket, one bundle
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
  // a modern engine that needs nothing of the application scope
  'safari 26': [],
};

function listModules(spec) {
  if (spec === null) return ['es.a', 'es.b'];
  const [[engine, version]] = Object.entries(spec);
  return lists[`${ engine } ${ version }`];
}

const plan = buildBuckets({ targets, listModules, versions, minify: true, scope: SCOPE });

// These IDs are used in public script URLs and existing cache directories.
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

// Disk generation of this exact fixture when bundle identifiers only hashed the module list.
notStrictEqual(plan.generation, 'bc5df22ebad0c017', 'buckets-4 #8');

// the same module list is the same name, whichever engine asked for it
strictEqual(plan.buckets.length, 3, 'buckets-1 #1');
strictEqual(plan.byEngine.get('chrome').at(-1).bundleId, plan.byEngine.get('edge')[0].bundleId, 'buckets-1 #2');
// and the same set in another order is still the same name - the list is sorted where it is
// hashed, not where it is built
const shuffled = buildBuckets({
  targets,
  versions,
  minify: true,
  scope: SCOPE,
  listModules: spec => [...listModules(spec)].reverse(),
});

strictEqual(shuffled.byEngine.get('chrome')[0].bundleId, plan.byEngine.get('chrome')[0].bundleId, 'buckets-1 #3');

// both projections come out of one pass, so the matcher cannot name a bundle the warm-up never heard
// of
const built = new Set([plan.baseline.bundleId, ...plan.buckets.map(it => it.bundleId)]);

for (const [engine, entries] of plan.byEngine) {
  for (const entry of entries) ok(built.has(entry.bundleId), `buckets-2 #1: ${ engine } ${ entry.version }`);
}

// the traffic of every entry that landed in a bucket is carried by that bucket, for the warm-up
// queue to order by
deepStrictEqual(plan.buckets.map(it => it.share).toSorted(), [1, 7, 8], 'buckets-2 #2');

// the bucket carries the whole target set, because that is what the builder decides the syntax
// downleveling from. where an engine lands in it twice the LOWEST version wins - taking the last
// one would let the strongest engine decide, and hand the weakest the syntax it cannot read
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

// an empty bucket is an ordinary bucket with an empty bundle. a branch for "serve no tag at all"
// would run once in a while and drift out of step with the main path unnoticed - in two places
const empty = plan.buckets.find(it => !it.modules.length);

ok(empty && empty.bundleId, 'buckets-2 #6');
strictEqual(plan.byEngine.get('safari')[0].bundleId, empty.bundleId, 'buckets-2 #7');

// the name tells apart everything that tells the bytes apart. what is fixed by a constant is left
// out - the day it becomes an option and stays out, one address serves the wrong file for the year
// `immutable` was promised for
const unminified = buildBuckets({ targets, listModules, versions, minify: false, scope: SCOPE });
const olderCoreJS = buildBuckets({ targets, listModules, versions: { ...versions, coreJS: '4.1.0' }, minify: true, scope: SCOPE });
const olderCompat = buildBuckets({ targets, listModules, versions: { ...versions, compat: '4.1.0' }, minify: true, scope: SCOPE });
// the builder decides HOW the modules are compiled, so it decides the bytes as much as the two
// above decide which modules there are
const olderBuilder = buildBuckets({ targets, listModules, versions: { ...versions, builder: '4.1.0' }, minify: true, scope: SCOPE });

notStrictEqual(unminified.baseline.bundleId, plan.baseline.bundleId, 'buckets-3 #1');
notStrictEqual(olderCoreJS.baseline.bundleId, plan.baseline.bundleId, 'buckets-3 #2');
// the two package versions are hashed separately: compat decides whether the syntax is
// downleveled, and that channel is not covered by the module list
notStrictEqual(olderCompat.baseline.bundleId, plan.baseline.bundleId, 'buckets-3 #3');
notStrictEqual(olderCompat.baseline.bundleId, olderCoreJS.baseline.bundleId, 'buckets-3 #4');
notStrictEqual(olderBuilder.baseline.bundleId, plan.baseline.bundleId, 'buckets-3 #5');
notStrictEqual(olderBuilder.generation, plan.generation, 'buckets-4 #5d');

// the baseline is built from the declared range as a whole, not from any single target
deepStrictEqual(plan.baseline.modules, ['es.a', 'es.b'], 'targets-1 #14');
strictEqual(plan.baseline.targets, null, 'targets-1 #15');

// the generation is the name of the whole PLAN, where a bundle name is the name of one bundle: a
// store keeps or drops a generation whole, and a page holding a bundle of the previous one outlives
// the deploy that replaced it
const other = { ...versions, coreJS: '4.1.0' };

strictEqual(buildBuckets({ targets, listModules, versions, minify: true, scope: [...SCOPE].reverse() }).generation, plan.generation, 'buckets-4 #1');
notStrictEqual(buildBuckets({ targets, listModules, versions, minify: true, scope: ['es.array.at'] }).generation, plan.generation, 'buckets-4 #2');
notStrictEqual(unminified.generation, plan.generation, 'buckets-4 #3');
notStrictEqual(buildBuckets({ targets, listModules, versions: other, minify: true, scope: SCOPE }).generation, plan.generation, 'buckets-4 #4');

// and it covers the declared targets as well: the same scope under another declaration is another
// plan, sharing only the buckets that happened to come out the same
const declared = { ...targets, range: { chrome: '80' } };

notStrictEqual(buildBuckets({ targets: declared, listModules, versions, minify: true, scope: SCOPE }).generation, plan.generation, 'buckets-4 #5');

// and so does compression: the generation names what is ON DISK, so a level raised and not renamed
// would leave the files built at the old one in place for ever, their bundles being present already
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

// `exclude` decides the module list of every bucket, so it decides the plan - two deployments that
// differ only by it must not share a generation, or `retain` can never tell them apart and the
// directory they share grows with every deploy
notStrictEqual(buildBuckets({ targets, listModules, versions, minify: true, scope: SCOPE, exclude: [SCOPE[0]] }).generation, plan.generation, 'buckets-4 #5a');
// and a pattern is not always a string: two different regular expressions are two different plans
notStrictEqual(buildBuckets({ targets, listModules, versions, minify: true, scope: SCOPE, exclude: [/at/] }).generation, buildBuckets({ targets, listModules, versions, minify: true, scope: SCOPE, exclude: [/group/] }).generation, 'buckets-4 #5b');
// order is not a plan
strictEqual(
  buildBuckets({ targets, listModules, versions, minify: true, scope: SCOPE, exclude: ['a', 'b'] }).generation,
  buildBuckets({ targets, listModules, versions, minify: true, scope: SCOPE, exclude: ['b', 'a'] }).generation,
  'buckets-4 #5c',
);
// and the same declaration written with its keys in another order is the same plan: two spellings
// of one thing must not each get a generation of their own
function ordered(range) {
  return buildBuckets({ targets: { ...targets, range }, listModules, versions, minify: true, scope: SCOPE });
}

strictEqual(ordered({ chrome: '80', edge: '110' }).generation, ordered({ edge: '110', chrome: '80' }).generation, 'buckets-4 #6');

strictEqual(plan.byEngine.get('chrome')[0].bundleId, plan.baseline.bundleId, 'buckets-2 #4');
