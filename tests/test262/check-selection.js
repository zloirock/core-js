'use strict';
const { relative } = process.getBuiltinModule('node:path');
const { parseArgs } = process.getBuiltinModule('node:util');
const { Minimatch } = require('minimatch');
const preprocess = require('./preprocessor');

const { values: { 'test262-dir': test262Dir } } = parseArgs({ strict: false, options: { 'test262-dir': { type: 'string' } } });
// harness.mjs passes the patterns as given, since it may widen them for the directory walk
const patterns = JSON.parse(process.env.TEST262_SELECTION ?? '[]');
const matchers = patterns.map(pattern => [pattern, new Minimatch(relative(test262Dir, pattern))]);
const unmatched = new Set(patterns);

process.once('beforeExit', () => {
  for (const pattern of unmatched) {
    process.stderr.write(`No Test262 files match ${ JSON.stringify(pattern) }\n`);
    process.exitCode = 1;
  }
});

module.exports = test => {
  const file = relative(test262Dir, test.file);
  let selected = false;
  // Account for selected files before applying the core-js exclusions.
  for (const [pattern, matcher] of matchers) {
    if (matcher.match(file)) {
      selected = true;
      unmatched.delete(pattern);
    }
  }
  return selected ? preprocess(test) : null;
};
