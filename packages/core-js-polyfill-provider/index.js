import entries from '@core-js/compat/entries' with { type: 'json' };
import builtInDefinitions from '@core-js/compat/built-in-definitions' with { type: 'json' };
import { normalizeCoreJSVersion } from '@core-js/compat/helpers';
import getEntriesListForTargetVersion from '@core-js/compat/get-entries-list-for-target-version';
import getModulesListForTargetVersion from '@core-js/compat/get-modules-list-for-target-version';
import { HELPER_CANON_ENTRIES } from './detect-usage/globals.js';
import { POSSIBLE_GLOBAL_OBJECTS } from './helpers/ast-patterns.js';
import { brand, wrapWithCause } from './helpers/error-tag.js';
import { isEntryPattern, isModulePattern, patternToRegExp, safeErrorMessage, validatePatternList } from './helpers/pattern-matching.js';
import { canonicalisePackage, isAssetImport, normalizeImportSource, resolveImportPath } from './helpers/path-normalize.js';
import { VALID_MODES, expectEnum, validatePackageShape } from './plugin-options/validate.js';

const { hasOwn } = Object;
const { globals, statics, instance } = builtInDefinitions;

// the built-in definitions are the one table every question in this module reads, so the meta
// resolver reads them where they are: the static own-key test is `hasOwnStaticDefinition` below,
// spelled once for the resolver and its callers alike
export function resolve(meta) {
  if (meta.kind === 'global') {
    if (!hasOwn(globals, meta.name)) return undefined;
    return { kind: 'global', desc: globals[meta.name], name: meta.name };
  }
  if (meta.kind === 'property' || meta.kind === 'in') {
    const { placement, object, key } = meta;
    if (placement === 'static' && POSSIBLE_GLOBAL_OBJECTS.has(object) && hasOwn(globals, key)) {
      return { kind: 'global', desc: globals[key], name: key };
    }
    if (placement === 'static' && hasOwnStaticDefinition(object, key)) {
      return { kind: 'static', desc: statics[object][key], name: `${ object }$${ key }` };
    }
    // a `key in <namespace>` membership test with a STATIC-placement receiver is true ONLY for
    // the receiver's own statics/globals, resolved just above. instance (prototype) methods are
    // never own properties of the constructor/global, so a static-receiver `in` must NOT fall
    // through to the placement-agnostic instance map: that resolves `'flat' in Array` to the
    // `Array.prototype.flat` desc and folds the `in` to a wrong `true` (native: false). an
    // INSTANCE presence probe (`'flat' in []` - the prototype-placement carrier) DOES consult
    // it: usage-global injects so the probe yields native parity, and usage-pure noops on the
    // null-object meta before its fold. a member ACCESS (`kind: 'property'`, e.g. `Array.name`)
    // is different - the receiver-type narrowing in `enhanceMeta` keeps genuinely-present
    // Function.prototype members and drops prototype-only ones
    if (meta.kind === 'in' && meta.placement !== 'prototype') return undefined;
    // an exhaustively-enumerated receiver alias with no instance-capable value (the union
    // choke's verdict): its static rows carry the injection - the placement-agnostic
    // instance fallback would fabricate variants the receiver provably never dispatches
    // (`let O = null; O ||= Object; 'entries' in O` pulled es.array.entries + web.dom-*)
    if (meta.receiverInstanceFree) return undefined;
    if (!hasOwn(instance, key)) return undefined;
    const desc = instance[key];
    if (desc) return { kind: 'instance', desc, name: key };
  }
  return undefined;
}

// canonical key for include/exclude lookup: strip mode prefix and instance/prototype segment
// `actual/array/instance/at`, `array/instance/at`, `array/prototype/at` -> `array/at`
const MODE_PREFIX = /^(?:actual|es|full|stable)\//;
function normalizeEntryPath(entry) {
  return entry
    .replace(MODE_PREFIX, '')
    .replaceAll('/instance/', '/')
    .replaceAll('/prototype/', '/');
}

// the lists arrive validated (`validatePatternList`): arrays of patterns, or absent
function collectEntryPaths(patterns) {
  const result = new Set();
  if (patterns) for (const pattern of patterns) {
    if (isEntryPattern(pattern)) result.add(normalizeEntryPath(pattern));
  }
  return result;
}

