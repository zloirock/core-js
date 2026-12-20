import { formatReceived, validatePatternList } from '@core-js/compat/helpers';
import { canonicalisePackage } from '../helpers/path-normalize.js';
import { brand } from '../helpers/error-tag.js';

// null/undefined symmetric so conditional spread (`{ debug: cond ? true : null }`) clears
function isEmpty(v) {
  return v === null || v === undefined;
}

function optionTypeError(name, expected, received) {
  return new TypeError(brand(`\`${ name }\` must be ${ expected } (received ${ formatReceived(received) })`));
}

export const VALID_METHODS = new Set(['entry-global', 'usage-global', 'usage-pure']);
export const VALID_MODES = new Set(['es', 'stable', 'actual', 'full']);

function formatOptions(set) {
  return `one of ${ [...set].map(s => `'${ s }'`).join(', ') }`;
}

function expectOptional(name, type, value) {
  if (!isEmpty(value) && typeof value !== type) throw optionTypeError(name, `a ${ type }, null, or undefined`, value);
}

function expectEnum(name, set, value, { required = true } = {}) {
  if (required ? !set.has(value) : !isEmpty(value) && !set.has(value)) {
    throw optionTypeError(name, formatOptions(set), value);
  }
}

// Empty names would make every absolute import look like a core-js entry.
function expectPackageName(label, value) {
  if (typeof value !== 'string') throw optionTypeError(label, 'a string', value);
  const name = canonicalisePackage(value);
  if (!name) throw optionTypeError(label, 'a non-empty, non-slash-only string', value);
  return name;
}

// Read known options by name because object rest can invoke excluded getters twice on Node 22.
export function validateOptions(input = {}) {
  const options = {
    absoluteImports: input.absoluteImports,
    additionalPackages: input.additionalPackages,
    browserslistEnv: input.browserslistEnv,
    configPath: input.configPath,
    debug: input.debug,
    exclude: input.exclude,
    ignoreBrowserslistConfig: input.ignoreBrowserslistConfig,
    importStyle: input.importStyle,
    include: input.include,
    method: input.method,
    mode: input.mode,
    package: input.package,
    shouldInjectPolyfill: input.shouldInjectPolyfill,
    targets: input.targets,
    version: input.version,
  };
  const unknownKeys = Object.keys(input).filter(key => !Object.hasOwn(options, key));
  if (unknownKeys.length) {
    throw new TypeError(brand(`Unknown plugin option${ unknownKeys.length > 1 ? 's' : '' }: ${ unknownKeys.join(', ') }`));
  }
  const { importStyle, shouldInjectPolyfill, targets } = options;
  expectEnum('method', VALID_METHODS, options.method);
  expectEnum('mode', VALID_MODES, options.mode, { required: false });
  if (!isEmpty(importStyle) && importStyle !== 'import' && importStyle !== 'require') {
    throw optionTypeError('importStyle', "'import' or 'require'", importStyle);
  }
  expectOptional('absoluteImports', 'boolean', options.absoluteImports);
  expectOptional('debug', 'boolean', options.debug);
  expectOptional('ignoreBrowserslistConfig', 'boolean', options.ignoreBrowserslistConfig);
  // configPath / browserslistEnv accept '' for env-var passthrough (`process.env.X || ''`);
  // targets rejects empty as suspicious. asymmetric by design
  expectOptional('configPath', 'string', options.configPath);
  expectOptional('browserslistEnv', 'string', options.browserslistEnv);
  // semver-shape validated downstream in normalizeCoreJSVersion; here only shape-check
  expectOptional('version', 'string', options.version);
  if (!isEmpty(shouldInjectPolyfill) && typeof shouldInjectPolyfill !== 'function') {
    throw optionTypeError('shouldInjectPolyfill', 'a function, null, or undefined', shouldInjectPolyfill);
  }
  // shape-check include/exclude BEFORE the conflict check, otherwise bad element types
  // hide behind the conflict diagnostic
  options.include = validatePatternList('include', options.include, brand);
  options.exclude = validatePatternList('exclude', options.exclude, brand);
  if (typeof shouldInjectPolyfill === 'function' && (options.include?.length || options.exclude?.length)) {
    throw new TypeError(brand('`include` and `exclude` are not supported when using `shouldInjectPolyfill`'));
  }
  if (!isEmpty(options.package)) options.package = expectPackageName('package', options.package);
  if (!isEmpty(options.additionalPackages)) {
    if (!Array.isArray(options.additionalPackages)) {
      throw optionTypeError('additionalPackages', 'an array, null, or undefined', options.additionalPackages);
    }
    options.additionalPackages = Array.from(options.additionalPackages, (item, i) => expectPackageName(`additionalPackages[${ i }]`, item));
  }
  // positive whitelist; non-string/non-object falls through to opaque `targetsParser` error.
  // empty string/array would silently trigger browserslist-config fallback - suspicious
  if (!isEmpty(targets)) {
    if (typeof targets !== 'string' && typeof targets !== 'object') {
      throw optionTypeError('targets', 'a string, array, or object', targets);
    }
    if (targets === '' || (Array.isArray(targets) && !targets.length)) {
      throw optionTypeError('targets', 'a non-empty string, non-empty array, or object', targets);
    }
  }
  options.importStyle = importStyle ?? undefined;
  return options;
}
