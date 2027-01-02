import { deepStrictEqual, ok, rejects, strictEqual, throws } from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { stripVTControlCharacters } from 'node:util';
import { createContext, runInContext, runInNewContext } from 'node:vm';
import builder from '@core-js/builder';
import { banner, getRolldownOptions } from '@core-js/builder/config.js';
import { assertES5 } from '../../scripts/assert-es5.mjs';

const { tmpdir } = os;
const { join } = path;

// Keep environment overrides and parent Browserslist configs out of the default-target cases.
delete process.env.BROWSERSLIST;
delete process.env.BROWSERSLIST_CONFIG;
process.env.BROWSERSLIST_ROOT_PATH = process.cwd();

const { script } = await builder({
  modules: 'actual',
  exclude: [/group-by/, 'es.typed-array.with'],
  targets: { node: 16 },
  format: 'esm',
});

ok(script.includes("import 'core-js/modules/es.error.cause.js';"), 'actual node 16 #1');
ok(script.includes("import 'core-js/modules/es.array.push.js';"), 'actual node 16 #2');
ok(script.includes("import 'core-js/modules/esnext.promise.all-keyed.js';"), 'actual node 16 #3');
ok(script.includes("import 'core-js/modules/web.structured-clone.js';"), 'actual node 16 #4');
ok(!script.includes("import 'core-js/modules/es.weak-set.constructor.js';"), 'actual node 16 #5');
ok(!script.includes("import 'core-js/modules/es.typed-array.with.js';"), 'actual node 16 #6');
ok(!script.includes("import 'core-js/modules/es.object.group-by.js';"), 'actual node 16 #7');
ok(!script.includes("import 'core-js/modules/esnext.string.dedent.js';"), 'actual node 16 #8');

async function build(options) {
  return (await builder(options)).script;
}

strictEqual(
  await build({ modules: 'es\\.math\\.a.*', exclude: 'es.math.(acosh|asinh)', format: 'esm' }),
  await build({ modules: 'es.math.atanh', format: 'esm' }),
  'string patterns select and exclude whole module names',
);
await rejects(builder({ modules: '', format: 'esm' }), { name: 'TypeError', message: '`modules` must be a non-empty string' });
await rejects(builder({ exclude: ['es.math.sign', 42], format: 'esm' }), {
  name: 'TypeError',
  message: '`exclude[1]` must be a string or RegExp (received 42)',
});

// eslint-disable-next-line sonarjs/stateful-regex -- the shadowed `g` beside `y` is the shape under test
const statefulFilter = Object.assign(/es\.math\.(?:acosh|asinh)$/gy, { lastIndex: 3 });

strictEqual(
  await build({ modules: statefulFilter, format: 'esm' }),
  await build({ modules: ['es.math.acosh', 'es.math.asinh'], format: 'esm' }),
  'modules: a RegExp filter carries no state between module names',
);
strictEqual(
  await build({ modules: /^es\.math\.a/, exclude: statefulFilter, format: 'esm' }),
  await build({ modules: 'es.math.atanh', format: 'esm' }),
  'exclude: a reused RegExp filter carries no state between module names',
);
strictEqual(statefulFilter.lastIndex, 3, 'a RegExp filter keeps its lastIndex');

strictEqual(
  await build({ targets: 'Android >= 5', format: 'esm' }),
  await build({ targets: { android: '37' }, format: 'esm' }),
  'mobile browserslist range includes all required polyfills',
);

ok((await build({
  modules: 'es.array.at',
  targets: 'supports es6-module',
  format: 'esm',
})).includes("import 'core-js/modules/es.array.at.js';"), 'supports query including Safari TP preserves older targets');

const allPolyfills = await build({ format: 'esm' });

strictEqual(await build({ exclude: null, format: 'esm' }), allPolyfills, 'exclude: null means no exclusions');
await rejects(builder({ exclude: '', format: 'esm' }), TypeError, 'an empty exclude string is invalid');

for (const targets of [{}, { esmodules: false }, 'kaios 2.5']) {
  strictEqual(await build({ targets, format: 'esm' }), allPolyfills, `empty targets: ${ JSON.stringify(targets) }`);
}

await rejects(builder({ modules: [], format: 'umd' }), { name: 'TypeError', message: 'Incorrect output type' }, 'an unknown format is rejected');