// Only a package specifier names an entry. A leading './' identifies a file in the author's project.
function normalizeImportPath(path) {
  if (typeof path != 'string' || isAssetImport(path)) return null;
  // accept `.js`, `.mjs`, `.cjs` - `import 'core-js/actual/array/at.mjs'` should resolve like `.js`
  return normalizeImportSource(path).replace(/(?:\/(?:index)?)?(?:\.[cm]?js)?$/i, '');
}

function patternMatches(pattern, modules) {
  const re = patternToRegExp(pattern);
  if (!re) return false;
  for (const m of modules) if (re.test(m)) return true;
  return false;
}

function formatError(message, patterns) {
  return `  - ${ message }:\n${ patterns.map(p => `    ${ p }\n`).join('') }`;
}

// `entriesAtMode`: the entries the configured layer ships, in the canonical include/exclude spelling
function validateIncludeExclude({ include, exclude, modules, method, mode, entriesAtMode }) {
  validatePatternList('include', include);
  validatePatternList('exclude', exclude);
  if (!include && !exclude) return;
  const errors = [];
  // single pass per list: split malformed regex strings away so later checks don't
  // re-report them as "didn't match any polyfill" / "entry-path only with usage-pure"
  const cleaned = { include: null, exclude: null };
  for (const [label, patterns] of [['include', include], ['exclude', exclude]]) {
    if (!patterns?.length) continue;
    const malformed = [];
    const clean = [];
    for (const p of patterns) {
      if (typeof p === 'string' && !patternToRegExp(p)) malformed.push(p);
      else clean.push(p);
    }
    if (malformed.length) errors.push(formatError(`The following "${ label }" patterns are not valid regex source`, malformed));
    cleaned[label] = clean;
    const unusedModules = clean.filter(isModulePattern).filter(p => !patternMatches(p, modules));
    if (unusedModules.length) errors.push(formatError(`The following "${ label }" patterns didn't match any polyfill`, unusedModules));
    const $entries = clean.filter(isEntryPattern);
    // entry-path include/exclude only makes sense for the pure variant where the entry IS
    // the import unit; in global modes a single entry would force-inject hundreds of modules
    if ($entries.length && method !== 'usage-pure') {
      errors.push(formatError(`Entry-path patterns in "${ label }" are only allowed with method: 'usage-pure'`, $entries));
    } else {
      // an included entry is imported from the configured layer, so it has to exist THERE: a
      // proposal the `full` layer alone carries would be imported from a file `actual` does not
      // ship, and the bundler fails to resolve it. an excluded one absent there is a no-op, which
      // the module patterns already report as "matched nothing"
      const unavailable = $entries.filter(p => !entriesAtMode.has(normalizeEntryPath(p)));
      if (unavailable.length) errors.push(formatError(`The following "${ label }" entry paths are not available at mode: '${ mode }'`, unavailable));
    }
  }
  // duplicate detection across include/exclude covers both module and entry patterns -
  // checking only modules would let `include: ['array/from']` + `exclude: ['array/from']`
  // silently let exclude win; entry duplicates get the same "matched by both" error
  if (cleaned.include?.length && cleaned.exclude?.length) {
    const duplicates = cleaned.include.filter(p => {
      if (p instanceof RegExp) return cleaned.exclude.some(e => e instanceof RegExp && e.source === p.source && e.flags === p.flags);
      return cleaned.exclude.includes(p);
    });
    if (duplicates.length) {
      errors.push(formatError('The following polyfills were matched both by "include" and "exclude" patterns', duplicates));
    }
  }
  if (errors.length) throw new Error(brand(`error while validating provider options:\n${ errors.join('') }`));
}

