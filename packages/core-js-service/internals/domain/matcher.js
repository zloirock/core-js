import { compare, semver } from '@core-js/compat/helpers';
import { RESOLVABLE_ENGINES } from './resolver.js';
import { compareVersions, isChromiumWebViewVersion, nearestNotAbove } from './target.js';

// A bucket compiled for a different engine can contain modern syntax.
function syntaxFloor(syntax, engine) {
  let minimum = null;
  for (const feature of syntax) {
    const threshold = feature[engine];
    if (threshold === undefined) return null;
    const version = semver(threshold);
    if (minimum === null || compare(version, '>', minimum)) minimum = version;
  }
  return minimum;
}

// A visitor must support every omitted module natively. The latest such threshold
// sets the floor, even for modules absent from the application's baseline.
function buildFallbackFloors(candidates, modulesOf, { listModules, data, external }) {
  const floors = new Map();
  const scope = listModules(null);
  const syntax = Object.values(external);

  for (const engine of RESOLVABLE_ENGINES) {
    const minimum = syntaxFloor(syntax, engine);
    if (minimum === null) continue;

    const required = [];
    const thresholds = [];
    for (const name of scope) {
      const threshold = data[name]?.[engine];
      if (threshold === undefined) required.push(name);
      else {
        const version = semver(threshold);
        if (compare(version, '>', minimum)) thresholds.push({ name, version });
      }
    }
    thresholds.sort((a, b) => compareVersions(b.version, a.version));

    floors.set(engine, candidates.map(({ bundleId }) => {
      const modules = modulesOf.get(bundleId);
      if (required.some(name => !modules.has(name))) return null;
      return thresholds.find(({ name }) => !modules.has(name))?.version ?? minimum;
    }));
  }

  return floors;
}

// Nearest-threshold lookup relies on compat data recording where support becomes stable.
export default function createMatcher(plan, compat) {
  // Parse thresholds once per plan and reuse them for request matching.
  const byEngine = new Map();
  for (const [engine, entries] of plan.byEngine) {
    byEngine.set(engine, entries.map(({ version, bundleId }) => ({ version: semver(version), bundleId })));
  }

  const modulesOf = new Map(plan.buckets.map(bucket => [bucket.bundleId, new Set(bucket.modules)]));
  const covered = new Map();

  modulesOf.set(plan.baseline.bundleId, new Set(plan.baseline.modules));

  const candidates = plan.buckets.filter(bucket => bucket.modules.length < plan.baseline.modules.length);
  candidates.sort((a, b) => a.modules.length - b.modules.length
    || (a.bundleId < b.bundleId ? -1 : a.bundleId > b.bundleId ? 1 : 0));
  const floors = compat && candidates.length ? buildFallbackFloors(candidates, modulesOf, compat) : null;

  function fallback(target, version, alternateVersion) {
    const { alternate } = target;
    const primaryFloors = floors.get(target.engine);
    const alternateFloors = alternate && floors.get(alternate.engine);
    if (!primaryFloors || (alternate && !alternateFloors)) return plan.baseline.bundleId;

    for (let i = 0; i < candidates.length; i++) {
      if (!primaryFloors[i] || compare(version, '<', primaryFloors[i])) continue;
      if (alternateFloors && (!alternateFloors[i] || compare(alternateVersion, '<', alternateFloors[i]))) continue;
      return candidates[i].bundleId;
    }
    return plan.baseline.bundleId;
  }

  function bundleFor(target, version) {
    let entries = byEngine.get(target.engine);
    if (!entries && target.engine === 'android' && isChromiumWebViewVersion(version)) {
      entries = byEngine.get('chrome-android');
    }

    if (!entries) return plan.baseline.bundleId;

    const nearest = nearestNotAbove(entries, version, entry => entry.version);

    return nearest === null ? plan.baseline.bundleId : nearest.bundleId;
  }

  // Cache the coverage decision for each bundle pair.
  function coveringBundle(first, second) {
    const key = `${ first } ${ second }`;
    let answer = covered.get(key);

    if (answer === undefined) {
      const firstModules = modulesOf.get(first);
      const secondModules = modulesOf.get(second);

      answer = firstModules.isSupersetOf(secondModules) ? first
        : secondModules.isSupersetOf(firstModules) ? second
        : plan.baseline.bundleId;

      covered.set(key, answer);
    }

    return answer;
  }

  return function match(target) {
    if (target === null) return plan.baseline.bundleId;

    const version = semver(target.version);
    const alternateVersion = target.alternate && semver(target.alternate.version);
    const primary = bundleFor(target, version);
    const alternate = target.alternate ? bundleFor(target.alternate, alternateVersion) : primary;
    const selected = alternate === primary ? primary : coveringBundle(primary, alternate);
    return floors && selected === plan.baseline.bundleId ? fallback(target, version, alternateVersion) : selected;
  };
}
