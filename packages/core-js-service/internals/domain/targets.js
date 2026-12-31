import targetsParser from '@core-js/compat/targets-parser';
import { RESERVED_TARGET_KEYS, canonicalEngine, compareVersions, nearestNotAbove } from './target.js';

// Exclude non-browser targets from visitor-specific plans.
const SERVER_ENGINES = new Set(['bun', 'cloudflare', 'deno', 'gas', 'hermes', 'node', 'react-native', 'rhino']);

// Module requirements change at compat thresholds, so one entry covers the interval to the next.
function collectThresholds(data) {
  const thresholds = new Map();

  for (const engines of Object.values(data)) {
    for (const [engine, version] of Object.entries(engines)) {
      // Electron contributes to the declared baseline but identifies as Chromium on requests.
      if (SERVER_ENGINES.has(engine) || engine === 'electron') continue;
      let versions = thresholds.get(engine);
      if (!versions) thresholds.set(engine, versions = new Set());
      versions.add(version);
    }
  }

  for (const [engine, versions] of thresholds) {
    // Prefer 10.0 over 10 regardless of the order of modules in compat data.
    const sorted = [...versions].sort((a, b) => compareVersions(a, b) || b.length - a.length);
    thresholds.set(engine, sorted.filter((version, index) => !index || compareVersions(sorted[index - 1], version)));
  }
  return thresholds;
}

function targetKeys(value) {
  if (value === null || typeof value != 'object' || Array.isArray(value)) return [];
  return Object.keys(value);
}

function warnUnknownEngine(engine, warn) {
  if (canonicalEngine(engine) === null) {
    warn(`targets:unknown:${ engine }`, `\`${ engine }\` is not an engine \`@core-js/compat\` knows, `
      + 'it was dropped from the declared targets');
  }
}

export function resolveBrowserRange(declaredTargets, warn) {
  if (declaredTargets === null) return null;
  const floors = targetsParser(declaredTargets);
  const explicitTargets = { ignoreBrowserslistConfig: true };
  let browsers;
  let esmodules;

  for (const key of targetKeys(declaredTargets)) {
    const lowercaseKey = key.toLowerCase();
    if (lowercaseKey === 'browsers') browsers = declaredTargets[key];
    else if (lowercaseKey === 'esmodules') esmodules = declaredTargets[key];
    else if (!RESERVED_TARGET_KEYS.includes(key)) {
      warnUnknownEngine(key, warn);
      explicitTargets[key] = declaredTargets[key];
    }
  }

  if (!esmodules || esmodules === 'intersect') {
    for (const engine of targetKeys(browsers)) warnUnknownEngine(engine, warn);
  }

  // Intersection can drop explicit servers. Check the original targets without loading project defaults.
  if (esmodules === 'intersect') {
    explicitTargets.browsers = browsers;
    explicitTargets.configPath = declaredTargets.configPath;
    explicitTargets.browserslistEnv = declaredTargets.browserslistEnv;
  }
  const explicit = esmodules ? targetsParser(explicitTargets) : floors;

  for (const engine of explicit.keys()) {
    if (SERVER_ENGINES.has(engine)) {
      warn(`targets:server:${ engine }`, `\`${ engine }\` cannot be the visitor, `
        + 'it was dropped from the declared targets');
    }
  }

  return Object.fromEntries([...floors].filter(([engine]) => !SERVER_ENGINES.has(engine)));
}

// Use the matcher's nearest-threshold rule to assign traffic shares.
function foldShares(versions, traffic) {
  const shares = new Map(versions.map(version => [version, 0]));

  for (const [version, share] of traffic) {
    const nearest = nearestNotAbove(versions, version);

    if (nearest !== null) shares.set(nearest, shares.get(nearest) + share);
  }

  return shares;
}

export default function collectTargets({ data, declaredTargets = null, shares = null, warn }) {
  const thresholds = collectThresholds(data);
  const range = resolveBrowserRange(declaredTargets, warn);
  const list = [];

  for (let [engine, versions] of thresholds) {
    if (range !== null) {
      if (!Object.hasOwn(range, engine)) continue;
      const floor = range[engine];
      versions = [floor, ...versions.filter(version => compareVersions(version, floor) > 0)];
    }

    const folded = shares === null ? null : foldShares(versions, shares(engine));

    for (const version of versions) {
      list.push({ engine, version, share: folded?.get(version) ?? 0 });
    }
  }

  if (range !== null && !Object.keys(range).length) {
    warn('targets:empty', 'the declared targets name no engine that can be a visitor, so no bundle is '
      + 'built per browser and every visitor gets the baseline');
  }

  return { range, list };
}