// options assumed already validated by `initPluginOptions` in plugin-options.js;
// for direct callers without `initPluginOptions`, the first hard type check will surface a bug
// `targetsNeedPolyfill`: the targets' own verdict with no user filter in it (`buildTargetsNeedPolyfill`),
// which the helper entries are decided by; a direct caller without one needs everything
export function createPolyfillContext({
  method,
  mode,
  version,
  package: pkg,
  additionalPackages,
  include,
  exclude,
  shouldInjectPolyfill = () => true,
  targetsNeedPolyfill = () => true,
}) {
  // explicit `null` (common in conditional config spreads) skips destructuring defaults -
  // every nullable Options field must use `??=` to mirror the convention "null = same as
  // absent" advertised in `index.d.ts` (`version?: string | null` / `mode?: Mode | null` / ...)
  // eslint-disable-next-line unicorn/prefer-default-parameters -- null also selects the default mode
  mode ??= 'actual';
  // the published surface: a caller bypassing `initPluginOptions` gets the validator's verdict on
  // a layer that ships nothing, not a context that quietly answers "no polyfill" to every question
  expectEnum('mode', VALID_MODES, mode);
  version ??= 'node_modules';

  const includeEntries = method === 'usage-pure' ? collectEntryPaths(include) : new Set();
  const excludeEntries = method === 'usage-pure' ? collectEntryPaths(exclude) : new Set();

  pkg ??= method === 'usage-pure' ? '@core-js/pure' : 'core-js';
  // defensive: third-party callers that bypass `initPluginOptions` may pass `pkg === ''` /
  // `'/'` / non-string. without this guard `''.toLowerCase()` succeeds, the canonicaliser
  // returns `''`, and downstream `getCoreJSEntry` would treat absolute paths as core-js
  // entries (`'/foo/bar'.startsWith('/' === pkg + '/')` false-positive). shares
  // `validatePackageShape` with `validateOptions` so direct callers get the identical
  // per-index label + `formatReceived` diagnostic instead of a divergent error wording
  validatePackageShape(pkg, additionalPackages);
  // Version lookup and import emission use the same configured package spelling and root.
  pkg = canonicalisePackage(pkg);

  // the compat normaliser raises its own diagnostics for a version it cannot use (no minor
  // component, a foreign major, no configured package in the project's `package.json`): user-facing, so they
  // leave branded like every other option verdict
  try {
    version = normalizeCoreJSVersion(version, { package: pkg, resolve: () => resolveImportPath(pkg, 'package.json', true) });
  } catch (error) {
    throw wrapWithCause(`invalid \`version\` option: ${ safeErrorMessage(error) }`, error);
  }

  // dedup: users sometimes list the main `pkg` inside `additionalPackages` or repeat an alias.
  // Set preserves first-match order - hot-loop in `getCoreJSEntry` hits main pkg first
  const packages = [...new Set([pkg, ...additionalPackages ?? []]
    .map(p => canonicalisePackage(p.toLowerCase())))];
  const entriesSetForTargetVersion = new Set(getEntriesListForTargetVersion(version));
  const modulesSetForTargetVersion = new Set(getModulesListForTargetVersion(version));
  const modulesForEntryCache = new Map();

  const entriesAtMode = new Set();
  for (const key of entriesSetForTargetVersion) {
    if (key.startsWith(`${ mode }/`)) entriesAtMode.add(normalizeEntryPath(key));
  }

  // semantic check (do patterns match any known module for the target version, do entry paths
  // exist at the configured mode?) runs in createPolyfillContext rather than initPluginOptions
  // because both sets are version-derived and not available at options-parsing time.
  // `buildShouldInjectPolyfill` already ran in initPluginOptions but returns a lazy fn - no
  // observable behavior depends on this order, so the split is acceptable
  validateIncludeExclude({ include, exclude, modules: modulesSetForTargetVersion, method, mode, entriesAtMode });

  function resolveModule(mod) {
    if (modulesSetForTargetVersion.has(mod)) return mod;
    if (mod.startsWith('es.')) {
      const esnext = `esnext.${ mod.slice(3) }`;
      if (modulesSetForTargetVersion.has(esnext)) return esnext;
    }
    return null;
  }

  function getModulesForEntry(entry) {
    if (entry === '') entry = 'index';
    if (modulesForEntryCache.has(entry)) return modulesForEntryCache.get(entry);
    const allEntryModules = hasOwn(entries, entry) ? entries[entry] : [];
    const result = [];
    for (const mod of allEntryModules) {
      const resolved = resolveModule(mod);
      if (resolved !== null && shouldInjectPolyfill(resolved)) result.push(resolved);
    }
    modulesForEntryCache.set(entry, result);
    return result;
  }

  // A proposal may require its constructor even when it installs the member. A stable
  // member supplies the receiver unless the target needs it and the build suppressed it.
  function staticEntryNeedsReceiver(entry) {
    const key = `stable/${ entry }`;
    if (!hasOwn(entries, key)) return true;
    return !getModulesForEntry(key).length && entries[key].some(mod => targetsNeedPolyfill(resolveModule(mod) ?? mod));
  }

  function getCoreJSEntry(source) {
    source = normalizeImportPath(source);
    if (source === null) return null;
    for (const $pkg of packages) {
      if (source === $pkg) return '';
      if (source.startsWith(`${ $pkg }/`)) {
        const entry = source.slice($pkg.length + 1);
        if (hasOwn(entries, entry)) return entry;
      }
    }
    return null;
  }

  const isEntryNeededCache = new Map();

  // does the data subset this build is configured for, the version and the mode, carry the entry: what a
  // syntax-lowering helper needs, which has no polyfill modules for the targets or a filter to drop, and the
  // presence a user's own fallback or feature test asks in either method - the targets and the filter decide
  // what the build loads, never whether what core-js defines is there
  function isEntryAvailable(entry) {
    return entriesSetForTargetVersion.has(`${ mode }/${ entry || 'index' }`);
  }

  // filter precedence convention: `exclude` wins over `include` over targets-default.
  // mirrors `buildShouldInjectPolyfill` in `plugin-options/targets.js` for module-level
  // filtering. flipping one without the other would desync - change both sites in lockstep.
  // an included entry exists at the configured mode by validation (`validateIncludeExclude`),
  // so the include branch needs no existence gate of its own; the entry-path sets hold only
  // canonical spellings, so the canonical form is the one to ask.
  // `HELPER_CANON_ENTRIES` (the emit-canon `$helper` entries, single-sourced next to their
  // detect-side resolvers) cannot be DROPPED by a user filter: neither the entry-path nor the
  // module form of `exclude` may flip the canonical emit to a raw static-symbol read - the
  // helper wraps native lookups and stays correct with its polyfill modules filtered. a filter
  // may still ADD one (an include forces substitution beyond the targets, in this channel as in
  // every other), so the helper is needed when its entry is included, when a module of its is
  // injected, or when the targets alone need one - and only targets needing none of them
  // (nothing to polyfill at all) drop the emit and keep the raw source
  function isEntryNeeded(entry) {
    if (isEntryNeededCache.has(entry)) return isEntryNeededCache.get(entry);
    const normalized = normalizeEntryPath(entry);
    const modeEntry = `${ mode }/${ entry }`;
    let result;
    if (HELPER_CANON_ENTRIES.has(entry)) {
      result = entriesSetForTargetVersion.has(modeEntry) && (includeEntries.has(normalized)
        || entries[modeEntry].some(mod => {
          const resolved = resolveModule(mod);
          return resolved !== null && (targetsNeedPolyfill(resolved) || shouldInjectPolyfill(resolved));
        }));
    } else if (excludeEntries.has(normalized)) result = false;
    else if (includeEntries.has(normalized)) result = true;
    else result = entriesSetForTargetVersion.has(modeEntry) && !!getModulesForEntry(modeEntry).length;
    isEntryNeededCache.set(entry, result);
    return result;
  }

  // can this build spell what the entry names: the entry exists at the mode and, in usage-pure, the user's
  // filter keeps its path - pure substitutes nothing it excludes. a spelling question only: presence counts
  // the data subset alone (`isEntryAvailable`)
  function isEntryCarried(entry) {
    return isEntryAvailable(entry) && !(method === 'usage-pure' && excludeEntries.has(normalizeEntryPath(entry)));
  }

  // The constructor entry can also carry unrelated methods. Only its defining module
  // decides whether this global exists on targets missing it.
  function globalEntryIsProvided(name) {
    const entry = globals[name]?.global?.dependencies[0];
    if (!entry || !isEntryAvailable(entry)) return false;
    const modeEntry = `${ mode }/${ entry }`;
    const modules = entries[modeEntry];
    const suffix = `.${ entry.replaceAll('/', '.') }`;
    const defining = modules.length === 1 ? modules[0] : modules.find(mod => mod.endsWith(suffix));
    const mod = defining && resolveModule(defining);
    return !!mod && (!targetsNeedPolyfill(mod) || getModulesForEntry(modeEntry).includes(mod));
  }

  let inheritedEntryCache;
  function inheritedConstructorEntry(name, heritage) {
    const family = inheritedConstructorFamilies.get(name);
    if (!family || inheritedStaticRoots.has(name) && !heritage) return null;
    inheritedEntryCache ??= new Map();
    if (!inheritedEntryCache.has(name)) {
      const { entry, members } = family;
      const modeEntry = `${ mode }/${ entry }`;
      const modules = entries[modeEntry];
      // A namespace loads every module it contains. A needed module may also be declined by the callback.
      const enabled = isEntryCarried(entry) && members.every(isEntryCarried)
        && (includeEntries.has(entry) || members.some(isEntryNeeded))
        && !exclude?.some(pattern => patternMatches(pattern, modules))
        && modules.every(mod => {
          const resolved = resolveModule(mod);
          return !resolved || !targetsNeedPolyfill(resolved) || getModulesForEntry(modeEntry).includes(resolved);
        });
      inheritedEntryCache.set(name, enabled ? entry : null);
    }
    return inheritedEntryCache.get(name);
  }

  return {
    mode,
    pkg,
    packages,
    getModulesForEntry,
    staticEntryNeedsReceiver,
    getCoreJSEntry,
    isEntryAvailable,
    isEntryCarried,
    isEntryNeeded,
    inheritedConstructorEntry,
    globalEntryIsProvided,
  };
}

