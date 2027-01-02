import { isAbsolute, resolve, sep } from 'node:path';
import browserslist from 'browserslist';
import targetsParser from '@core-js/compat/targets-parser';
import resolveCompression from './resolve-compression.js';
import {
  COMPRESSION_DEFAULT,
  DELIVERY_DEFAULT,
  DELIVERY_MODES,
  RETAIN_DEFAULT,
  ROUTE_DEFAULT,
  isRecord,
  optionNames,
} from '../../config.js';

const KNOWN_OPTIONS = new Set([
  'scope',
  'targets',
  'configPath',
  'browserslistEnv',
  'ignoreBrowserslistConfig',
  'exclude',
  'minify',
  'maxParallelBuilds',
  'directory',
  'retain',
  'compression',
  'route',
  'delivery',
  'warn',
]);

const BROWSERSLIST_KEYS = ['configPath', 'browserslistEnv', 'ignoreBrowserslistConfig'];

function resolveDirectory(directory) {
  // On POSIX the parent of a symlink target can differ from the link's parent.
  if (sep === '/' && directory.split('/').includes('..')) {
    return isAbsolute(directory) ? directory : `${ process.cwd() }/${ directory }`;
  }
  return resolve(directory);
}

function resolveBrowserslistOptions({ targets, configPath, browserslistEnv, ignoreBrowserslistConfig }) {
  if (ignoreBrowserslistConfig !== null && typeof ignoreBrowserslistConfig != 'boolean') {
    throw new TypeError('[core-js] `ignoreBrowserslistConfig` has to be a boolean or `null`');
  }
  const nested = isRecord(targets) ? targets : null;
  const options = { ignoreBrowserslistConfig: ignoreBrowserslistConfig ?? false };
  for (const [name, option] of Object.entries({ configPath, browserslistEnv })) {
    const value = option ?? nested?.[name];
    if (value === null || value === undefined) continue;
    if (typeof value != 'string') throw new TypeError(`[core-js] \`${ name }\` has to be a string or \`null\``);
    options[name] = value;
  }
  return options;
}

// Compat uses the last spelling. Resolve names before reading any getters.
function indexTargetKeys(targets, excluded = []) {
  const keys = new Map();
  for (const name of Object.keys(targets)) {
    if (!excluded.includes(name)) keys.set(name.toLowerCase(), name);
  }
  return keys;
}

// Equal versions under different aliases must break ties the same way on every replica.
function copyOrderedTargets(targets, keys = indexTargetKeys(targets)) {
  const names = keys.keys().toArray().sort();
  return Object.fromEntries(names.map(name => {
    const key = keys.get(name);
    return [key, targets[key]];
  }));
}

function copyQueries(value, option) {
  const queries = [...value];
  if (queries.some(query => typeof query != 'string')) {
    throw new TypeError(`[core-js] \`${ option }\` queries have to be strings`);
  }
  return Object.freeze(queries);
}

function resolveBrowsers(browsers) {
  if (browsers === null || browsers === undefined || typeof browsers == 'string') return browsers;
  if (Array.isArray(browsers)) return copyQueries(browsers, 'targets.browsers');
  if (isRecord(browsers)) return Object.freeze(copyOrderedTargets(browsers));
  throw new TypeError('[core-js] `targets.browsers` has to be a query or an object');
}

function resolveTargetObject(targets) {
  const keys = indexTargetKeys(targets, BROWSERSLIST_KEYS);
  const browsersKey = keys.get('browsers');
  keys.delete('browsers');

  const declared = copyOrderedTargets(targets, keys);
  const esmodulesKey = keys.get('esmodules');
  const mode = esmodulesKey && declared[esmodulesKey];
  if (![undefined, null, true, false, 'intersect'].includes(mode)) {
    throw new TypeError('[core-js] `targets.esmodules` has to be a boolean or `intersect`');
  }
  if (browsersKey && mode !== true) declared[browsersKey] = resolveBrowsers(targets[browsersKey]);
  return declared;
}

