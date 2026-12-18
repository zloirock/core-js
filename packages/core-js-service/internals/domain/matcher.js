import { semver } from '@core-js/compat/helpers';
import { isChromiumWebViewVersion, nearestNotAbove } from './target.js';

// Nearest-threshold lookup relies on compat data recording where support becomes stable.
export default function createMatcher(plan) {
  // Parse thresholds once per plan and reuse them for request matching.
  const byEngine = new Map();
  for (const [engine, entries] of plan.byEngine) {
    byEngine.set(engine, entries.map(({ version, bundleId }) => ({ version: semver(version), bundleId })));
  }

  const modulesOf = new Map(plan.buckets.map(bucket => [bucket.bundleId, new Set(bucket.modules)]));
  const covered = new Map();

  modulesOf.set(plan.baseline.bundleId, new Set(plan.baseline.modules));

  function bundleFor(target) {
    let entries = byEngine.get(target.engine);
    if (!entries && target.engine === 'android' && isChromiumWebViewVersion(target.version)) {
      entries = byEngine.get('chrome-android');
    }

    if (!entries) return plan.baseline.bundleId;

    const nearest = nearestNotAbove(entries, target.version, entry => entry.version);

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

    const primary = bundleFor(target);
    if (target.alternate === undefined) return primary;

    const alternate = bundleFor(target.alternate);
    return alternate === primary ? primary : coveringBundle(primary, alternate);
  };
}