// whether `key` is <object>'s OWN static in the definitions. such a static's module defines /
// patches the receiver global itself (directly or through its compat dependency chain), so
// injecting it guarantees the receiver exists at runtime; a generic-hint resolution
// (`Promise.name` -> Function.prototype.name) carries no such guarantee
export function hasOwnStaticDefinition(object, key) {
  return hasOwn(statics, object) && hasOwn(statics[object], key);
}

// whether <object> owns any static in the definitions - a namespace (`Math`) as much as a constructor
export function hasStaticDefinitions(object) {
  return hasOwn(statics, object);
}

// Entry dependencies of this global's own statics. An unnamed static read can select any
// of them; it says nothing about prototype methods on the value the read may return.
export function staticGlobalDependencies(object) {
  return Object.values(hasOwn(statics, object) ? statics[object] : {}).flatMap(member => member.global?.dependencies ?? []);
}

// does a pure import of the namespace entry `namespaced` (`es/promise`) carry `object`'s own static `key`:
// the static's own entry exists at that namespace and every module of it ships in the import - `es` has
// no `promise/all-keyed`, so `es/promise` does not carry `Promise.allKeyed` while `actual/promise` does
export function namespaceEntryCarriesStatic(namespaced, object, key) {
  const namespace = namespaced.slice(0, namespaced.indexOf('/'));
  const carried = hasOwn(entries, namespaced) ? entries[namespaced] : null;
  const own = hasOwnStaticDefinition(object, key) ? statics[object][key]?.pure?.dependencies : null;
  return !!carried && !!own?.length && own.every(entry => hasOwn(entries, `${ namespace }/${ entry }`)
    && entries[`${ namespace }/${ entry }`].every(module => carried.includes(module)));
}

