'use strict';
const { existsSync } = process.getBuiltinModule('node:fs');
const { join } = process.getBuiltinModule('node:path');

const PROGRAM_FILES = [
  'PROGRAMW6432',
  'PROGRAMFILES(X86)',
  'PROGRAMFILES',
];

// where `karma-ie-launcher` itself resolves the browser: `IE_BIN`, then the standard location
// under each flavor of the program files directory - PATH never mentions Internet Explorer
module.exports = function findInternetExplorer(env) {
  const ci = env.CI === 'true' || env.CI === '1';
  const binary = env.IE_BIN || PROGRAM_FILES
    .map(variable => env[variable])
    .filter(Boolean)
    .map(prefix => join(prefix, 'Internet Explorer', 'iexplore.exe'))
    // eslint-disable-next-line node/no-sync -- karma resolves its configuration synchronously
    .find(file => existsSync(file));
  return { ci, binary };
};
