const { copy, lstat, outputFile, pathExists, remove } = fs;
// Each flavor keeps its own instructions and task guides.
const GUIDE = path.join('packages/core-js', 'AGENTS.md');
const GUIDES = path.join('packages/core-js', 'agents');
let copied = 0;

function options(overwrite) {
  return {
    async filter(from, to) {
      if (from === GUIDE || from === GUIDES) return false;
      if ((await lstat(from)).isDirectory()) return true;
      if (!overwrite && await pathExists(to)) return false;
      return !!++copied;
    },
  };
}

await Promise.all((await glob([
  'tests/**/bundles/*',
  // TODO: drop it from `core-js@4`
  'packages/core-js/features',
  'packages/core-js-pure/!(override|agents|.npmignore|package.json|README.md|AGENTS.md)',
], {
  onlyFiles: false,
  expandDirectories: false,
  followSymbolicLinks: false,
  ignore: ['tests/**/node_modules/**'],
})).map(file => remove(file)));

echo(chalk.green('old copies removed'));

// TODO: drop it from `core-js@4`
const files = await glob('packages/core-js/full/**/*.js');

for (const filename of files) {
  const newFilename = filename.replace('full', 'features');
  const href = '../'.repeat(filename.split('').filter(it => it === '/').length - 2) + filename.slice(17, -3).replace(/\/index$/, '');
  await outputFile(newFilename, `'use strict';\nmodule.exports = require('${ href }');\n`);
}

echo(chalk.green('created /features/ entries'));

await copy('packages/core-js', 'packages/core-js-pure', options(false));

const license = [
  'deno/corejs/LICENSE',
  ...(await glob('packages/*/package.json')).map(path => path.replace(/package\.json$/, 'LICENSE')),
];

await Promise.all([
  copy('packages/core-js-pure/override', 'packages/core-js-pure', options(true)),
  copy('packages/core-js/postinstall.js', 'packages/core-js-bundle/postinstall.js', options(true)),
  ...license.map(path => copy('LICENSE', path, options(true))),
]);

echo(chalk.green(`copied ${ chalk.cyan(copied) } files`));