function resolveTargets(settings) {
  const { targets } = settings;
  const options = resolveBrowserslistOptions(settings);
  if (typeof targets == 'string') return Object.freeze({ browsers: targets, ...options });
  if (Array.isArray(targets)) return Object.freeze({ browsers: copyQueries(targets, 'targets'), ...options });
  if (isRecord(targets)) return Object.freeze({ ...resolveTargetObject(targets), ...options });
  if (targets !== null) throw new TypeError('[core-js] `targets` has to be a query, an object or `null`');

  if (options.ignoreBrowserslistConfig) return null;
  const projectTargets = targetsParser(options);
  if (projectTargets.size) return Object.fromEntries(projectTargets);
  const query = browserslist.loadConfig({ path: options.configPath || '.', env: options.browserslistEnv || undefined });
  return query === undefined ? null : { browsers: {} };
}

// Serialize the pathname once for both HTML and routing. Keep script URLs root-relative.
function normalizeRoute(route) {
  const url = new URL('http://localhost');
  url.pathname = route.replaceAll(/%(?![0-9a-f]{2})/gi, '%25');
  const path = url.pathname.replace(/^\/+/, '/');
  let end = path.length;
  while (end > 0 && path[end - 1] === '/') end--;
  return path.slice(0, end);
}

export default function configure(options, { warn, resolveVersions }) {
  const {
    scope: declaredScope,
    targets = null,
    configPath,
    browserslistEnv,
    ignoreBrowserslistConfig = false,
    exclude = [],
    minify = true,
    maxParallelBuilds,
    directory = null,
    retain = RETAIN_DEFAULT,
    compression = COMPRESSION_DEFAULT,
    route = ROUTE_DEFAULT,
    delivery = DELIVERY_DEFAULT,
  } = options;

  for (const name of optionNames(options)) {
    if (KNOWN_OPTIONS.has(name)) continue;
    warn(`configure:unknown:${ name }`, `\`${ name }\` is not an option of the service, it was ignored`);
  }

  const scope = Array.isArray(declaredScope) ? [...declaredScope] : null;
  if (!scope || scope.some(name => typeof name != 'string' || !name)) {
    throw new TypeError('[core-js] `scope` is required and has to be an array of non-empty strings');
  }

  if (!Array.isArray(exclude)) throw new TypeError('[core-js] `exclude` has to be an array');
  if (typeof minify != 'boolean') throw new TypeError('[core-js] `minify` has to be a boolean');

  if (maxParallelBuilds !== undefined && (!Number.isSafeInteger(maxParallelBuilds) || maxParallelBuilds < 1)) {
    throw new TypeError('[core-js] `maxParallelBuilds` has to be a positive safe integer');
  }

  if (typeof route != 'string' || !route.startsWith('/')) {
    throw new TypeError('[core-js] `route` has to be a path starting with `/`');
  }

  if (!DELIVERY_MODES.includes(delivery)) {
    throw new TypeError(`[core-js] \`delivery\` has to be one of ${ DELIVERY_MODES.map(mode => `'${ mode }'`).join(', ') }`);
  }

  if (directory !== null && (typeof directory != 'string' || !directory)) {
    throw new TypeError('[core-js] `directory` has to be a non-empty path or `null`');
  }

  if (retain !== null && (!Number.isInteger(retain) || retain < 0)) {
    throw new TypeError('[core-js] `retain` has to be a number of generations or `null`');
  }

  return {
    scope: Object.freeze(scope),
    exclude: Object.freeze([...exclude]),
    targets: resolveTargets({ targets, configPath, browserslistEnv, ignoreBrowserslistConfig }),
    minify,
    maxParallelBuilds,
    directory: directory === null ? null : resolveDirectory(directory),
    retain,
    compression: resolveCompression(compression, warn),
    route: normalizeRoute(route),
    delivery,
    versions: resolveVersions(),
  };
}
