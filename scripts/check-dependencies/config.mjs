// exclude / minor / patch
export default {
  root: {
    // temporarily, to avoid issues with v4 refactoring
    '@babel/*': 'minor',
  },
  // should work in node 8
  'core-js-builder': {
    mkdirp: 'minor',
    webpack: 'minor',
  },
  'scripts/bundle-tests': {
    // temporarily, to avoid issues with v4 refactoring
    '@babel/core': 'minor',
  },
  'tests/eslint': {
    // eslint-plugin-sonarjs does not work with typescript@7
    typescript: 'minor',
  },
  'tests/observables': {
    '@babel/cli': 'minor',
    'moon-unit': 'patch',
  },
  'tests/test262': {
    // keep selector matching in sync with test262-harness, which uses minimatch@3
    minimatch: 'minor',
    // update only when needed to avoid noise
    test262: 'exclude',
  },
  'tests/unit-karma': {
    // The 4.2.4 browser adapter uses a template literal that IE11 and PhantomJS cannot parse.
    // https://github.com/karma-runner/karma-qunit/issues/207
    'karma-qunit': 'exclude',
  },
  website: {
    // Vite 8.4.4 requires sass ^1.70.0
    sass: 'minor',
  },
};
