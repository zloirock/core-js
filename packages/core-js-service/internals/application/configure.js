import browserslist from 'browserslist';
import targetsParser from '@core-js/compat/targets-parser';
import { COMPRESSION_DEFAULT, DELIVERY_DEFAULT, DELIVERY_MODES, ENCODING_PREFERENCE, RETAIN_DEFAULT, ROUTE_DEFAULT } from '../../config.js';

function resolveTargets({ targets, configPath, browserslistEnv, ignoreBrowserslistConfig }) {
  const browserslistOptions = {
    ...configPath === undefined ? null : { configPath },
    ...browserslistEnv === undefined ? null : { browserslistEnv },
    ignoreBrowserslistConfig,
  };

  if (typeof targets != 'object' || Array.isArray(targets)) {
    return { browsers: targets, ...browserslistOptions };
  }
  if (targets !== null) return { ...targets, ...browserslistOptions };

  if (ignoreBrowserslistConfig) return null;
  const projectTargets = targetsParser(browserslistOptions);
  if (projectTargets.size) return Object.fromEntries(projectTargets);
  const query = browserslist.loadConfig({ path: configPath || '.', env: browserslistEnv });
  return query === undefined ? null : { browsers: {} };
}

function resolveCompression(option) {
  if (option === null || typeof option != 'object' || Array.isArray(option)) {
    throw new TypeError('[core-js] `compression` has to be an object of encodings');
  }

  const resolved = {};

  for (const [encoding, settings] of Object.entries(option)) {
    if (!ENCODING_PREFERENCE.includes(encoding)) {
      throw new TypeError(`[core-js] \`compression.${ encoding }\` is not an encoding this serves, `
        + `expected one of ${ ENCODING_PREFERENCE.join(', ') }`);
    }

    const areSettingsAllowed = encoding !== 'identity'
      && settings !== null && typeof settings == 'object' && !Array.isArray(settings);

    if (typeof settings != 'boolean' && !areSettingsAllowed) {
      throw new TypeError(`[core-js] \`compression.${ encoding }\` has to be ${
        encoding === 'identity' ? 'a boolean' : 'a boolean or zlib options' }`);
    }

    if (settings !== false) resolved[encoding] = settings === true ? {} : settings;
  }

  if (!Object.keys(resolved).length) {
    throw new TypeError('[core-js] `compression` has to leave at least one encoding enabled');
  }

  return Object.freeze(resolved);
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
    version,
    configPath,
    browserslistEnv,
    ignoreBrowserslistConfig = false,
    exclude = [],
    minify = true,
    directory = null,
    retain = RETAIN_DEFAULT,
    compression = COMPRESSION_DEFAULT,
    route = ROUTE_DEFAULT,
    delivery = DELIVERY_DEFAULT,
    ...unknown
  } = options;

  for (const name of Object.keys(unknown)) {
    warn(`configure:unknown:${ name }`, `\`${ name }\` is not an option of the service, it was ignored`);
  }

  if (!Array.isArray(scope) || scope.some(name => typeof name != 'string')) {
    throw new TypeError('[core-js] `scope` is required and has to be an array of '
      + 'core-js module names - the list of what the application can reach for, as the build sees it');
  }

  if (!Array.isArray(exclude)) throw new TypeError('[core-js] `exclude` has to be an array');
  if (typeof minify != 'boolean') throw new TypeError('[core-js] `minify` has to be a boolean');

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
    directory,
    retain,
    compression: resolveCompression(compression),
    route: normalizeRoute(route),
    delivery,
    versions: resolveVersions(version ?? 'node_modules'),
  };
}