const STATIC_DEFINITION_KEYS = new Set(Object.values(statics).flatMap(Object.keys));

// Whether any built-in owns this static key. Receiver-family analysis cannot add a static
// for an absent key; unknown or branching keys still need their ordinary conservative path.
export function hasStaticDefinitionKey(key) {
  return STATIC_DEFINITION_KEYS.has(key);
}

// Whether any static or instance definition can answer this property name. Global names
// and receiver-navigation tails are separate questions for the usage visitor.
export function hasMemberDefinitionKey(key) {
  return hasOwn(instance, key) || hasStaticDefinitionKey(key);
}

// Whether `Function.prototype` carries a polyfilled entry for `key` (such as `name`).
// Static `this.X` reads fall back to ordinary instance dispatch for these keys instead
// of bailing when no own or inherited static owns them.
export function hasFunctionInstanceDefinition(key) {
  const entry = hasOwn(instance, key) ? instance[key] : null;
  return !!entry && (entry.pure?.function?.dependencies?.length > 0 || entry.global?.function?.dependencies?.length > 0);
}

const CONSTRUCTOR_TAIL = '/constructor';

// Whether an object rest over this global may take its whole index - whether it does is the build's
// answer, `constructorRestIndex` - and an explicit import of that index keeps its own static reads: a
// constructor's only. A namespace - `Reflect` included - keeps a rest's source and exclusions and serves
// an imported index's statics by name. Pure is the default; the global flavor can additionally supply
// unsupported pure constructors.
export function hasConstructorEntry(name, flavor = 'pure') {
  return globals[name]?.[flavor]?.dependencies?.some(entry => entry.endsWith(CONSTRUCTOR_TAIL)) ?? false;
}

