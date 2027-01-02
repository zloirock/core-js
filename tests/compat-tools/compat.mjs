import { deepEqual, ok, strictEqual, throws } from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import compat from '@core-js/compat/compat.js';
import getEntriesListForTargetVersion from '@core-js/compat/get-entries-list-for-target-version.js';
import getModulesListForTargetVersion from '@core-js/compat/get-modules-list-for-target-version.js';
import { formatReceived, patternToRegExp, safeStringify, toStatelessRegExp, validatePatternList } from '@core-js/compat/helpers';

// Keep environment overrides and parent Browserslist configs out of the default-target cases.
delete process.env.BROWSERSLIST;
delete process.env.BROWSERSLIST_CONFIG;
delete process.env.BROWSERSLIST_DISABLE_CACHE;
delete process.env.BROWSERSLIST_STATS;
process.env.BROWSERSLIST_ROOT_PATH = process.cwd();

deepEqual(compat({
  modules: [
    'es/math',
    'es.array.at',
    /^es\.reflect/,
  ],
  exclude: [
    'es.reflect.prevent-extensions',
  ],
  targets: 'firefox 27',
}), {
  list: [
    'es.object.to-string',
    'es.reflect.namespace',
    'es.reflect.apply',
    'es.reflect.construct',
    'es.reflect.define-property',
    'es.reflect.delete-property',
    'es.reflect.get',
    'es.reflect.get-own-property-descriptor',
    'es.reflect.get-prototype-of',
    'es.reflect.has',
    'es.reflect.is-extensible',
    'es.reflect.own-keys',
    'es.reflect.set',
    'es.reflect.set-prototype-of',
    'es.reflect.to-string-tag',
    'es.array.iterator',
    'es.math.log2',
    'es.array.at',
    'es.math.acosh',
    'es.math.asinh',
    'es.math.atanh',
    'es.math.cbrt',
    'es.math.clz32',
    'es.math.expm1',
    'es.math.f16round',
    'es.math.log1p',
    'es.math.sum-precise',
    'es.math.to-string-tag',
  ],
  targets: {
    'es.object.to-string': { firefox: '27' },
    'es.reflect.namespace': { firefox: '27' },
    'es.reflect.apply': { firefox: '27' },
    'es.reflect.construct': { firefox: '27' },
    'es.reflect.define-property': { firefox: '27' },
    'es.reflect.delete-property': { firefox: '27' },
    'es.reflect.get': { firefox: '27' },
    'es.reflect.get-own-property-descriptor': { firefox: '27' },
    'es.reflect.get-prototype-of': { firefox: '27' },
    'es.reflect.has': { firefox: '27' },
    'es.reflect.is-extensible': { firefox: '27' },
    'es.reflect.own-keys': { firefox: '27' },
    'es.reflect.set': { firefox: '27' },
    'es.reflect.set-prototype-of': { firefox: '27' },
    'es.reflect.to-string-tag': { firefox: '27' },
    'es.array.iterator': { firefox: '27' },
    'es.array.at': { firefox: '27' },
    'es.math.acosh': { firefox: '27' },
    'es.math.asinh': { firefox: '27' },
    'es.math.atanh': { firefox: '27' },
    'es.math.cbrt': { firefox: '27' },
    'es.math.clz32': { firefox: '27' },
    'es.math.expm1': { firefox: '27' },
    'es.math.f16round': { firefox: '27' },
    'es.math.log1p': { firefox: '27' },
    'es.math.log2': { firefox: '27' },
    'es.math.sum-precise': { firefox: '27' },
    'es.math.to-string-tag': { firefox: '27' },
  },
}, 'basic');

deepEqual(compat({
  modules: [
    /^es\.math\.a/,
    /^es\.math\.c/,
  ],
  exclude: 'es.math.asinh',
}), {
  list: [
    'es.math.acosh',
    'es.math.atanh',
    'es.math.cbrt',
    'es.math.clz32',
    'es.math.cosh',
  ],
  targets: {
    'es.math.acosh': {},
    'es.math.atanh': {},
    'es.math.cbrt': {},
    'es.math.clz32': {},
    'es.math.cosh': {},
  },
}, 'no target');

