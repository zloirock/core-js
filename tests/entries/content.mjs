import { deepEqual, ok, strictEqual, throws } from 'node:assert/strict';
import konan from 'konan';

const allModules = await fs.readJson('packages/core-js-compat/modules.json');
const entries = await fs.readJson('packages/core-js-compat/entries.json');

for (const name of ['core-js', '@core-js/pure']) {
  const { exports, sideEffects } = await fs.readJson(require.resolve(`${ name }/package.json`));
  // Bundlers must retain the shared version marker and DOM collection tags.
  if (name === '@core-js/pure') deepEqual(sideEffects, ['./internals/*.js', './modules/*.js']);
  strictEqual(require.resolve(name), require.resolve(`${ name }/index`));
  // Modern Node also resolves these via patterns that older versions misinterpret.
  for (const module of allModules) {
    const key = `./modules/${ module }`;
    strictEqual(exports[key], `${ key }.js`);
    strictEqual(exports[`${ key }.js`], `${ key }.js`);
  }
  throws(() => require.resolve(`${ name }/modules/README.md`), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
  throws(() => require.resolve(`${ name }/modules/nonexistent.js`), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
  for (const layer of ['es', 'stable', 'actual', 'full']) {
    const prefix = `./${ layer }/`;
    strictEqual(exports[prefix], prefix);
    strictEqual(exports[`${ prefix }*`], `${ prefix }*.js`);
    strictEqual(exports[`${ prefix }*.js`], `${ prefix }*.js`);
    strictEqual(exports[`${ prefix }global-this`], `${ prefix }global-this.js`);
    strictEqual(exports[`${ prefix }global-this.js`], `${ prefix }global-this.js`);
    strictEqual(exports[`${ prefix }set`], `${ prefix }set/index.js`);
    const entry = `${ name }/${ layer }/array/from`;
    strictEqual(require.resolve(entry), require.resolve(`${ entry }.js`));
  }
}

function filter(regexp) {
  const matched = allModules.filter(it => regexp.test(it));
  ok(matched.length, String(regexp));
  return matched;
}

function equal(name, required) {
  const contains = new Set(entries[name]);
  const shouldContain = new Set(Array.isArray(required) ? required : filter(required));
  deepEqual(contains, shouldContain);
}

function superset(name, required) {
  const contains = new Set(entries[name]);
  const shouldContain = Array.isArray(required) ? required : filter(required);
  for (const module of shouldContain) {
    ok(contains.has(module), module);
  }
}

equal('index', entries.actual);
equal('es', /^es\./);
superset('es/array', /^es\.array\./);
superset('es/array-buffer', /^es\.array-buffer\./);
superset('es/data-view', /^es\.data-view\./);
superset('es/date', /^es\.date\./);
superset('es/error', /^es\.error\./);
superset('es/function', /^es\.function\./);
superset('es/json', /^es\.json\./);
superset('es/map', /^es\.map/);
superset('es/math', /^es\.math\./);
superset('es/number', /^es\.number\./);
superset('es/object', /^es\.object\./);
superset('es/promise', /^es\.promise/);
superset('es/reflect', /^es\.reflect\./);
superset('es/regexp', /^es\.regexp\./);
superset('es/set', /^es\.set/);
superset('es/string', /^es\.string\./);
superset('es/symbol', /^es\.symbol/);
superset('es/typed-array', /^es\.typed-array\./);
superset('es/weak-map', /^es\.weak-map/);
superset('es/weak-set', /^es\.weak-set/);
equal('stable', /^(?:es|web)\./);
superset('stable/array', /^es\.array\./);
superset('stable/array-buffer', /^es\.array-buffer\./);
superset('stable/data-view', /^es\.data-view\./);
superset('stable/date', /^es\.date\./);
superset('stable/dom-collections', /^web\.dom-collections\./);
superset('stable/error', /^es\.error\./);
superset('stable/function', /^es\.function\./);
superset('stable/json', /^es\.json\./);
superset('stable/map', /^es\.map/);
superset('stable/math', /^es\.math\./);
superset('stable/number', /^es\.number\./);
superset('stable/object', /^es\.object\./);
superset('stable/promise', /^es\.promise/);
superset('stable/reflect', /^es\.reflect\./);
superset('stable/regexp', /^es\.regexp\./);
superset('stable/set', /^es\.set/);
superset('stable/string', /^es\.string\./);
superset('stable/symbol', /^es\.symbol/);
superset('stable/typed-array', /^es\.typed-array\./);
superset('stable/url', /^web\.url(?:\.|$)/);
superset('stable/url-search-params', /^web\.url-search-params/);
superset('stable/weak-map', /^es\.weak-map/);
superset('stable/weak-set', /^es\.weak-set/);
superset('actual', /^(?:es|web)\./);
superset('actual/array', /^es\.array\./);
superset('actual/array-buffer', /^es\.array-buffer\./);
superset('actual/data-view', /^es\.data-view\./);
superset('actual/date', /^es\.date\./);
superset('actual/dom-collections', /^web\.dom-collections\./);
superset('actual/error', /^es\.error\./);
superset('actual/function', /^es\.function\./);
superset('actual/json', /^es\.json\./);
superset('actual/map', /^es\.map/);
superset('actual/math', /^es\.math\./);
superset('actual/number', /^es\.number\./);
superset('actual/object', /^es\.object\./);
superset('actual/promise', /^es\.promise/);
superset('actual/reflect', /^es\.reflect\./);
superset('actual/regexp', /^es\.regexp\./);
superset('actual/set', /^es\.set/);
superset('actual/string', /^es\.string\./);
superset('actual/symbol', /^es\.symbol/);
superset('actual/typed-array', /^es\.typed-array\./);
superset('actual/url', /^web\.url(?:\.|$)/);
superset('actual/url-search-params', /^web\.url-search-params/);
superset('actual/weak-map', /^es\.weak-map/);
superset('actual/weak-set', /^es\.weak-set/);
equal('full', allModules);
superset('full/array', /^(?:es|esnext)\.array\./);
superset('full/array-buffer', /^(?:es|esnext)\.array-buffer\./);
superset('full/async-iterator', /^(?:es|esnext)\.async-iterator\./);
superset('full/data-view', /^(?:es|esnext)\.data-view\./);
superset('full/date', /^(?:es|esnext)\.date\./);
superset('full/dom-collections', /^web\.dom-collections\./);
superset('full/error', /^es\.error\./);
superset('full/function', /^(?:es|esnext)\.function\./);
superset('full/iterator', /^(?:es|esnext)\.iterator\./);
superset('full/json', /^(?:es|esnext)\.json\./);
superset('full/map', /^(?:es|esnext)\.map/);
superset('full/math', /^(?:es|esnext)\.math\./);
superset('full/number', /^(?:es|esnext)\.number\./);
superset('full/object', /^(?:es|esnext)\.object\./);
superset('full/promise', /^(?:es|esnext)\.promise/);
superset('full/reflect', /^(?:es|esnext)\.reflect\./);
superset('full/regexp', /^(?:es|esnext)\.regexp\./);
superset('full/set', /^(?:es|esnext)\.set/);
superset('full/string', /^(?:es|esnext)\.string\./);
superset('full/symbol', /^(?:es|esnext)\.symbol/);
superset('full/typed-array', /^(?:es|esnext)\.typed-array\./);
superset('full/url', /^web\.url(?:\.|$)/);
superset('full/url-search-params', /^web\.url-search-params/);
superset('full/weak-map', /^(?:es|esnext)\.weak-map/);
superset('full/weak-set', /^(?:es|esnext)\.weak-set/);

const unexpected = {
  es: /\/(?:actual|full|stable)\//,
  stable: /\/(?:actual|full)\//,
  actual: /\/(?:es|full)\//,
  full: /\/(?:es|stable)\//,
};
const proposals = [];
const entryNames = new Set(Object.keys(entries).filter(it => !it.startsWith('modules/')));

for (const root of ['packages/core-js', 'packages/core-js-pure']) {
  const files = await glob(['index.js', '{es,stable,actual,full,proposals,stage}/**/*.js'], { cwd: root });
  const generated = await Promise.all(files.map(async file => {
    const { dir, name } = path.posix.parse(file);
    const entry = dir && name === 'index' ? dir : path.posix.join(dir, name);
    const source = await fs.readFile(path.join(root, file), 'utf8');
    const [layer] = file.split('/', 1);
    const imports = [];
    for (const dependency of konan(source).strings) {
      ok(!unexpected[layer]?.test(dependency), `${ file }: unexpected dependency ${ dependency }`);
      const target = path.posix.join(dir, dependency);
      if (!target.startsWith('internals/')) imports.push(target);
    }
    if (root === 'packages/core-js' && dir === 'proposals') {
      const { stage } = /^\/\/ proposal stage: (?<stage>\d+(?:\.\d+)?)$/m.exec(source).groups;
      proposals.push({ stage: Number(stage), modules: entries[entry] });
    }
    return [entry, imports];
  }));
  const dependencies = new Map(generated);
  strictEqual(dependencies.size, files.length, root);
  deepEqual(new Set(dependencies.keys()), entryNames, root);
  for (const [entry, imports] of dependencies) {
    const modules = new Set();
    const targets = new Set(imports);
    for (const target of targets) {
      if (target.startsWith('modules/')) modules.add(target.slice(8));
      else {
        // eslint-disable-next-line unicorn/no-loop-iterable-mutation -- Set visits newly added dependencies once, even in a cycle
        for (const dependency of dependencies.get(target)) targets.add(dependency);
      }
    }
    deepEqual(modules, new Set(entries[entry]), `${ root }/${ entry }`);
  }
}

equal('stage/0', /^(?:es|esnext)\./);
for (const stage of [1, 2, 2.7, 3]) {
  const modules = proposals.flatMap(it => it.stage >= stage ? it.modules : []);
  equal(`stage/${ stage }`, [...entries.es, ...modules].filter(it => !it.startsWith('web.')));
}

echo(chalk.green('entry points content tested'));
