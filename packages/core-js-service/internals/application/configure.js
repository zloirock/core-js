import { isAbsolute, resolve, sep } from 'node:path';
import browserslist from 'browserslist';
import targetsParser from '@core-js/compat/targets-parser';
import resolveCompression from './resolve-compression.js';
import { COMPRESSION_DEFAULT, DELIVERY_DEFAULT, DELIVERY_MODES, RETAIN_DEFAULT, ROUTE_DEFAULT } from '../../config.js';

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

function resolveDirectory(directory) {
  // On POSIX the parent of a symlink target can differ from the link's parent.
  if (sep === '/' && directory.split('/').includes('..')) {
    return isAbsolute(directory) ? directory : `${ process.cwd() }/${ directory }`;
  }
  return resolve(directory);
}

// Compat keeps the last spelling of a key. Equal versions under different aliases
// can also tie, so present the aliases in a stable order on every replica.
function orderedTargetKeys(names) {
  const keys = new Map();
  for (const key of names) keys.set(key.toLowerCase(), key);
  return keys.keys().toArray().sort().map(name => keys.get(name));
}

function resolveTargets({ targets, configPath, browserslistEnv, ignoreBrowserslistConfig }) {
  if (ignoreBrowserslistConfig !== null && typeof ignoreBrowserslistConfig != 'boolean') {
    throw new TypeError('[core-js] `ignoreBrowserslistConfig` has to be a boolean or `null`');
  }
  const nested = targets && typeof targets == 'object' && !Array.isArray(targets) ? targets : null;
  const browserslistOptions = { ignoreBrowserslistConfig: ignoreBrowserslistConfig ?? false };
  for (const [name, option] of Object.entries({ configPath, browserslistEnv })) {
    const value = option ?? nested?.[name];
    if (value === null || value === undefined) continue;
    if (typeof value != 'string') throw new TypeError(`[core-js] \`${ name }\` has to be a string or \`null\``);
    browserslistOptions[name] = value;
  }

  if (typeof targets == 'string') return Object.freeze({ browsers: targets, ...browserslistOptions });
  if (Array.isArray(targets)) {
    const browsers = [...targets];
    if (browsers.some(query => typeof query != 'string')) throw new TypeError('[core-js] `targets` queries have to be strings');
    return Object.freeze({ browsers: Object.freeze(browsers), ...browserslistOptions });
  }

  if (targets !== null) {
    if (typeof targets != 'object') throw new TypeError('[core-js] `targets` has to be a query, an object or `null`');
    const names = Object.keys(targets).filter(name => name !== 'configPath'
      && name !== 'browserslistEnv' && name !== 'ignoreBrowserslistConfig');
    const keys = orderedTargetKeys(names);
    const key = keys.find(name => name.toLowerCase() === 'browsers');
    const engines = keys.filter(name => name !== key);
    const declared = Object.fromEntries(engines.map(name => [name, targets[name]]));
    const esmodules = keys.find(name => name.toLowerCase() === 'esmodules');
    const mode = esmodules && declared[esmodules];
    if (mode !== null && mode !== undefined && typeof mode != 'boolean' && mode !== 'intersect') {
      throw new TypeError('[core-js] `targets.esmodules` has to be a boolean or `intersect`');
    }
    if (key && mode !== true) {
      const browsers = targets[key];
      if (Array.isArray(browsers)) {
        const queries = [...browsers];
        if (queries.some(query => typeof query != 'string')) throw new TypeError('[core-js] `targets.browsers` queries have to be strings');
        declared[key] = Object.freeze(queries);
      } else if (browsers && typeof browsers == 'object') {
        declared[key] = Object.freeze(Object.fromEntries(orderedTargetKeys(Object.keys(browsers)).map(name => [name, browsers[name]])));
      } else if (browsers === null || browsers === undefined || typeof browsers == 'string') declared[key] = browsers;
      else throw new TypeError('[core-js] `targets.browsers` has to be a query or an object');
    }
    Object.assign(declared, browserslistOptions);
    return Object.freeze(declared);
  }

  if (ignoreBrowserslistConfig) return null;
  const projectTargets = targetsParser(browserslistOptions);
  if (projectTargets.size) return Object.fromEntries(projectTargets);
  const query = browserslist.loadConfig({ path: configPath || '.', env: browserslistEnv || undefined });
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

  const names = new Set();
  for (let source = options; source && source !== Object.prototype; source = Object.getPrototypeOf(source)) {
    for (const name of Object.keys(source)) names.add(name);
  }
  for (const name of names) {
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
