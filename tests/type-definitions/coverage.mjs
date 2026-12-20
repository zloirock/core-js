import { modules as AllModules } from '../../packages/core-js-compat/src/data.mjs';
import { TYPES_DIRECTIVE } from '../../scripts/build-entries-and-types/get-dependencies.mjs';

const { readFile } = fs;
const { red } = chalk;

const MODULES_PATH = 'packages/core-js/modules/';
const Modules = AllModules.filter(it => it.match(/^(?:esnext|web)\./));
let hasErrors = false;
for (const moduleName of Modules) {
  const modulePath = path.join(MODULES_PATH, `${ moduleName }.js`);
  const content = await readFile(modulePath, 'utf8');
  if (content.search(TYPES_DIRECTIVE) === -1 && !/^ *\/\/ @no-types(?:: \S.*)?$/m.test(content)) {
    echo(red('No types for module:'), path.resolve(modulePath));
    hasErrors = true;
  }
}

if (hasErrors) {
  throw new Error('Some modules have no types');
}
