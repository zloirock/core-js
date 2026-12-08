import { resolve } from 'node:path';
import browserslist from 'browserslist';
import { compare } from './helpers.js';
import external from './external.json' with { type: 'json' };

const { entries, fromEntries, hasOwn } = Object;
const { isArray } = Array;

const aliases = new Map([
  ['and_chr', 'chrome-android'],
  ['and_ff', 'firefox-android'],
  ['ie_mob', 'ie'],
  ['ios_saf', 'ios'],
  ['oculus', 'quest'],
  ['op_mob', 'opera-android'],
  ['opera_mobile', 'opera-android'],
  ['react', 'react-native'],
  ['reactnative', 'react-native'],
  ['ya_android', 'yandex-android'],
]);

const validTargets = new Set([
  'android',
  'bun',
  'chrome',
  'chrome-android',
  'cloudflare',
  'deno',
  'edge',
  'electron',
  'firefox',
  'firefox-android',
  'gas',
  'hermes',
  'ie',
  'ios',
  'ladybird',
  'node',
  'opera',
  'opera-android',
  'quest',
  'react-native',
  'rhino',
  'safari',
  'samsung',
  'yandex-android',
]);

function toLowerKeys(object) {
  return fromEntries(entries(object).map(([key, value]) => [key.toLowerCase(), value]));
}

// sentinel for "latest version" - higher than any real engine version, so no polyfills are injected
const LATEST_SENTINEL = '999999999';
// non-numeric per-engine values that mean "latest" (e.g., Safari Technology Preview, generic latest)
const LATEST_KEYWORDS = new Set(['tp', 'latest']);

function normalizeVersion(engine, version) {
  const str = String(version);
  if (LATEST_KEYWORDS.has(str.toLowerCase())) return LATEST_SENTINEL;
  if (!/\d/.test(str)) {
    throw new RangeError(
      `Invalid version "${ str }" for "${ engine }": expected a numeric version. `
      + 'Use a browserslist query string (e.g., "last 2 safari versions") for non-numeric values.',
    );
  }
  return str;
}

export default function (targets, options = {}) {
  if (typeof targets != 'object' || isArray(targets)) targets = { browsers: targets };
  const {
    configPath = options.configPath,
    ignoreBrowserslistConfig = options.ignoreBrowserslistConfig,
    browserslistEnv,
    ...targetsWithoutConfig
  } = targets;
  const { browsers, esmodules, node, ...rest } = toLowerKeys(targetsWithoutConfig);

  const hasNode = node || node === 0;
  const list = entries(rest);

  const normalizedESModules = esmodules === 'intersect' ? 'intersect' : !!esmodules;

  if ((browsers || browsers === '') && normalizedESModules !== true) {
    if (typeof browsers == 'string' || isArray(browsers)) {
      const path = configPath ? resolve(configPath) : undefined;
      const resolved = browserslist(browsers, { path, env: browserslistEnv, mobileToDesktop: true });
      list.push(...resolved.map(it => it.split(' ')));
    } else {
      list.push(...entries(toLowerKeys(browsers)));
    }
  } else if (!list.length && !hasNode && !normalizedESModules && !ignoreBrowserslistConfig) {
    // Without explicit targets, use Browserslist only when configured.
    const path = resolve(configPath || '.');
    if (process.env.BROWSERSLIST || process.env.BROWSERSLIST_CONFIG || browserslist.findConfig(path)) {
      list.push(...browserslist(undefined, { path, env: browserslistEnv, mobileToDesktop: true }).map(it => it.split(' ')));
    }
  }

  if (normalizedESModules === true) {
    list.push(...entries(external.modules));
  }

  if (hasNode) {
    list.push(['node', node === 'current' ? process.versions.node : node]);
  }

  // resolve aliases -> drop untracked engines -> normalize versions
  const normalized = list.map(([engine, version]) => {
    if (hasOwn(browserslist.aliases, engine)) engine = browserslist.aliases[engine];
    if (aliases.has(engine)) engine = aliases.get(engine);
    return [engine, version];
  }).filter(([engine]) => validTargets.has(engine))
    .map(([engine, version]) => [engine, normalizeVersion(engine, version)])
    .sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);

  const reduced = new Map();

  for (const [engine, version] of normalized) {
    if (!reduced.has(engine) || compare(version, '<=', reduced.get(engine))) {
      reduced.set(engine, version);
    }
  }

  if (normalizedESModules === 'intersect') {
    const modulesData = external.modules;
    for (const [engine, version] of reduced) {
      if (hasOwn(modulesData, engine)) {
        if (compare(modulesData[engine], '>', version)) {
          reduced.set(engine, modulesData[engine]);
        }
      } else {
        reduced.delete(engine);
      }
    }
  }

  return reduced;
}
