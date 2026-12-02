// exclude / minor / patch
export default {
  'tests/babel-plugin-v7': {
    '@babel/*': 'minor',
  },
  'tests/e2e-libs': {
    // exact versions for exercises that check version-specific output
    '@lezer/highlight': 'exclude',
    'highlight.js': 'exclude',
    'ical.js': 'exclude',
    // planck 1.5+ requires Node >=24
    planck: 'exclude',
    // stay on the current major: newer majors either drop TS sources or Node 22 or break the fixture API
    entities: 'minor',
    'fast-xml-parser': 'minor',
    graphql: 'minor',
    'svg-pathdata': 'minor',
    zod3: 'minor',
  },
  'tests/eslint': {
    // eslint-plugin-sonarjs does not work with typescript@7
    typescript: 'minor',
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