const outputDirectory = await fs.mkdtemp(join(tmpdir(), 'core-js-builder-output-'));
const moduleName = 'es.array.includes';
const filename = join(outputDirectory, 'nested', `${ moduleName }.js`);
const messages = [];
const consoleLog = console.log;
try {
  console.log = message => messages.push(stripVTControlCharacters(message));
  const plain = await build({ modules: moduleName });
  for (const nullOptions of [{ format: null }, { summary: null }, { summary: { comment: null, console: null } }]) {
    strictEqual(await build({ modules: moduleName, ...nullOptions }), plain, `${ JSON.stringify(nullOptions) } behaves like omitted options`);
  }
  const saved = await build({ modules: moduleName, filename, summary: { comment: true, console: { modules: true } } });
  strictEqual(await fs.readFile(filename, 'utf8'), saved, 'writes the returned bundle to the requested file');
  const array = runInNewContext(`delete Array.prototype.includes; delete Array.prototype.at;\n${ saved }\n[NaN]`);
  ok(array.includes(NaN), 'the bundle installs Array.prototype.includes');
  strictEqual(array.at, undefined, 'the bundle skips unselected modules');

  const body = plain.slice(banner.length + 1);
  ok(saved.includes(`/*\n * size: ${ (Buffer.byteLength(body) / 1024).toFixed(2) }KB */`), 'comment summary reports the size of the bundle body');
  ok(saved.includes(` * modules:\n * ${ moduleName }\n`), 'comment summary lists the selected module');
  deepStrictEqual(messages, [`bundling ${ filename }, modules:`, moduleName], 'console summary lists the selected module');

  const empty = await build({ modules: moduleName, exclude: moduleName, filename, summary: { console: { size: true } } });
  strictEqual(empty.trimEnd(), banner, 'an empty selection produces only the banner');
  const { size } = await fs.stat(filename);
  ok(messages.at(-1).endsWith(`, size: ${ (size / 1024).toFixed(2) }KB`), 'console summary reports the size of the saved file');

  // The banner is not ASCII: for some selection UTF-8 bytes and UTF-16 code units round to different sizes.
  const names = Array.from(allPolyfills.matchAll(/modules\/(?<name>.+)\.js'/g), ({ groups }) => groups.name);
  let sizeInBytes;
  for (let count = 1; count <= 64 && !sizeInBytes; count++) {
    const output = await build({ modules: names.slice(0, count), format: 'esm', summary: { console: { size: true } } });
    const bytes = (Buffer.byteLength(output) / 1024).toFixed(2);
    if (bytes !== (output.length / 1024).toFixed(2)) sizeInBytes = bytes;
  }
  ok(sizeInBytes, 'a selection whose size differs in bytes and in code units');
  ok(messages.at(-1).endsWith(`, size: ${ sizeInBytes }KB`), 'console summary counts UTF-8 bytes');
  await rejects(builder({ modules: [], filename: outputDirectory }), { path: outputDirectory }, 'a directory as the filename is rejected');
} finally {
  console.log = consoleLog;
  await fs.remove(outputDirectory);
}

// Rolldown warns about unresolved imports even though the resulting bundle is incomplete.
const options = getRolldownOptions('input.js', 'output.js');
throws(() => options.onLog('warn', { code: 'UNRESOLVED_IMPORT', message: 'dropped module' }, () => {
  throw new Error('delegated instead of failing');
}), /dropped module/, 'an unresolved import fails the build');

let delegated = null;
options.onLog('warn', { code: 'CIRCULAR_DEPENDENCY' }, (level, log) => delegated = log.code);
strictEqual(delegated, 'CIRCULAR_DEPENDENCY', 'other diagnostics reach the default handler');

const bundleOptions = { modules: ['es.object.group-by', 'es.array.at'], targets: { ie: 11 }, format: 'bundle' };

strictEqual(
  await build({ ...bundleOptions, format: 'cjs' }),
  `${ banner }\nrequire('core-js/modules/es.object.group-by');\nrequire('core-js/modules/es.array.at');\n`,
  'the cjs format emits require calls for the selected modules',
);

// Bash on Windows needs forward slashes
const nodePath = process.execPath.replaceAll(path.sep, '/');
const withoutAddons = `
  import build from '@core-js/builder';
  await build({ modules: 'es.array.at', format: 'esm' });
  await build({ modules: 'es.array.at', format: 'cjs' });
  await build({ modules: [] });
`;
await $({ quiet: true })`${ nodePath } --no-addons --input-type=module -e ${ withoutAddons }`;

function redirectTempDirectory(directory) {
  Object.assign(process.env, { TMPDIR: directory, TEMP: directory, TMP: directory });
}

// point the OS temporary directory at one the test owns, so both the location of the scratch files and their
// removal are observable - an unreachable one has to break the build, a writable one has to come back empty
const workingDirectory = process.cwd();
const restore = {
  TMPDIR: process.env.TMPDIR,
  TEMP: process.env.TEMP,
  TMP: process.env.TMP,
  BROWSERSLIST_ROOT_PATH: process.env.BROWSERSLIST_ROOT_PATH,
};
const sandbox = await fs.mkdtemp(join(tmpdir(), 'core-js-builder-test-'));
let bundle;
try {
  redirectTempDirectory(join(sandbox, 'missing'));
  await rejects(builder(bundleOptions), { code: 'ENOENT' }, 'bundle ie 11 #1');

  redirectTempDirectory(sandbox);
  strictEqual(tmpdir(), sandbox, 'bundle ie 11 #2');
  bundle = await build(bundleOptions);
  deepStrictEqual(await fs.readdir(sandbox), [], 'the builder removes its scratch files');

  const readableOptions = { ...bundleOptions, targets: { chrome: 80 }, minify: false };
  const readableBundle = await build(readableOptions);
  ok(readableBundle.includes('// modules/es.array.at.js\n'), 'a readable bundle labels modules with paths inside `core-js`');

  await fs.writeFile(join(sandbox, '.browserslistrc'), 'chrome 80');
  process.env.BROWSERSLIST_ROOT_PATH = sandbox;
  strictEqual(
    await build({ modules: [...bundleOptions.modules, 'es.array.includes'], configPath: sandbox, minify: false }),
    readableBundle,
    'configPath selects both modules and syntax',
  );

  // The OS temporary directory can be a relative path.
  process.chdir(sandbox);
  redirectTempDirectory('.');
  strictEqual(await build(readableOptions), readableBundle, 'a readable bundle does not depend on the working directory');
} finally {
  for (const [key, value] of Object.entries(restore)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    process.chdir(workingDirectory);
    await fs.remove(sandbox);
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
}

// SWC has its own Browserslist lookup, but only compat may read the project config
const modernOptions = { ...bundleOptions, targets: { chrome: 80 } };
const modernBundle = await build(modernOptions);
ok(modernBundle.includes('=>'), 'modern targets keep arrow functions');
ok(!bundle.includes('=>'), 'bundle ie 11 has no arrow functions');
try {
  process.env.BROWSERSLIST = 'ie 11';
  strictEqual(await build(modernOptions), modernBundle, 'a project config does not change a bundle with explicit targets');
  const pending = build({ modules: bundleOptions.modules });
  process.env.BROWSERSLIST = 'chrome 80';
  strictEqual(await pending, bundle, 'a build keeps the targets in effect when it started');
  strictEqual(await build({ modules: bundleOptions.modules }), modernBundle, 'omitted targets come from the project config');
  process.env.BROWSERSLIST = 'ie 11, chrome 80';
  strictEqual(await build({ modules: bundleOptions.modules }), bundle, 'the project config includes IE');
  strictEqual(await build({ modules: bundleOptions.modules, targets: { esmodules: 'intersect' } }), modernBundle, 'intersect narrows the project config');
  // SWC aborts the whole process on a config it cannot resolve
  process.env.BROWSERSLIST = '> 1% in my stats';
  strictEqual(await build(modernOptions), modernBundle, 'an unresolvable project config does not break a build with explicit targets');
  strictEqual(await build({ modules: bundleOptions.modules, ignoreBrowserslistConfig: true }), bundle, 'an ignored unresolvable project config does not break a build');
} finally {
  delete process.env.BROWSERSLIST;
}

// V8 < 4.7 parses shorthand `get` and `set` as accessors, a single one makes the whole bundle a syntax error
const shorthandAccessorName = /[,{]\s*(?:get|set)\s*[,}]/;
for (const minify of [true, false]) for (const [chrome, expected] of [[46, false], [47, true]]) {
  const code = await build({ modules: bundleOptions.modules, targets: { chrome }, minify });
  strictEqual(shorthandAccessorName.test(code), expected, `shorthand \`get\` and \`set\` for chrome ${ chrome }, minify: ${ minify }`);
}

// Rolldown prints astral characters as `\u{...}`: Firefox < 40 can't parse it, Rhino < 1.7.15 drops the backslash
for (const minify of [true, false]) for (const [targets, expected] of [
  [{ firefox: 39 }, false],
  [{ firefox: 40 }, !minify],
  [{ rhino: '1.7.14.1' }, false],
  [{ rhino: '1.7.15' }, !minify],
]) {
  const code = await build({ modules: 'es.regexp.escape', targets, minify });
  const body = code.slice(banner.length);
  const label = `for ${ JSON.stringify(targets) }, minify: ${ minify }`;
  strictEqual(code.includes('\\u{'), expected, `code point escapes ${ label }`);
  strictEqual(Buffer.byteLength(body), body.length, `ASCII body ${ label }`);
}

// Rolldown and SWC can emit syntax outside `ModernSyntax`, and IE 11 in CI accepts some of it, like `const`
for (const minify of [true, false]) {
  assertES5(await build({ modules: 'full', targets: { ie: 11 }, minify }), `full bundle for ie 11, minify: ${ minify }`);
}

const context = createContext({});

runInContext('delete Object.groupBy; delete Array.prototype.at;', context);
runInContext(bundle, context);

strictEqual(runInContext('typeof Object.groupBy', context), 'function', 'bundle ie 11 #3');
strictEqual(runInContext('typeof Array.prototype.at', context), 'function', 'bundle ie 11 #4');
strictEqual(runInContext('JSON.stringify(Object.groupBy([1, 2, 3], it => it % 2))', context), '{"0":[2],"1":[1,3]}', 'bundle ie 11 #5');
strictEqual(runInContext('[1, 2, 3].at(-1)', context), 3, 'bundle ie 11 #6');
strictEqual(runInContext('typeof structuredClone', context), 'undefined', 'bundle ie 11 #7');

// npm links node_modules/core-js to the workspace regardless of the workspace directory name.
// Rolldown expands Windows short names like `RUNNER~1` in link targets, `realpath` in the builder keeps them
const workspace = await fs.promises.realpath(await fs.mkdtemp(join(tmpdir(), 'core-js-builder-workspace-')));
try {
  const modules = join(workspace, 'app/node_modules');
  const builderDir = join(modules, '@core-js/builder');
  const polyfills = join(workspace, 'local-polyfills');
  await fs.copy('packages/core-js-builder', builderDir, { filter: file => path.basename(file) !== 'node_modules' });
  await fs.symlink(path.resolve('node_modules'), join(workspace, 'node_modules'), 'junction');
  await fs.copy('packages/core-js/package.json', join(polyfills, 'package.json'));
  await fs.outputFile(join(polyfills, 'modules/es.array.at.js'), "globalThis.loadedFrom = require('../internals/name');");
  await fs.outputFile(join(polyfills, 'internals/name.js'), "module.exports = 'local-polyfills';");
  await fs.symlink(polyfills, join(modules, 'core-js'), 'junction');

  const { default: workspaceBuilder } = await import(pathToFileURL(join(builderDir, 'index.js')));
  const { script: workspaceBundle } = await workspaceBuilder({ modules: 'es.array.at', targets: { ie: 11 } });
  const workspaceGlobal = createContext({});
  runInContext(workspaceBundle, workspaceGlobal);
  strictEqual(workspaceGlobal.loadedFrom, 'local-polyfills', 'bundle loads core-js from the linked workspace');

  // with this flag Node keeps the link in the resolved path, but Rolldown follows it
  const code = "import build from '@core-js/builder'; console.log((await build({ modules: 'es.array.at', targets: { chrome: 80 }, minify: false })).script);";
  const { stdout } = await $({ cwd: join(workspace, 'app'), quiet: true })`${ nodePath } --preserve-symlinks --input-type=module -e ${ code }`;
  strictEqual(/\/\/ .*name\.js/.exec(stdout)?.[0], '// internals/name.js', 'labels stay inside `core-js` with `--preserve-symlinks`');
} finally {
  try {
    await fs.remove(workspace);
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
}

echo(chalk.green('builder tested'));
