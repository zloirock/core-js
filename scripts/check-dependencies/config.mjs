// exclude / minor / patch
export default {
  root: {
    // temporarily, to avoid issues with v4 refactoring
    '@babel/*': 'minor',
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
  website: {
    // Vite 8.4.4 requires sass ^1.70.0
    sass: 'minor',
  },
};
