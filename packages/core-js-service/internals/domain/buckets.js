import { createHash } from 'node:crypto';
import { sortObjectByKey } from '@core-js/compat/helpers';
import { compareVersions } from './target.js';

// the name of a built bundle is a hash of everything that decides its bytes. the address it
// becomes is served with `immutable` for a year, so anything that changes the bytes and stays out of
// the hash serves the wrong file for that year, unfixable at the clients that cached it
function toBundleId({ modules, targets }, versions, minify) {
  const hash = createHash('sha256');

  hash.update(`core-js ${ versions.coreJS }\n@core-js/compat ${ versions.compat }\n`);
  hash.update(`@core-js/builder ${ versions.builder }\nminify ${ minify }\n`);
  hash.update(`targets ${ canonical(targets) }\n`);
  // sorted where it is hashed, so that the same set is the same bundle whoever built the list
  for (const name of [...modules].sort()) hash.update(`${ name }\n`);

  return hash.digest('hex').slice(0, 16);
}

// the name of the generation: a hash of everything that decides the PLAN. a bundle outlives its plan -
// the page that named it is already in a browser - so the generation, which the store keeps or drops
// whole, needs a name of its own
function toGenerationId({ scope, exclude, targetRange, versions, minify, compression }) {
  const hash = createHash('sha256');

  hash.update(`core-js ${ versions.coreJS }\n@core-js/compat ${ versions.compat }\n`);
  hash.update(`@core-js/builder ${ versions.builder }\nminify ${ minify }\n`);
  // Older stores named bundles by module list alone and must age out as a separate generation.
  hash.update('bundle-id-format 2\n');
  hash.update(`targets ${ canonical(targetRange) }\n`);
  for (const name of [...scope].sort()) hash.update(`${ name }\n`);
  // `exclude` decides the plan as much as the scope does, and a pattern can be a RegExp - which
  // `JSON.stringify` renders as `{}`, hashing two different patterns the same
  for (const pattern of [...exclude].map(String).sort()) hash.update(`exclude ${ pattern }\n`);
  // the generation names what is ON DISK, and compression decides which representations are written
  // and how: a level changed and not renamed would leave the old files in place for ever, because
  // the bundle they belong to is already there
  hash.update(`compression ${ canonical(compression) }\n`);

  return hash.digest('hex').slice(0, 16);
}

// Sort records at every depth, including options nested inside a compressor.
function canonical(value) {
  return JSON.stringify(value ?? null, (key, entry) => {
    if (!entry || typeof entry != 'object') return entry;
    const prototype = Object.getPrototypeOf(entry);
    const isPlainObject = prototype === null || Object.getPrototypeOf(prototype) === null;
    return isPlainObject ? sortObjectByKey(entry) : entry;
  });
}

function serializeSortedModules(modules) {
  return JSON.stringify(modules.toSorted());
}

function groupTargets(targets, listModules) {
  const bucketsByModules = new Map();
  const byEngine = new Map();

  for (const { engine, version, share } of targets) {
    const modules = listModules({ [engine]: version });
    const modulesKey = serializeSortedModules(modules);

    let bucket = bucketsByModules.get(modulesKey);
    if (!bucket) {
      bucket = { modules, targets: {}, share: 0 };
      bucketsByModules.set(modulesKey, bucket);
    }
    bucket.share += share;

    // The builder must emit syntax supported by the lowest version of each engine in this bucket.
    const floor = bucket.targets[engine];
    if (floor === undefined || compareVersions(version, floor) < 0) bucket.targets[engine] = version;

    let entries = byEngine.get(engine);
    if (!entries) {
      entries = [];
      byEngine.set(engine, entries);
    }
    entries.push({ version, bucket });
  }

  return { bucketsByModules, byEngine };
}

function finalizeEngineIndex(byEngine) {
  for (const [engine, entries] of byEngine) {
    entries.sort((a, b) => compareVersions(a.version, b.version));
    byEngine.set(engine, entries.map(({ version, bucket }) => ({ version, bundleId: bucket.bundleId })));
  }
}

export default function buildBuckets({ targets, listModules, versions, minify, scope, exclude = [], compression = {} }) {
  const { bucketsByModules, byEngine } = groupTargets(targets.list, listModules);
  // An explicit empty range has its own generation but uses the full-range baseline.
  const baselineTargets = targets.range && Object.keys(targets.range).length ? targets.range : null;
  const baseline = { modules: listModules(baselineTargets), targets: baselineTargets };
  baseline.bundleId = toBundleId(baseline, versions, minify);

  const baselineModulesKey = serializeSortedModules(baseline.modules);
  for (const [modulesKey, bucket] of bucketsByModules) {
    // The baseline already covers every declared engine that needs this same set.
    bucket.bundleId = modulesKey === baselineModulesKey ? baseline.bundleId : toBundleId(bucket, versions, minify);
  }

  finalizeEngineIndex(byEngine);

  return {
    generation: toGenerationId({ scope, exclude, targetRange: targets.range, versions, minify, compression }),
    baseline,
    byEngine,
    buckets: bucketsByModules.values().toArray(),
  };
}
