await Promise.all((await glob([
  'tests/**/bundles/*',
  // The generated features/ layer can be left over from v3.
  'packages/core-js/(actual|es|features|full|proposals|stable|stage|index.js)',
  'packages/core-js-pure/!(override|agents|.npmignore|package.json|package.tpl.json|README.md|AGENTS.md)',
], {
  onlyFiles: false,
  expandDirectories: false,
  followSymbolicLinks: false,
  ignore: ['tests/**/node_modules/**'],
})).map(file => fs.remove(file)));

echo(chalk.green('old copies removed'));
