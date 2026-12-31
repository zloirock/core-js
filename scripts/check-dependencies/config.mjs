// exclude / minor / patch
export default {
  '@core-js/service': {
    // Recheck the UA corpus before changing Bowser (user-agents-3).
    bowser: 'exclude',
  },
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
    // entities 8.1 fills an Int32Array on import: IE11 has no TypedArray#fill and usage-pure cannot serve it
    entities: 'patch',
    // newer releases require entities 8.1+ (directly or via dom-serializer), and a nested copy breaks the TS sources resolution
    'dom-serializer': 'exclude',
    domutils: 'exclude',
    'markdown-it': 'exclude',
    // three 0.187 serializes InterleavedBuffer through TypedArray#slice, the same limit
    three: 'patch',
    // minimatch 11 has no private static methods, the syntax the fixture is here for
    minimatch: 'minor',
    // stay on the current major: newer majors either drop TS sources or Node 22 or break the fixture API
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
};
