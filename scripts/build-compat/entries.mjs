import konan from 'konan';
import { modules } from 'core-js-compat/src/data.mjs';
import helpers from 'core-js-compat/helpers.js';

const ENTRY_PATH = /^(?:index|(?:actual|es|features|full|proposals|stable|stage|web)\/.+|modules\/[^/]+)$/;
const MODULE_PATH = /^modules\/[^/]+$/;

async function readDependencies(cwd) {
  const files = await glob('**/*.js', { cwd, ignore: ['node_modules/**'] });
  return new Map(await Promise.all(files.map(async file => {
    const source = await fs.readFile(path.join(cwd, file), 'utf8');
    let strings;
    try {
      ({ strings } = konan(source));
    } catch (error) {
      throw new Error(`${ cwd }/${ file }: ${ error.message }`, { cause: error });
    }
    const dir = path.posix.dirname(file);
    const deps = [];
    for (const specifier of strings) {
      if (!specifier.startsWith('.')) continue;
      const target = path.posix.join(dir, /(?:^|\/)\.{1,2}$/.test(specifier) ? `${ specifier }/` : specifier);
      const exact = specifier.endsWith('.js');
      deps.push({ path: exact ? target.slice(0, -3) : target, exact });
    }
    return [file.slice(0, -3), deps];
  })));
}

function getModulesByFiles(graph, name) {
  const result = new Map();

  function visit(target, exact, chain) {
    // like `require`, prefer `X.js` to `X/index.js`
    const file = exact || graph.has(target) ? target : path.posix.join(target, 'index');
    if (!graph.has(file)) return [];
    if (chain.includes(file)) {
      throw new Error(`Circular dependency in ${ name }: ${ [...chain.slice(chain.indexOf(file)), file].join(' -> ') }`);
    }
    if (!result.has(file)) {
      chain.push(file);
      const dependencies = graph.get(file).flatMap(it => visit(it.path, it.exact, chain));
      chain.pop();
      result.set(file, MODULE_PATH.test(file) ? [file.slice(8)] : helpers.intersection(dependencies, modules));
    }
    return result.get(file);
  }

  for (const file of graph.keys()) visit(file, true, []);
  return result;
}

const dependencies = await readDependencies('packages/core-js');
const modulesByFiles = getModulesByFiles(dependencies, 'core-js');

// the pure version differs only in overridden files, check that they do not add cycles
getModulesByFiles(new Map([...dependencies, ...await readDependencies('packages/core-js-pure/override')]), 'core-js-pure');

const entriesMap = {};

for (const file of dependencies.keys()) {
  if (ENTRY_PATH.test(file)) {
    // `X.js` and `X/index.js` share the key, here `X.js` wins too
    const entry = file.replace(/\/index$/, '');
    // TODO: store entries without the package name in `core-js@4`
    entriesMap[`core-js/${ file }`.replace(/\/index$/, '')] = modulesByFiles.get(entry) ?? modulesByFiles.get(file);
  }
}

await fs.writeJson('packages/core-js-compat/entries.json', helpers.sortObjectByKey(entriesMap), { spaces: '  ' });

echo(chalk.green('entries data rebuilt'));
