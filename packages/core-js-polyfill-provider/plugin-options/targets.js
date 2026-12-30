// browserslist / targets resolution + the `shouldInjectPolyfill` predicate built from
// resolved targets + user `include` / `exclude` lists. also exposes `getUnsupportedTargets`
// / `formatTargets` helpers consumed by the debug-output factory
import compatData from '@core-js/compat/data' with { type: 'json' };
import targetsParser from '@core-js/compat/targets-parser';
import { compare, patternToRegExp, safeStringify } from '@core-js/compat/helpers';
import { safeErrorMessage } from '../helpers/pattern-matching.js';
import { wrapWithCause } from '../helpers/error-tag.js';

const { hasOwn, entries, fromEntries } = Object;

// Follow preset-env's precedence: any local target or lookup option replaces Babel's
// targets. Its own result is already resolved, so never look up a config a second time.
// With no configured engines, null makes every used feature eligible for injection.
export function resolveTargets({ targets, configPath, ignoreBrowserslistConfig, browserslistEnv, getBabelTargets }) {
  try {
    const inherit = !targets && !configPath && !browserslistEnv && !ignoreBrowserslistConfig && typeof getBabelTargets === 'function';
    const input = inherit ? getBabelTargets() : targets;
    const query = typeof input === 'string' || Array.isArray(input) ? { browsers: input } : { ...input };
    // A lone `intersect` needs a query to narrow. Explicit engines must never fall back to a config.
    const implicit = entries(query).every(([key, value]) => value
      ? value === 'intersect' && /^esmodules$/i.test(key) && !ignoreBrowserslistConfig
      : /^(?:browsers|esmodules)$/i.test(key));
    const skipLookup = inherit || !implicit || ignoreBrowserslistConfig;
    const parsed = targetsParser({ ...query, configPath, browserslistEnv, ignoreBrowserslistConfig: skipLookup });
    if (parsed.size) return parsed;
    if (implicit) return null;

    const label = inherit ? 'the babel targets' : '`targets`';
    throw new TypeError(`${ label } resolved to no engine \`@core-js/compat\` knows (received ${ safeStringify(input) }); name supported engines, or drop the option to use the browserslist config`);
  } catch (error) {
    throw wrapWithCause(`failed to resolve targets: ${ safeErrorMessage(error) }`, error);
  }
}

// the module's compat row, read as an OWN property: `compatData` is a JSON object that inherits
// from `Object.prototype`, so a bare bracket read answers with an inherited function for a module
// spelled like one of its keys. the rest of this file reads such lookups through `hasOwn` already
function moduleRequirements(moduleName) {
  return hasOwn(compatData, moduleName) ? compatData[moduleName] : undefined;
}

// does `engine@version` still need the polyfill whose compat row is `requirements`? one rule, two
// consumers: the injection decision (short-circuiting) and the debug attribution (accumulating)
function engineNeedsPolyfill(requirements, engine, version) {
  return !hasOwn(requirements, engine) || compare(version, '<', requirements[engine]);
}

// the targets' own answer, with no include, exclude or user callback in it: does SOME target still
// need `mod`? `null` targets (no browserslist config, or an ignored one) need everything. the helper
// entries ask this one (`isEntryNeeded`): a user filter may drop a helper's modules, never its emit
export function buildTargetsNeedPolyfill(parsedTargets) {
  return function targetsNeedPolyfill(mod) {
    if (!parsedTargets) return true;
    const requirements = moduleRequirements(mod);
    if (!requirements) return true;
    // short-circuits on the first engine that needs it; the debug side accumulates every one.
    // the per-engine rule itself is `engineNeedsPolyfill`, so the injection DECISION and its
    // debug ATTRIBUTION cannot answer differently
    for (const [engine, ver] of parsedTargets) {
      if (engineNeedsPolyfill(requirements, engine, ver)) return true;
    }
    return false;
  };
}

// filter precedence convention: `exclude` wins over `include` over targets-default. mirrors
// `isEntryNeeded` in `polyfill-provider/index.js` for entry-level filtering. flipping one
// without the other would desync - change both sites in lockstep
export function buildShouldInjectPolyfill({ include, exclude, parsedTargets, userCallback }) {
  // the lists arrive validated (`validatePatternList`): arrays of patterns, or absent. no second
  // policy on their form here - a scalar that reaches this layer is a caller bug, not a list
  function matchers(patterns) {
    if (!patterns) return null;
    return patterns.map(p => {
      const re = patternToRegExp(p);
      return re ? mod => re.test(mod) : () => false;
    });
  }

  const includeMatchers = matchers(include);
  const excludeMatchers = matchers(exclude);
  const targetsNeedPolyfill = buildTargetsNeedPolyfill(parsedTargets);

  function defaultShouldInject(mod) {
    if (excludeMatchers?.some(m => m(mod))) return false;
    if (includeMatchers?.some(m => m(mod))) return true;
    return targetsNeedPolyfill(mod);
  }

  // no cache at THIS layer - each call forwards to userCallback. note: createPolyfillContext
  // still caches per entry path in `modulesForEntryCache` / `isEntryNeededCache`, so a user
  // callback that returns different answers for the same module across transform invocations
  // only takes effect on the first call per entry. build-level (stateless) callbacks work as
  // expected; per-file thread-local callbacks must remember that contract
  const hasUserCallback = typeof userCallback === 'function';
  return mod => {
    const base = defaultShouldInject(mod);
    if (!hasUserCallback) return base;
    try {
      return userCallback(mod, base);
    } catch (error) {
      // `safeErrorMessage` guards both `.message` access and `String(error)` against adversarial
      // Proxy traps; `wrapWithCause` owns the fresh-Error + non-enumerable `cause` contract
      throw wrapWithCause(`shouldInjectPolyfill(${ JSON.stringify(mod) }) threw: ${ safeErrorMessage(error) }`, error);
    }
  };
}

// the resolved targets Map as a plain `{ engine: "version" }` object - the ONE projection the two
// debug surfaces below share (a whole-map dump and the per-module unsupported subset)
export function targetsToObject(parsedTargets) {
  return fromEntries([...parsedTargets].map(([engine, version]) => [engine, String(version)]));
}

// targets that fail the polyfill's compat requirements - used by debug output to surface
// "this engine version is what triggered injection". empty object means no engine
// triggered the polyfill (probably injected via `include` override)
export function getUnsupportedTargets(moduleName, parsedTargets) {
  if (!parsedTargets) return {};
  const requirements = moduleRequirements(moduleName);
  if (!requirements) return targetsToObject(parsedTargets);
  const unsupported = {};
  for (const [engine, version] of parsedTargets) {
    if (engineNeedsPolyfill(requirements, engine, version)) unsupported[engine] = String(version);
  }
  return unsupported;
}

// `{ "ie": "11", "chrome": "60" }` -> `{ "ie":"11", "chrome":"60" }`. `JSON.stringify` defaults
// to `\n`-separated multi-line for non-empty objects with `null, 2` formatting; this single-line
// shape keeps the debug output compact when there are only one-two engines reporting
export function formatTargets(obj) {
  const pairs = entries(obj);
  if (!pairs.length) return '{}';
  return `{ ${ pairs.map(([k, v]) => `${ JSON.stringify(k) }:${ JSON.stringify(v) }`).join(', ') } }`;
}