// the entry of a global's bare value, which carries none of its own statics, in both spellings the
// definitions use: a constructor's `<x>/constructor` and a namespace object's `<x>/namespace` (`Reflect`)
export const NARROW_ENTRY = /\/(?:constructor|namespace)$/u;

// Whether this global's entry is narrow, and so widens to its whole family where a read may reach its
// statics through a value the build does not follow. A namespace with no entry of its own (`Math`) has
// nothing to widen.
export function hasNarrowEntry(name, flavor = 'pure') {
  return globals[name]?.[flavor]?.dependencies?.some(entry => NARROW_ENTRY.test(entry)) ?? false;
}

const NARROW_ENTRY_STATIC_KEYS = new Set(Object.keys(statics).filter(name => hasNarrowEntry(name))
  .flatMap(name => Object.keys(statics[name])));

// Whether this key is an own static of some global with a pure narrow entry: only such a family
// lacks it on that entry, and so has a whole entry to widen to.
export function hasNarrowEntryStaticKey(key) {
  return NARROW_ENTRY_STATIC_KEYS.has(key);
}

// entry heads mapped to their globals, in one pass over the pure dependencies of the globals and
// the statics; the first owner wins
const inheritedStaticRoots = new Set();
function buildEntryHintIndex() {
  const index = new Map();
  function addOwner(name, deps) {
    if (!Array.isArray(deps)) return;
    for (const dep of deps) {
      if (typeof dep !== 'string') continue;
      const [head] = dep.split('/', 1);
      if (head && !index.has(head)) index.set(head, name);
    }
  }
  for (const [name, desc] of Object.entries(globals)) addOwner(name, desc?.pure?.dependencies);
  for (const [name, methods] of Object.entries(statics)) {
    for (const desc of Object.values(methods)) {
      addOwner(name, desc?.pure?.dependencies);
      if (desc.namespace) inheritedStaticRoots.add(desc.namespace);
    }
  }
  return index;
}

const entryHintIndex = buildEntryHintIndex();

// Some native subclasses have no pure constructor substitution, but their complete entry
// constructs the subclass and supplies inherited statics when its value escapes.
const inheritedConstructorFamilies = new Map();
for (const [entry, name] of entryHintIndex) {
  if (globals[name]?.pure || !hasConstructorEntry(name, 'global') || !hasOwn(entries, `full/${ entry }/constructor`)) continue;
  const members = Object.values(statics[name] ?? {}).filter(desc => desc.namespace || inheritedStaticRoots.has(name))
    .flatMap(desc => desc.pure?.dependencies ?? []);
  if (members.length) inheritedConstructorFamilies.set(name, { entry, members });
}

export function hasInheritedConstructorFamily(name) {
  return inheritedConstructorFamilies.has(name);
}

// Name the global supplied by a namespace or constructor entry. Method, instance and helper
// subpaths supply another value, so reject them before looking up the entry head.
export function entryToGlobalHint(entry) {
  if (!entry) return null;
  const canonical = entry.endsWith(CONSTRUCTOR_TAIL) ? entry.slice(0, -CONSTRUCTOR_TAIL.length) : entry;
  return canonical.includes('/') ? null : entryHintIndex.get(canonical) ?? null;
}
