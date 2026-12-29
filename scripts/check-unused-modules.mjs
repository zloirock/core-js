import konan from 'konan';
import { modules, ignored } from 'core-js-compat/src/data.mjs';

async function jsModulesFrom(path) {
  const directory = await fs.readdir(path);
  return new Set(directory.filter(it => it.endsWith('.js')).map(it => it.slice(0, -3)));
}

function log(set, kind) {
  if (set.size) {
    echo(chalk.red(`found some unused ${ kind }:`));
    set.forEach(it => echo(chalk.cyan(it)));
  } else echo(chalk.green(`unused ${ kind } not found`));
}

const globalModules = await jsModulesFrom('packages/core-js/modules');
const definedModules = new Set([
  ...modules,
  ...ignored,
  // TODO: Drop from core-js@4
  'esnext.string.at-alternative',
]);

globalModules.forEach(it => definedModules.has(it) && globalModules.delete(it));

log(globalModules, 'modules');

const internalModules = await jsModulesFrom('packages/core-js/internals');
const dependencies = new Map();

// Check global first, then overlay the pure sources just as clean-and-copy does.
for (const cwd of ['packages/core-js', 'packages/core-js-pure/override']) {
  const files = await glob('**/*.js', { cwd, ignore: ['features/**', '{es,stable,full}/index.js', 'node_modules/**'] });
  await Promise.all(files.map(async file => {
    const source = await fs.readFile(path.join(cwd, file), 'utf8');
    dependencies.set(file.slice(0, -3), konan(source).strings);
  }));

  // Set#forEach also visits newly reached internals, once per flavor.
  const reachable = new Set(dependencies.keys().filter(file => !file.startsWith('internals/')));
  reachable.forEach(file => {
    for (const dependency of dependencies.get(file)) {
      if (!/^\.\.?\//.test(dependency)) continue;
      const target = path.posix.join(path.posix.dirname(file), dependency).replace(/\.js$/, '');
      if (target.startsWith('internals/') && dependencies.has(target)) {
        reachable.add(target);
        internalModules.delete(path.posix.basename(target));
      }
    }
  });
}

log(internalModules, 'internal modules');

const pureModules = new Set(await glob('packages/core-js-pure/override/**/*.js'));

await Promise.all([...pureModules].map(async path => {
  if (await fs.pathExists(path.replace('-pure/override', ''))) pureModules.delete(path);
}));

log(pureModules, 'pure modules');
