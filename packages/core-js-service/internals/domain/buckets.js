import { createHash } from 'node:crypto';
import { isAnyArrayBuffer } from 'node:util/types';
import { RESOLVABLE_ENGINES, ZSTD_IOS_SINCE } from './resolver.js';
import { compareVersions } from './target.js';

// Bundle IDs are immutable cache keys for generated scripts.
function toBundleId({ modules, targets }, versions, minify) {
  const hash = createHash('sha256');

  hash.update(`core-js ${ versions.coreJS }\n@core-js/compat ${ versions.compat }\n`);
  hash.update(`@core-js/builder ${ versions.builder }\nminify ${ minify }\n`);
  hash.update(`targets ${ canonical(targets) }\n`);
  for (const name of [...modules].sort()) hash.update(`${ name }\n`);

  return hash.digest('hex').slice(0, 16);
}

function toGenerationId({ scope, exclude, targetRange, versions, minify, compression }) {
  const hash = createHash('sha256');

  hash.update(`core-js ${ versions.coreJS }\n@core-js/compat ${ versions.compat }\n`);
  hash.update(`@core-js/builder ${ versions.builder }\nminify ${ minify }\n`);
  // Separate generations built with different bundle ID formats.
  hash.update('bundle-id-format 2\n');
  const scopeNames = [...new Set(scope)].sort();
  // A string that looks like /pattern/ matches a different set of modules than the RegExp.
  const filters = exclude.map(pattern => typeof pattern == 'string' && pattern.startsWith('/')
    ? `exclude-string ${ pattern }`
    : `exclude ${ pattern }`);
  const exclusions = [...new Set(filters)].sort();
  // Keep existing IDs unless a filter contains the line separator itself.
  if (scopeNames.some(name => name.includes('\n')) || exclusions.some(filter => filter.includes('\n'))) {
    hash.update(`filters ${ canonical([scopeNames, exclusions, targetRange]) }\n`);
  } else {
    hash.update(`targets ${ canonical(targetRange) }\n`);
    for (const name of scopeNames) hash.update(`${ name }\n`);
    for (const filter of exclusions) hash.update(`${ filter }\n`);
  }
  // Identity-only generations are independent of the compression options format.
  if (compression.gzip || compression.br) hash.update('compression-options-format 2\n');
  hash.update(`compression ${ canonical(compression) }\n`);

  return hash.digest('hex').slice(0, 16);
}

function canonical(value) {
  return JSON.stringify(normalizeHashInput(value ?? null));
}

function normalizeHashInput(value, key) {
  if (!value || typeof value != 'object') return value;
  if (key === 'dictionary') {
    // Workers clone Buffer as Uint8Array. Hash the dictionary's visible bytes in either planner.
    if (ArrayBuffer.isView(value)) return Buffer.from(value.buffer, value.byteOffset, value.byteLength).toString('base64');
    if (isAnyArrayBuffer(value)) return Buffer.from(value).toString('base64');
  }
  if (Array.isArray(value)) return value.map(entry => normalizeHashInput(entry));
  return Object.fromEntries(Object.keys(value).sort().map(name => [name, normalizeHashInput(value[name], name)]));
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

    // Keep compilation targets and IDs of shared bundles stable, but index only possible visitors.
    if (!RESOLVABLE_ENGINES.has(engine)) continue;

    let entries = byEngine.get(engine);
    if (!entries) {
      entries = [];
      byEngine.set(engine, entries);
    }
    entries.push({ version, bucket });
  }

  return { bucketsByModules, byEngine };
}

// A desktop Safari request can come from an iPad. The combined set can be
// missing when the declared Safari range starts above the iOS floor.
function addSafariFallbacks(entries, baseline, bucketsByModules, listModules) {
  const versions = [ZSTD_IOS_SINCE];
  for (const { version } of entries) {
    if (compareVersions(version, ZSTD_IOS_SINCE) > 0) versions.push(version);
  }
  const available = new Set(baseline.modules);
  for (const safari of versions) {
    const targets = { safari, ios: ZSTD_IOS_SINCE };
    const modules = listModules(targets);
    if (modules.length >= available.size || modules.some(name => !available.has(name))) continue;
    const key = serializeSortedModules(modules);
    const existing = bucketsByModules.get(key);
    if (existing && Object.keys(existing.targets).some(engine => RESOLVABLE_ENGINES.has(engine))) continue;
    bucketsByModules.set(key, { modules, targets, share: 0 });
  }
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

  if (targets.range?.safari || targets.range?.ios) {
    addSafariFallbacks(byEngine.get('safari') ?? [], baseline, bucketsByModules, listModules);
  }

  const baselineModulesKey = serializeSortedModules(baseline.modules);
  const buckets = [];
  for (const [modulesKey, bucket] of bucketsByModules) {
    const indexed = Object.keys(bucket.targets).some(engine => byEngine.has(engine));
    if (!indexed) continue;
    bucket.bundleId = modulesKey === baselineModulesKey ? baseline.bundleId : toBundleId(bucket, versions, minify);
    buckets.push(bucket);
  }

  finalizeEngineIndex(byEngine);

  return {
    generation: toGenerationId({ scope, exclude, targetRange: targets.range, versions, minify, compression }),
    baseline,
    byEngine,
    buckets,
  };
}
