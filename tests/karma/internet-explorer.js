'use strict';
const { join } = process.getBuiltinModule('node:path');
const { sync: which } = require('which');

const PROGRAM_FILES = [
  'ProgramW6432',
  'ProgramFiles(x86)',
  'ProgramFiles',
];

// On desktop Windows the copy in Program Files can just open Edge. Only CI
// requires IE and can fall back to the launcher's default locations.
module.exports = function findInternetExplorer(env) {
  const ci = env.CI === 'true' || env.CI === '1';
  if (env.IE_BIN) return { ci, binary: env.IE_BIN };
  if (!ci) return { ci, binary: env.PATH && which('iexplore.exe', { path: env.PATH, nothrow: true }) };
  for (const key of PROGRAM_FILES) {
    // A copy of process.env loses Windows' case-insensitive lookup.
    const directory = env[key] || env[key.toUpperCase()];
    if (!directory) continue;
    const binary = which(join(directory, 'Internet Explorer', 'iexplore.exe'), { nothrow: true });
    if (binary) return { ci, binary };
  }
  return { ci };
};
