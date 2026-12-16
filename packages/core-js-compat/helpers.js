import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

// not anchored: a range like `^3.40.0` gives its base version, a browserslist range like `16.6-16.7` its lower bound
const SEMVER = /(?<major>\d+)(?:\.(?<minor>\d+))?(?:\.(?<patch>\d+))?/;
const SEMVER_WITH_REQUIRED_MINOR_COMPONENT = /(?<!\d)(?<major>\d+)\.(?<minor>\d+)(?:\.(?<patch>\d+))?/;

class SemVer {
  constructor(input, requiredMinorComponent) {
    const match = (requiredMinorComponent ? SEMVER_WITH_REQUIRED_MINOR_COMPONENT : SEMVER).exec(input);
    if (!match) {
      let message = `Invalid version: ${ input }`;
      if (requiredMinorComponent && SEMVER.test(input)) message += ', minor component required';
      throw new TypeError(message);
    }
    const { major, minor, patch } = match.groups;
    this.major = +major;
    this.minor = +minor || 0;
    this.patch = +patch || 0;
  }
  toString() {
    return `${ this.major }.${ this.minor }.${ this.patch }`;
  }
}

function semver(input, requiredMinorComponent) {
  return input instanceof SemVer ? input : new SemVer(input, requiredMinorComponent);
}

function compare($a, operator, $b) {
  const a = semver($a);
  const b = semver($b);
  for (const component of ['major', 'minor', 'patch']) {
    if (a[component] < b[component]) return operator === '<' || operator === '<=' || operator === '!=';
    if (a[component] > b[component]) return operator === '>' || operator === '>=' || operator === '!=';
  } return operator === '==' || operator === '<=' || operator === '>=';
}

// Plugins may name an alias and resolve its manifest from the project. Other compat callers
// retain the standard package and resolver; SemVer parsing and range handling stay shared.
function normalizeCoreJSVersion(raw, { package: packageName = 'core-js', resolve: resolvePackage = require.resolve } = {}) {
  if (raw instanceof SemVer) return raw;

  if (typeof raw != 'string') {
    throw new TypeError('`core-js` version should be specified as a SemVer string with minor component');
  }

  let requiredMinorComponent = true;

  if (raw === 'package.json') {
    let pkg;
    try {
      // eslint-disable-next-line import/no-dynamic-require -- ok
      pkg = require(`${ process.cwd() }/package.json`);
    } catch {
      throw new TypeError('`package.json` not found in the current working directory');
    }
    const { dependencies, devDependencies, peerDependencies } = pkg;
    raw = dependencies?.[packageName] ?? devDependencies?.[packageName] ?? peerDependencies?.[packageName];
    if (raw === undefined) {
      throw new TypeError(`\`${ packageName }\` is not specified in your \`package.json\``);
    }
    // semver range like `^4.1.0` - the regex extracts the base version;
    // wildcard-only range like `*` or `x` - fall back to installed version
    if (SEMVER.test(raw)) requiredMinorComponent = false;
    else raw = 'node_modules';
  }

  if (raw === 'node_modules') try {
    // eslint-disable-next-line import/no-dynamic-require -- the configured package's resolved manifest
    raw = require(resolvePackage(`${ packageName }/package.json`)).version;
  } catch (error) {
    throw new TypeError(`cannot read \`${ packageName }\` package.json - install it or specify the version explicitly`, { cause: error });
  }

  const version = semver(raw, requiredMinorComponent);

  if (version.major !== 4) {
    throw new RangeError('This version of `@core-js/compat` works only with `core-js@4`');
  }

  return version;
}

function filterOutStabilizedProposals(modules) {
  const modulesSet = new Set(modules);

  for (const $module of modulesSet) {
    if ($module.startsWith('esnext.') && modulesSet.has($module.replace(/^esnext\./, 'es.'))) {
      modulesSet.delete($module);
    }
  }

  return [...modulesSet];
}

function intersection(list, order) {
  const set = list instanceof Set ? list : new Set(list);
  return order.filter(name => set.has(name));
}

function sortObjectByKey(object, fn) {
  return Object.fromEntries(Object.keys(object).toSorted(fn).map(key => [key, object[key]]));
}

export {
  compare,
  filterOutStabilizedProposals,
  intersection,
  normalizeCoreJSVersion,
  semver,
  sortObjectByKey,
};
