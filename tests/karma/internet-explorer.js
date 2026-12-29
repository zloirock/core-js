'use strict';
const { statSync } = process.getBuiltinModule('node:fs');
const { delimiter, join } = process.getBuiltinModule('node:path');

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
  const directories = ci
    // A copy of process.env loses Windows' case-insensitive lookup.
    ? PROGRAM_FILES.map(key => env[key] || env[key.toUpperCase()])
    : (env.PATH ?? '').split(delimiter);
  for (const directory of directories) {
    if (!directory) continue;
    const folder = ci ? join(directory, 'Internet Explorer') : directory.replace(/^"(?<dir>.+)"$/, '$<dir>');
    const binary = join(folder, 'iexplore.exe');
    try {
      // eslint-disable-next-line node/no-sync -- karma resolves its configuration synchronously
      const file = statSync(binary, { throwIfNoEntry: false });
      if (file?.isFile() && (process.platform === 'win32' || file.mode & 0o111)) return { ci, binary };
    } catch { /* skip inaccessible directories */ }
  }
  return { ci };
};
