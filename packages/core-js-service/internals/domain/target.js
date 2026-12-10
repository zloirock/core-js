import targetsParser from '@core-js/compat/targets-parser';
import { compare, semver } from '@core-js/compat/helpers';

// Reserved target keys used by compat to configure target resolution.
export const CONFIGURATION = new Set(['browsers', 'browserslistEnv', 'configPath', 'esmodules', 'ignoreBrowserslistConfig']);

const CONFIGURATION_LOWERCASED = new Set([...CONFIGURATION].map(key => key.toLowerCase()));

const engineNames = new Map();

// Resolve aliases with the same parser used for declared targets.
export function canonicalEngine(name) {
  const lowercaseName = String(name).toLowerCase();

  if (!engineNames.has(lowercaseName)) {
    let resolved = null;

    if (!CONFIGURATION_LOWERCASED.has(lowercaseName)) try {
      const parsed = targetsParser({ [lowercaseName]: '1' });
      if (parsed.size === 1) [resolved] = parsed.keys();
    } catch { /* A rejected name remains unresolved. */ }

    engineNames.set(lowercaseName, resolved);
  }

  return engineNames.get(lowercaseName);
}

// Android WebView compat versions follow Chromium starting at 37. Older rows use Android OS versions.
export function isChromiumWebViewVersion(version) {
  return Number.parseInt(version, 10) >= 37;
}

export function toTarget(engine, version) {
  const name = canonicalEngine(engine);

  if (name === null) return null;

  const text = String(version);

  // Matching requires a numeric prefix even though compat accepts `tp` and `latest`.
  return /^\d/.test(text) ? { engine: name, version: text } : null;
}

// Find the last entry at or below the requested version in a sorted list.
export function nearestNotAbove(sorted, version, versionOf = it => it) {
  // An empty list can return before parsing the version.
  if (!sorted.length) return null;

  const bound = semver(version);
  let low = 0;
  let high = sorted.length - 1;
  let found = null;

  while (low <= high) {
    const middle = (low + high) >> 1;

    if (compare(versionOf(sorted[middle]), '<=', bound)) {
      found = sorted[middle];
      low = middle + 1;
    } else high = middle - 1;
  }

  return found;
}

// Compare semver components so `26.10` sorts after `26.2`.
export function compareVersions(a, b) {
  const left = semver(a);
  const right = semver(b);

  if (compare(left, '<', right)) return -1;
  return compare(left, '>', right) ? 1 : 0;
}