deepEqual(compat({
  modules: /^es\.math\.a/,
}), {
  list: [
    'es.math.acosh',
    'es.math.asinh',
    'es.math.atanh',
  ],
  targets: {
    'es.math.acosh': {},
    'es.math.asinh': {},
    'es.math.atanh': {},
  },
}, 'no exclude');

const configPath = await fs.promises.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'core-js-compat-')));
const configFile = path.join(configPath, 'targets');
const options = { modules: 'es.array.at', configPath };
const { cwd, env } = process;
const workingDirectory = process.cwd();
try {
  await fs.writeFile(configFile, 'ie 11');
  process.env = { ...env, BROWSERSLIST_ROOT_PATH: configPath };
  deepEqual(compat(options).list, ['es.array.at'], 'no browserslist config');

  process.chdir(configPath);
  const intersect = { esmodules: 'intersect' };
  for (const inverse of [false, true]) {
    deepEqual(
      compat({ targets: intersect, inverse }),
      compat({ targets: { ...intersect, browsers: 'defaults' }, inverse }),
      'intersect without a config uses Browserslist defaults',
    );
  }
  process.chdir(workingDirectory);

  process.env.BROWSERSLIST = 'chrome 100';
  deepEqual(compat(options).list, [], 'BROWSERSLIST');
  deepEqual(compat({ ...options, ignoreBrowserslistConfig: true }).list, ['es.array.at'], 'ignore BROWSERSLIST');
  // Empty settings still trigger lookup, an empty array explicitly selects no browsers.
  for (const [targets, list] of [
    [{}, []],
    [{ browsers: '' }, []],
    [{ esmodules: false }, []],
    [[], ['es.array.at']],
    [{ browsers: [] }, ['es.array.at']],
  ]) {
    deepEqual(compat({ modules: 'es.array.at', targets }).list, list, `BROWSERSLIST with empty targets: ${ JSON.stringify(targets) }`);
  }

  delete process.env.BROWSERSLIST;
  process.env.BROWSERSLIST_CONFIG = configFile;
  deepEqual(compat(options).targets, { 'es.array.at': { ie: '11' } }, 'BROWSERSLIST_CONFIG');
  deepEqual(compat({ ...options, targets: { node: 0 } }).targets, { 'es.array.at': { node: '0' } }, 'numeric zero is an explicit target');

  delete process.env.BROWSERSLIST_CONFIG;
  const named = path.join(configPath, 'named');
  await fs.outputJson(path.join(named, 'package.json'), { browserslist: { production: ['ie 11'] } });
  process.env.BROWSERSLIST_ENV = 'test';
  deepEqual(compat({ configPath: named }), compat({ ignoreBrowserslistConfig: true }), 'no query for this environment');
  process.env.BROWSERSLIST_ENV = 'production';
  deepEqual(compat({ configPath: named }), compat({ targets: 'ie 11' }), 'matching environment');
  delete process.env.BROWSERSLIST_ENV;

  // applications built in one process with their own versions of the package from `extends`
  const project = path.join(configPath, 'project');
  const application = path.join(project, 'application');
  for (const [directory, query] of [[project, 'chrome 100'], [application, 'ie 11']]) {
    await fs.outputFile(path.join(directory, 'node_modules/browserslist-config-shared/index.js'), `module.exports = ['${ query }'];`);
    await fs.outputFile(path.join(directory, '.browserslistrc'), 'extends browserslist-config-shared');
    await fs.outputFile(path.join(directory, 'config/.browserslistrc'), 'extends browserslist-config-shared\nfirefox 50');
  }
  process.chdir(application);
  deepEqual(compat({ targets: intersect }), compat({ ignoreBrowserslistConfig: true }), 'intersect removes the only configured engine');
  process.chdir(path.join(application, 'config'));
  deepEqual(
    compat({ targets: intersect, configPath: project, ignoreBrowserslistConfig: true }),
    compat({ targets: { firefox: 60 } }),
    'intersect drops IE and raises Firefox in the working directory config despite top-level lookup options',
  );
  for (const [directory, targets, query] of [
    [undefined],
    ['./config', { firefox: '50' }],
    ['./config', undefined, 'extends browserslist-config-shared'],
  ]) {
    if (query) process.env.BROWSERSLIST = query;
    const message = `${ query ? 'BROWSERSLIST' : 'extends' }, configPath: ${ directory }`;
    process.chdir(project);
    deepEqual(compat({ ...options, configPath: directory }).targets['es.array.at'], targets, message);
    process.chdir(application);
    deepEqual(compat({ ...options, configPath: directory }).targets['es.array.at'], { ...targets, ie: '11' }, message);
  }

  // A different major distinguishes the project's dependency from the installed version even before the first v4 release.
  delete process.env.BROWSERSLIST;
  await fs.writeJson(path.join(project, 'package.json'), { dependencies: { 'core-js': '4.0.0' } });
  const installed = path.join(application, 'node_modules/core-js/package.json');
  // Block resolution outside the fixture even if a parent directory provides core-js.
  await fs.outputJson(path.join(configPath, 'node_modules/core-js/package.json'), { exports: {} });
  await fs.outputJson(path.join(project, 'node_modules/core-js/package.json'), { version: '4.0.0' });
  for (const select of [
    getEntriesListForTargetVersion,
    getModulesListForTargetVersion,
    version => compat({ modules: 'es.array.at', targets: { ie: 11 }, version }),
  ]) {
    process.chdir(configPath);
    throws(() => select('node_modules'), TypeError, 'unresolvable installed manifest');
    process.cwd = () => project;
    deepEqual(select('package.json'), select('4.0.0'), 'supported version from package.json');
    process.cwd = cwd;
    process.chdir(project);
    deepEqual(select('node_modules'), select('4.0.0'), 'installed version in the parent project');
    process.chdir(application);
    await fs.writeJson('package.json', { dependencies: { 'core-js': '3.0.0' } });
    throws(() => select('package.json'), RangeError, 'unsupported version from package.json');
    await fs.writeFile('package.json', '\uFEFF{"dependencies":{"core-js":">=4 <5.0"}}');
    deepEqual(select('package.json'), select('4.0'), 'updated dependency range can omit the minor version');
    await fs.outputJson(installed, { version: '3.0.0' });
    throws(() => select('node_modules'), RangeError, 'the local install takes precedence over the parent');
    await fs.writeJson('package.json', { dependencies: { 'core-js': '*' } });
    throws(() => select('package.json'), RangeError, 'wildcard uses the local install');
    await fs.writeFile(installed, '\uFEFF{"version":"4.0.0"}');
    deepEqual(select('node_modules'), select('4.0'), 'updated installed version');
    for (const version of ['>=3 <4.0', '>=4 <5.0']) {
      throws(() => select(version), { name: 'TypeError', message: /minor component required/ }, version);
    }
    deepEqual(select('>=4.0 <5'), select('4.0'), 'explicit range with a minor version');
  }
} finally {
  process.cwd = cwd;
  process.env = env;
  try {
    process.chdir(workingDirectory);
    await fs.remove(configPath);
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
}

// --- toStatelessRegExp ---

const unchanged = /foo/i;
strictEqual(toStatelessRegExp(unchanged), unchanged);
deepEqual(toStatelessRegExp(/foo/g), /foo/);
deepEqual(toStatelessRegExp(/array/iy).flags, 'i');

const raw = /array/y;
deepEqual([raw.test('array.at'), raw.test('array.at')], [true, false]);
for (const flags of ['y', 'gy']) {
  const stateless = toStatelessRegExp(new RegExp('array', flags));
  deepEqual(stateless.flags, '');
  deepEqual(stateless.test('es.array.at'), false);
  for (let i = 0; i < 3; i++) ok(stateless.test('array.at'));
  deepEqual(stateless.lastIndex, 0);
}

const source = Object.assign(/array|at/y, { lastIndex: 3 });
const anchored = toStatelessRegExp(source);
deepEqual([anchored.test('es.array.at'), anchored.test('array.at'), anchored.test('array.at'), source.lastIndex], [false, true, true, 3]);

for (const value of [null, 'foo']) {
  throws(() => toStatelessRegExp(value), { name: 'TypeError', message: 'toStatelessRegExp: expected RegExp' });
}

// --- patternToRegExp ---

const literal = patternToRegExp(/es\.array\.at/);
ok(literal instanceof RegExp);
ok(literal.test('es.array.at'));
deepEqual(patternToRegExp('es.').test('es.array.at'), false);
ok(patternToRegExp('es\\..*').test('es.array.at'));
deepEqual(patternToRegExp('es\\..*').test('esnext.array.at'), false);

for (const [pattern, first, last] of [
  ['es\\.array\\.at', 'es.array.at', 'es.array.at'],
  ['es\\.array|es\\.set', 'es.array', 'es.set'],
  ['es.array.from|es.string.repeat', 'es.array.from', 'es.string.repeat'],
]) {
  const re = patternToRegExp(pattern);
  ok(re.test(first));
  ok(re.test(last));
  deepEqual(re.test(`${ first }.dummy`), false);
  deepEqual(re.test(`dummy.${ last }`), false);
}

for (const pattern of ['', 'es.math)|(web', '(unclosed']) {
  deepEqual(patternToRegExp(pattern), null);
}

// --- safeStringify ---

const circular = {};
circular.self = circular;
const unreadable = Object.defineProperty(() => undefined, 'name', {
  get() { throw new Error('hostile'); },
});

for (const [value, expected] of [
  [/math/gi, '/math/gi'],
  ['foo', '"foo"'],
  [42, '42'],
  [null, 'null'],
  [undefined, undefined],
  [true, 'true'],
  [Symbol('s'), 'Symbol(s)'],
  [42n, '42n'],
  [Infinity, 'Infinity'],
  [-Infinity, '-Infinity'],
  [NaN, 'NaN'],
  [Math.sign, '[Function sign]'],
  [() => undefined, '[Function]'],
  [unreadable, '[Function]'],
  [circular, '[Object]'],
]) {
  deepEqual(safeStringify(value), expected);
}

// --- formatReceived ---

for (const [value, expected] of [
  [undefined, 'undefined'],
  [{}, '{}'],
  [Object.create(null), '{}'],
  [[], '[]'],
  [new Set(['es.array.at']), '[Set] {}'],
  [new Map(), '[Map] {}'],
  [/math/gi, '[RegExp] /math/gi'],
  [runInNewContext('({})'), '{}'],
  [runInNewContext('new Set()'), '[Set] {}'],
  [new Proxy({}, { getPrototypeOf() { throw new Error('inaccessible'); } }), '[Object]'],
  [Object.create({ constructor: { name: Symbol('name') } }), '{}'],
  [Object.create({ constructor: { get name() { throw new Error('inaccessible'); } } }), '{}'],
]) {
  strictEqual(formatReceived(value), expected);
}

// --- validatePatternList ---

deepEqual(validatePatternList('include', undefined), undefined);
deepEqual(validatePatternList('include', null), null);
deepEqual(validatePatternList('include', []), []);
deepEqual(validatePatternList('include', ['es.array.at', /web\..+/]), ['es.array.at', /web\..+/]);
deepEqual(validatePatternList('include', 'es.array.at'), ['es.array.at']);
deepEqual(validatePatternList('exclude', /math/g), [/math/g]);
throws(() => validatePatternList('include', ''), /`include` must be a non-empty string/);
throws(() => validatePatternList('exclude', false), /`exclude` must be a string, RegExp, array/);
throws(() => validatePatternList('include', Array(1)), /`include\[0\]` must be a string or RegExp/);
throws(() => validatePatternList('include', ['ok', '']), /`include\[1\]` must be a non-empty string/);
throws(() => validatePatternList('include', ['ok', 42]), /`include\[1\]` must be a string or RegExp/);

// --- modules and exclude ---

for (const key of ['modules', 'exclude']) {
  deepEqual(compat({ [key]: null }), compat(), `${ key }: null selects the default`);
  for (const filter of [false, 0, NaN, Symbol('bad')]) {
    throws(() => compat({ [key]: filter }), {
      name: 'TypeError',
      message: `\`${ key }\` must be a string, RegExp, array, null, or undefined (received ${ String(filter) })`,
    });
  }
  for (const [filter, index, received] of [
    [[null], 0, 'null'],
    [Array(1), 0, 'undefined'],
    [['es.math.sign', 42], 1, '42'],
    [[Object.create(null)], 0, '{}'],
    [[{}], 0, '{}'],
    [[new Set(['es.array.at'])], 0, '[Set] {}'],
    [['es.array.at', new Map()], 1, '[Map] {}'],
  ]) {
    throws(() => compat({ [key]: filter }), {
      name: 'TypeError',
      message: `\`${ key }[${ index }]\` must be a string or RegExp (received ${ received })`,
    });
  }
  for (const [filter, label] of [['', key], [[''], `${ key }[0]`]]) {
    throws(() => compat({ [key]: filter }), { name: 'TypeError', message: `\`${ label }\` must be a non-empty string` });
  }
  for (const filter of ['(', 'es.math)|(web', 'es.math', 'math.sign']) {
    throws(() => compat({ [key]: filter }), { name: 'TypeError', message: `Specified invalid module name or pattern: ${ filter }` });
  }
}

const mathModules = compat({ modules: /^es\.math\./ }).list;
deepEqual(compat({ modules: 'es\\.math\\..*' }).list, mathModules, 'string source matches a whole module name');
deepEqual(compat({ modules: 'es.math.sum.precise' }).list, ['es.math.sum-precise'], 'an unescaped dot is a wildcard');
deepEqual(compat({ modules: 'es.math|es.array.at|sign' }).list, ['es.array.at'], 'both anchors apply to every alternative');
deepEqual(compat({ modules: ['es.math.sign', 'es.array.at'], exclude: 'es\\.math\\..*' }).list, ['es.array.at'], 'exclude by source');
deepEqual(compat({ modules: 'es.math.sign', exclude: 'es.math.sign' }).list, [], 'exclude subtracts even the same filter');
deepEqual(compat({ modules: [] }).list, [], 'an empty list selects nothing');

const excludeEntry = {
  modules: ['es.array.flat', 'es.array.includes', 'es.array.species', 'es.array.unscopables.flat'],
  exclude: 'stable/array/flat',
};
deepEqual(compat({ ...excludeEntry, targets: { ie: 11 } }), {
  list: ['es.array.includes'],
  targets: { 'es.array.includes': { ie: '11' } },
}, 'exclude all modules of an entry point');
deepEqual(compat({ ...excludeEntry, targets: { chrome: 100 }, inverse: true }), {
  list: ['es.array.includes'],
  targets: { 'es.array.includes': {} },
}, 'inverse respects an excluded entry point');

for (const flags of ['g', 'y', 'gy']) {
  const filter = new RegExp('es\\.math\\.', flags);
  filter.lastIndex = 3;
  deepEqual(compat({ modules: filter }).list, mathModules, `modules: a filter with the ${ flags } flag`);
  deepEqual(compat({ modules: [filter, filter] }).list, mathModules, `modules: a reused filter with the ${ flags } flag`);
  deepEqual(compat({ modules: /^es\.math\./, exclude: filter }).list, [], `exclude: a filter with the ${ flags } flag`);
  deepEqual(filter.lastIndex, 3, `a filter with the ${ flags } flag keeps its lastIndex`);
}

deepEqual(compat({ modules: /math\./ }).list, mathModules, 'a filter without flags matches inside a module name');
deepEqual(compat({ modules: /math\./g }).list, mathModules, 'a filter with the g flag matches inside a module name');
deepEqual(compat({ modules: /es\.array\.at|math\./y }).list, ['es.array.at'], 'a sticky filter anchors each alternative');

for (const flags of ['y', 'gy']) {
  throws(() => compat({ modules: new RegExp('math\\.', flags) }), {
    name: 'TypeError',
    message: `Specified invalid module name or pattern: /math\\./${ flags }`,
  }, `a filter with the ${ flags } flag matches from the start of a module name`);
}

deepEqual(
  compat({ modules: /./, version: '4.0', targets: { ie: 11 } }),
  compat({ modules: getModulesListForTargetVersion('4.0'), targets: { ie: 11 } }),
  'an explicit version limits the selection to modules available in that release',
);

for (const version of [null, undefined]) {
  deepEqual(compat({ version }), compat(), `version: ${ version } means the latest version`);
}

for (const version of ['', false, 0]) {
  throws(() => compat({ version }), TypeError, `invalid version: ${ JSON.stringify(version) }`);
}

for (const version of ['^14.0.0', '~14.0', '>= 14', ' 14', 'version14', '14 || 20']) {
  deepEqual(compat({ modules: ['es.array.at', 'es.array.includes'], targets: { node: version } }), {
    list: ['es.array.at'],
    targets: { 'es.array.at': { node: version } },
  }, `target version uses the first number in "${ version }"`);
}

throws(() => compat({ modules: [], targets: { node: 'beta' } }), RangeError, 'invalid target version with no modules');

const noTargets = compat();

for (const targets of [
  {},
  [],
  { browsers: '' },
  { browsers: [] },
  { browsers: {} },
  { esmodules: false },
  { esmodules: 'intersect', browsers: [] },
  { esmodules: 'intersect', browsers: 'ie 11' },
  'kaios 2.5',
  'and_uc 15.5',
  'op_mini all',
  { ios_safari: '12' },
  { edge_chromium: 90 },
]) {
  deepEqual(compat({ targets }), noTargets, `empty targets: ${ JSON.stringify(targets) }`);
  deepEqual(compat({ targets, inverse: true }), { list: [], targets: {} }, `empty inverse targets: ${ JSON.stringify(targets) }`);
}

deepEqual(
  compat({ targets: 'chrome 100, kaios 2.5' }),
  compat({ targets: { chrome: '100' } }),
  'untracked engines do not disable filtering for tracked engines',
);

deepEqual(
  compat({ targets: { chrome: 93 } }),
  compat({ modules: 'actual', targets: { chrome: 93 } }),
  'no modules',
);

deepEqual(compat({
  modules: 'es/math',
  targets: {
    chrome: 40,
    firefox: 27,
  },
}), {
  list: [
    'es.object.to-string',
    'es.array.iterator',
    'es.math.log2',
    'es.math.acosh',
    'es.math.asinh',
    'es.math.atanh',
    'es.math.cbrt',
    'es.math.clz32',
    'es.math.cosh',
    'es.math.expm1',
    'es.math.f16round',
    'es.math.hypot',
    'es.math.log10',
    'es.math.log1p',
    'es.math.sinh',
    'es.math.sum-precise',
    'es.math.tanh',
    'es.math.to-string-tag',
  ],
  targets: {
    'es.object.to-string': { chrome: '40', firefox: '27' },
    'es.array.iterator': { chrome: '40', firefox: '27' },
    'es.math.acosh': { chrome: '40', firefox: '27' },
    'es.math.asinh': { chrome: '40', firefox: '27' },
    'es.math.atanh': { chrome: '40', firefox: '27' },
    'es.math.cbrt': { firefox: '27' },
    'es.math.clz32': { firefox: '27' },
    'es.math.cosh': { chrome: '40' },
    'es.math.expm1': { firefox: '27' },
    'es.math.f16round': { chrome: '40', firefox: '27' },
    'es.math.hypot': { chrome: '40' },
    'es.math.log10': { chrome: '40' },
    'es.math.log1p': { firefox: '27' },
    'es.math.log2': { chrome: '40', firefox: '27' },
    'es.math.sinh': { chrome: '40' },
    'es.math.sum-precise': { chrome: '40', firefox: '27' },
    'es.math.tanh': { chrome: '40' },
    'es.math.to-string-tag': { chrome: '40', firefox: '27' },
  },
}, 'some targets');

deepEqual(
  compat({ targets: 'and_chr >= 80, and_ff >= 68, Android >= 5' }),
  compat({ targets: { android: '37', 'chrome-android': '80', 'firefox-android': '68' } }),
  'mobile browserslist ranges include all required polyfills',
);

for (const targets of ['safari TP', { safari: 'tp' }, { browsers: { safari: 'latest' } }]) {
  deepEqual(compat({ modules: ['es.array.at', 'esnext.string.dedent'], targets }), {
    list: ['esnext.string.dedent'],
    targets: { 'esnext.string.dedent': { safari: '999999999' } },
  }, 'latest Safari needs polyfills only for unsupported features');
}

const { list: forward } = compat({ targets: { esmodules: true } });
const { list: inverted1 } = compat({ targets: { esmodules: true }, inverse: true });

ok(inverted1.includes('es.symbol.iterator'), 'inverse #1');
ok(forward.includes('esnext.promise.all-keyed'), 'the default selection includes Promise.allKeyed');
ok(!inverted1.includes('esnext.promise.all-keyed'), 'inverse #2');
ok(!inverted1.includes('es.array.at'), 'inverse #3');

const { list: inverted2 } = compat({ modules: 'es/math', targets: { esmodules: true }, inverse: true });

ok(inverted2.includes('es.math.acosh'), 'inverse #4');
ok(!inverted2.includes('es.map.constructor'), 'inverse #5');

deepEqual(compat({
  modules: [
    'es.array.from-async',
    'es.array.sort',
    'es.array.to-spliced',
    'es.uint8-array.set-from-base64',
    'web.structured-clone',
    'web.url.constructor',
  ],
  targets: { ladybird: '2026.48.2' },
}), {
  list: [
    'es.array.to-spliced',
    'es.uint8-array.set-from-base64',
    'web.structured-clone',
  ],
  targets: {
    'es.array.to-spliced': { ladybird: '2026.48.2' },
    'es.uint8-array.set-from-base64': { ladybird: '2026.48.2' },
    'web.structured-clone': { ladybird: '2026.48.2' },
  },
}, 'ladybird target');

deepEqual(compat({
  modules: ['arrow-functions', 'shorthand-properties'],
  targets: { ladybird: '2026.48.2' },
  __external: true,
}).list, [], 'syntax for the ladybird target');

// the polyfill of the constructors already has these methods
for (const targets of [{ deno: '1.30' }, { gas: 'latest' }]) deepEqual(compat({
  modules: /^web\.url-search-params\./,
  targets,
}).list, ['web.url-search-params.constructor'], `methods of polyfilled constructors, ${ JSON.stringify(targets) }`);

// native constructors appeared in Cloudflare Workers with `size`, but without the `value` argument of the other methods
deepEqual(compat({
  modules: /^web\.url-search-params\./,
  targets: { cloudflare: '2022.10.30' },
}).list, [
  'web.url-search-params.constructor',
  'web.url-search-params.delete',
  'web.url-search-params.has',
], 'methods of constructors with a range of incomplete native versions');

echo(chalk.green('compat tool tested'));
