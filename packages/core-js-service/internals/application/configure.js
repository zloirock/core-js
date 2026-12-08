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

// which representations of every bundle are stored, and with what. an encoding is named by the
// token it carries on the wire, so what a developer writes here is what a client asks for and what
// `bundles.encodings` reports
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

    // the uncompressed form is the bytes themselves, so there is nothing to configure about it
    const areSettingsAllowed = encoding !== 'identity'
      && settings !== null && typeof settings == 'object' && !Array.isArray(settings);

    if (typeof settings != 'boolean' && !areSettingsAllowed) {
      throw new TypeError(`[core-js] \`compression.${ encoding }\` has to be ${
        encoding === 'identity' ? 'a boolean' : 'a boolean or zlib options' }`);
    }

    if (settings !== false) resolved[encoding] = settings === true ? {} : settings;
  }

  // a store that holds nothing can answer nothing, and the failure would be one 406 per request
  if (!Object.keys(resolved).length) {
    throw new TypeError('[core-js] `compression` has to leave at least one encoding enabled');
  }

  return Object.freeze(resolved);
}

// down to the empty string, `'/'` included: the route is pasted in front of `/<id>.js`, so a
// route that is nothing but slashes would produce `//<id>.js` - a protocol-relative URL, which
// sends the browser to a HOST named after the bundle instead of to us
function withoutTrailingSlashes(path) {
  let end = path.length;
  while (end > 0 && path[end - 1] === '/') end--;
  return path.slice(0, end);
}

// the options of the service, resolved into one structure with every field filled: nothing
// downstream has to wonder whether a path is absolute or a version is a range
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

  // a misspelled option means the service runs on a default the developer did not ask for. the
  // list of known names is the destructuring above and nothing else, so the two cannot drift apart
  for (const name of Object.keys(unknown)) {
    warn(`configure:unknown:${ name }`, `\`${ name }\` is not an option of the service, it was ignored`);
  }

  // the scope is part of the input, not a refinement of it. falling back to the whole of core-js
  // would work - at twice the buckets and several times the disk - and the developer would never
  // hear about it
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

  // `null` is "keep every generation", not "keep none": the two ends of the range are told apart
  // because the difference is a directory that grows forever against a page that loses its polyfills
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
    route: withoutTrailingSlashes(route),
    delivery,
    versions: resolveVersions(version ?? 'node_modules'),
  };
}
