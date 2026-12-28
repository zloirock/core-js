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

function resolveTargets({ targets, configPath, browserslistEnv, ignoreBrowserslistConfig }) {
  const browserslistOptions = {
    ...configPath === undefined ? null : { configPath },
    ...browserslistEnv === undefined ? null : { browserslistEnv },
    ignoreBrowserslistConfig,
  };

  if (typeof targets == 'string') return Object.freeze({ browsers: targets, ...browserslistOptions });
  if (Array.isArray(targets)) return Object.freeze({ browsers: Object.freeze([...targets]), ...browserslistOptions });

  if (targets !== null) {
    const declared = { ...targets, ...browserslistOptions };
    // Compat uses the last spelling of each key and skips browsers for esmodules: true.
    const keys = Object.keys(declared);
    const key = keys.findLast(name => name.toLowerCase() === 'browsers');
    const esmodules = keys.findLast(name => name.toLowerCase() === 'esmodules');
    if (key && (!esmodules || declared[esmodules] !== true)) {
      const browsers = declared[key];
      if (Array.isArray(browsers)) declared[key] = Object.freeze([...browsers]);
      else if (browsers && typeof browsers == 'object') declared[key] = Object.freeze({ ...browsers });
    }
    return Object.freeze(declared);
  }

  if (ignoreBrowserslistConfig) return null;
  const projectTargets = targetsParser(browserslistOptions);
  if (projectTargets.size) return Object.fromEntries(projectTargets);
  const query = browserslist.loadConfig({ path: configPath || '.', env: browserslistEnv });
  return query === undefined ? null : { browsers: {} };
}

// Serialize the pathname once for both HTML and routing. Keep script URLs root-relative.
function normalizeRoute(route) {
  const url = new URL('http://localhost');
  url.pathname = route;
  const path = url.pathname.replace(/^\/+/, '/');
  let end = path.length;
  while (end > 0 && path[end - 1] === '/') end--;
  return path.slice(0, end);
}

export default function configure(options, { warn, resolveVersions }) {
  const {
    scope,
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

  for (const name of Object.keys(options)) {
    if (KNOWN_OPTIONS.has(name)) continue;
    warn(`configure:unknown:${ name }`, `\`${ name }\` is not an option of the service, it was ignored`);
  }

  if (!Array.isArray(scope) || scope.some(name => typeof name != 'string')) {
    throw new TypeError('[core-js] `scope` is required and has to be an array of '
      + 'core-js module names - the list of what the application can reach for, as the build sees it');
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

  if (directory !== null && typeof directory != 'string') {
    throw new TypeError('[core-js] `directory` has to be a path or `null`');
  }

  if (retain !== null && (!Number.isInteger(retain) || retain < 0)) {
    throw new TypeError('[core-js] `retain` has to be a number of generations or `null`');
  }

  return {
    scope: Object.freeze([...scope]),
    exclude: Object.freeze([...exclude]),
    targets: resolveTargets({ targets, configPath, browserslistEnv, ignoreBrowserslistConfig }),
    minify,
    maxParallelBuilds,
    directory: directory === null ? null : resolveDirectory(directory),
    retain,
    compression: resolveCompression(compression),
    route: normalizeRoute(route),
    delivery,
    versions: resolveVersions(),
  };
}
