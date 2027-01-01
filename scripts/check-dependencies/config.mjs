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
    // 4.2.5 fixes https://github.com/karma-runner/karma-qunit/issues/207 but stops the run
    // before qunit-errors.js can report all errors raised while loading the tests.
    // https://github.com/karma-runner/karma-qunit/issues/210
    'karma-qunit': 'exclude',
  },
  website: {
    // Vite 8.4.4 requires sass ^1.70.0
    sass: 'minor',
  },
};
