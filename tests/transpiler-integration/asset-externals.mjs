// Asset discovery and external loading belong to the real host's dependency graph.
import { strict as assert } from 'node:assert';
import { createRequire } from 'node:module';
import { mkdir, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { basename, join, resolve as resolvePath } from 'node:path';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import unplugin from '../../packages/core-js-unplugin/index.js';
import babelPlugin from '../../packages/core-js-babel-plugin/index.js';
import { WORKSPACE_ALIASES as aliases, compileWebpack, standaloneOptions as options, withTmpDir } from './runtime.mjs';
import { closeRollupBundle } from './warning-policy.mjs';
import { runInWorker } from '../transpiler-differential/realm-runner.mjs';

const root = resolvePath(import.meta.dirname, '../..');
const require = createRequire(import.meta.url);
const external = /^(?:@core-js\/pure|core-js)(?:\/|$)/;
const banner = 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);';
const externalRequireMessage = /\[core-js\].*injected require.*Bundle the core-js dependency/s;

function onlyEsbuildRequireErrors(error) {
  const errors = error?.errors;
  return Array.isArray(errors) && errors.length > 0
    && errors.every(entry => entry?.pluginName === 'core-js-unplugin:pre' && externalRequireMessage.test(entry.text));
}

function onlyRequireErrors(error) {
  const errors = error?.errors;
  return Array.isArray(errors) && errors.length > 0
    && errors.every(entry => externalRequireMessage.test(entry?.message ?? String(entry)));
}

assert.equal(
  onlyRequireErrors({ errors: [{ message: '[core-js] injected require("x"). Bundle the core-js dependency' }, { message: 'unrelated failure' }] }),
  false,
);

// Prove both that the polyfill runs without native Array#at and that it stayed external
// rather than getting bundled into the output file.
async function assertExternalAt(file, method) {
  assert.equal(await runInWorker(file, { strip: true, stripGlobals: [] }), 'OK|2|[]');
  const contents = await readFile(file, 'utf8');
  const specifier = method === 'usage-pure' ? /@core-js\/pure\/[^\s"'`]+/u : /core-js\/modules\/[^\s"'`]+/u;
  assert.match(contents, specifier, `${ file }: must keep an external core-js specifier`);
  await withTmpDir(async isolated => {
    // Shadow the target package via self-resolution so an ancestor node_modules (e.g. TMPDIR=$PWD)
    // cannot satisfy the external import or require.
    await writeFile(join(isolated, 'package.json'), JSON.stringify({
      name: method === 'usage-pure' ? '@core-js/pure' : 'core-js',
      exports: {},
    }));
    const copy = join(isolated, 'out.mjs');
    await writeFile(copy, contents);
    assert.equal(
      await runInWorker(copy, { strip: true, stripGlobals: [] }),
      'ERR|Error',
      `${ file }: must fail to resolve its external core-js dependency without node_modules`,
    );
  }, 'core-js-external-check-');
}

export async function assetExternals(run) {
  await withTmpDir(async temp => {
    const dir = await realpath(temp);
    await symlink(join(root, 'node_modules'), join(dir, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
    const esbuild = await import('esbuild');
    const rolldown = await import('rolldown');
    const vite = await import('vite');
    const { transformAsync } = require('@babel/core');
    const compilers = { webpack: require('webpack'), rspack: require('@rspack/core') };
    await writeFile(join(dir, 'legacy.cjs'), 'module.exports = xs => xs.at(-1);');
    await writeFile(join(dir, 'entry.mjs'), 'import read from "./legacy.cjs"; export const r = read([1, 2]); export const effects = [];');
    const modules = ['es.object.to-string', 'es.array.from', 'es.string.iterator'];
    const fixture = join(root, 'tests/transpiler-fixtures/entry-global/audit-entry-optional-call-require/input.mjs');
    const optionalEntry = await readFile(fixture, 'utf8');
    const entryOptions = options('entry-global');
    async function babelEntry(input, opts) {
      return (await transformAsync(input, { filename: fixture, configFile: false, babelrc: false, plugins: [[babelPlugin, opts]] })).code;
    }
    const importedMethod = await readFile(join(root, 'tests/transpiler-fixtures/usage-pure/static-writer-calls/conditional-imported-method/input.mjs'), 'utf8');
    for (const host of ['babel', 'unplugin']) await run(`rolldown/${ host }/conditionally deleted pure static`, async () => {
      const input = join(dir, 'conditional-map.mjs');
      const opts = options('usage-pure');
      for (const entry of ['map/constructor', 'map']) {
        const source = importedMethod.replace('actual/map/constructor', `actual/${ entry }`);
        await writeFile(input, host === 'babel' ? await babelEntry(source, opts) : source);
        const { output } = await rolldown.build({
          input,
          write: false,
          plugins: host === 'unplugin' ? [unplugin.rolldown(opts)] : [],
          output: { format: 'iife', name: 'fixture' },
        });
        for (const flag of [false, true]) {
          const observed = runInNewContext(`delete Map.groupBy;\n${ output[0].code }\nJSON.stringify(fixture.result);`, { flag });
          const expected = entry === 'map' && !flag ? [true, 'callable', 'a', true, 1] : [false, 'absent', null, false, 0];
          assert.equal(observed, JSON.stringify(expected), `${ entry }/delete=${ flag }`);
        }
      }
    });
    await run('esbuild/optional entry preserves the host loader', async () => {
      const input = join(dir, 'optional.cjs');
      const buildOptions = { entryPoints: [input], bundle: true, platform: 'browser', format: 'iife', write: false, metafile: true, logLevel: 'silent' };
      // The original call establishes whether this esbuild links optional dependencies in a browser build.
      let linksOptional;
      for (const adapter of ['source', 'babel', 'unplugin']) for (const kind of ['optional', 'required', 'filtered']) {
        if (adapter === 'source' && kind === 'filtered') continue;
        const source = kind === 'required' ? optionalEntry.replace('require?.(', 'require(') : optionalEntry;
        const opts = kind === 'filtered' ? { ...entryOptions, exclude: modules } : entryOptions;
        await writeFile(input, adapter === 'babel' ? await babelEntry(source, opts) : source);
        const plugins = adapter === 'unplugin' ? [unplugin.esbuild(opts)] : [];
        const { metafile, outputFiles } = await esbuild.build({ ...buildOptions, plugins });
        const inputs = Object.keys(metafile.inputs);
        function linked(name) { return inputs.some(id => id.endsWith(`/modules/${ name }.js`)); }
        if (adapter === 'source' && kind === 'optional') linksOptional = linked('es.array.from');
        const bundled = kind === 'required' || kind === 'optional' && linksOptional;
        for (const name of modules) assert.equal(linked(name), bundled, `${ adapter }/${ kind }/${ name }`);
        const code = `delete Array.from;\n${ outputFiles[0].text }\nArray.from?.([7])?.[0]`;
        const calls = [];
        assert.equal(runInNewContext(code, { require: id => calls.push(id) }), bundled ? 7 : undefined);
        const delegated = adapter === 'source' ? ['core-js/actual/array/from'] : modules.map(name => `core-js/modules/${ name }`);
        assert.deepEqual(calls, kind === 'optional' && !bundled ? delegated : []);
        assert.equal(runInNewContext(code, { require: null }), bundled ? 7 : undefined);
        if (kind === 'optional' && !bundled) assert.throws(() => runInNewContext(code), { name: 'ReferenceError' });
        if (adapter === 'unplugin' && kind !== 'filtered') {
          const externalOptions = { ...buildOptions, format: 'esm', external: ['core-js/*'], plugins };
          if (kind === 'required') await assert.rejects(() => esbuild.build(externalOptions), onlyEsbuildRequireErrors);
          else await esbuild.build(externalOptions);
        }
      }
    });
    await run('absolute ESM imports select the project installation', async () => {
      const project = join(dir, 'absolute-project');
      const nested = join(project, 'nested');
      const name = 'entry-package';
      const leaf = process.platform === 'win32' ? 'from#%.mjs' : 'from#%?.mjs';
      const manifest = JSON.stringify({ name, exports: { './actual/array/from': `./${ encodeURIComponent(leaf) }` } });
      for (const [base, value] of [[project, 17], [nested, 23]]) {
        const pkg = join(base, 'node_modules', name);
        await mkdir(pkg, { recursive: true });
        await writeFile(join(pkg, 'package.json'), manifest);
        await writeFile(join(pkg, leaf), `export default () => ${ value };`);
      }
      const entry = join(nested, 'app.mjs');
      const source = 'export const r = Array.from([3]); export const effects = [];';
      const opts = { ...options('usage-pure'), mode: 'actual', package: name, absoluteImports: true };
      const config = { filename: entry, babelrc: false, configFile: false, plugins: [[babelPlugin, opts]] };
      const cwd = process.cwd();
      try {
        process.chdir(project);
        await writeFile(entry, (await transformAsync(source, config)).code);
        assert.equal(await runInWorker(entry, { strip: true, stripGlobals: [] }), 'OK|17|[]');
        const outputs = new Map();
        for (const host of ['esbuild', 'rollup', 'webpack', 'rspack']) for (const adapter of ['author', 'babel', 'unplugin']) {
          if (adapter === 'author' && host !== 'esbuild') continue;
          const filename = `${ host }-${ adapter }.mjs`;
          const outfile = join(project, filename);
          let code = source;
          if (adapter === 'author') code = `import from from '${ name }/actual/array/from'; export const r = from([3]); export const effects = [];`;
          else if (adapter === 'babel') {
            const caller = { name: { rollup: '@rollup/plugin-babel', webpack: 'babel-loader' }[host] ?? host };
            ({ code } = await transformAsync(source, { ...config, caller }));
          }
          await writeFile(entry, code);
          const plugins = adapter === 'unplugin' ? [unplugin[host](opts)] : [];
          if (host === 'esbuild') await esbuild.build({ entryPoints: [entry], outfile, bundle: true, platform: 'browser', format: 'esm', plugins });
          else if (host === 'rollup') {
            const bundle = await require('rollup').rollup({ input: entry, plugins });
            try {
              await bundle.write({ file: outfile, format: 'es' });
            } finally {
              await closeRollupBundle(bundle);
            }
          } else await compileWebpack(compilers[host]({
            mode: 'development',
            devtool: false,
            target: 'web',
            entry,
            plugins,
            experiments: { outputModule: true },
            output: { path: project, filename, module: true, library: { type: 'module' } },
          }));
          outputs.set(outfile, adapter === 'author' ? 23 : 17);
        }
        await rm(join(project, 'node_modules'), { recursive: true });
        await rm(join(nested, 'node_modules'), { recursive: true });
        for (const [outfile, value] of outputs) {
          assert.equal(await runInWorker(outfile, { strip: true, stripGlobals: [] }), `OK|${ value }|[]`, outfile);
        }
      } finally {
        process.chdir(cwd);
      }
    });
    await run('esbuild/late external entry uses dynamic imports', async () => {
      const input = join(dir, 'late-entry.mjs');
      const outfile = join(dir, 'late-external.mjs');
      await writeFile(input, `export const effects = [typeof Array.from]; await import('core-js/actual/array/from');
        export const r = Array.from([7])[0];`);
      const result = await esbuild.build({
        entryPoints: [input],
        outfile,
        bundle: true,
        platform: 'node',
        format: 'esm',
        metafile: true,
        external: ['core-js/*'],
        plugins: [unplugin.esbuild(entryOptions)],
      });
      const [{ imports }] = Object.values(result.metafile.outputs);
      assert.deepEqual(imports.map(({ kind, path }) => [kind, path]), modules.map(name => ['dynamic-import', `core-js/modules/${ name }`]));
      assert.equal(await runInWorker(outfile, { strip: true, stripGlobals: [] }), 'OK|7|["undefined"]');
    });
    for (const host of ['webpack', 'rspack']) for (const filtered of [false, true]) {
      await run(`${ host }/Babel optional entry/${ filtered ? 'filtered' : 'linked' }`, async () => {
        const code = await babelEntry(optionalEntry, filtered ? { ...entryOptions, exclude: modules } : entryOptions);
        const read = filtered ? 'typeof Array.from' : 'Array.from([7])[0]';
        const filename = `babel-optional-${ host }.mjs`;
        const entry = join(dir, 'babel-optional-entry.mjs');
        await writeFile(join(dir, 'babel-optional.cjs'), `${ code }\nmodule.exports = ${ read };`);
        await writeFile(entry, 'export { default as r } from "./babel-optional.cjs"; export const effects = [];');
        const stats = await compileWebpack(compilers[host]({
          mode: 'development',
          devtool: false,
          target: 'web',
          entry,
          experiments: { outputModule: true },
          output: { path: dir, filename, module: true, library: { type: 'module' } },
        }));
        assert.doesNotMatch(stats.toString({ all: false, warnings: true }), /Critical dependency: require function/);
        assert.equal(await runInWorker(join(dir, filename), { strip: true, stripGlobals: [] }), filtered ? 'OK|"undefined"|[]' : 'OK|7|[]');
      });
    }
    for (const scenario of ['refused', 'loader', 'mixed errors']) {
      await run(`esbuild/implicit neutral ESM/file namespace/${ scenario }`, async () => {
        const file = join(dir, 'neutral.mjs');
        function compile() {
          return esbuild.build({
            entryPoints: [join(dir, 'entry.mjs')],
            bundle: true,
            platform: 'neutral',
            outfile: file,
            logLevel: 'silent',
            banner: scenario === 'loader' ? { js: 'import { createRequire } from "node:module"; const { load: require } = { load: createRequire(import.meta.url) };' } : undefined,
            plugins: [unplugin.esbuild(options('usage-pure')), { name: 'external-from-file', setup(build) {
              build.onResolve({ filter: external, namespace: 'file' }, ({ path }) => ({ path, external: true }));
              if (scenario === 'mixed errors') build.onEnd(() => ({ errors: [{ text: 'independent onEnd failure' }] }));
            } }],
          });
        }
        if (scenario === 'refused') await assert.rejects(compile, onlyEsbuildRequireErrors);
        else if (scenario === 'mixed errors') await assert.rejects(compile, error => {
          const diagnostics = error.errors.map(entry => onlyEsbuildRequireErrors({ errors: [entry] })
            ? 'core-js refusal' : `${ entry.pluginName }: ${ entry.text }`);
          assert.deepEqual(diagnostics.sort(), ['core-js refusal', 'external-from-file: independent onEnd failure']);
          return !onlyEsbuildRequireErrors(error);
        });
        else {
          await compile();
          await assertExternalAt(file, 'usage-pure');
        }
      });
    }
    for (const host of ['esbuild', 'rolldown', 'vite', 'webpack', 'rspack']) {
      for (const method of ['usage-global', 'usage-pure']) {
        for (const compatible of [false, true]) {
          await run(`${ host }/${ method }/external CJS in ESM/${ compatible ? 'loader' : 'refused' }`, async () => {
            const out = join(dir, `${ host }-${ method }-${ compatible }`);
            await mkdir(out);
            const file = join(out, 'out.mjs');
            async function build() {
              if (host === 'esbuild') return esbuild.build({
                entryPoints: [join(dir, 'entry.mjs')],
                bundle: true,
                outfile: file,
                format: 'esm',
                platform: 'node',
                packages: 'external',
                banner: compatible ? { js: banner } : undefined,
                plugins: [unplugin.esbuild(options(method))],
                logLevel: 'silent',
              });
              if (host === 'rolldown') {
                const bundle = await rolldown.rolldown({
                  input: join(dir, 'entry.mjs'),
                  external: id => external.test(id),
                  platform: compatible ? 'node' : 'neutral',
                  plugins: [unplugin.rolldown(options(method))],
                });
                try {
                  return await bundle.write({ file, format: 'es' });
                } finally {
                  await bundle.close();
                }
              }
              if (host === 'vite') return vite.build({
                root: dir,
                configFile: false,
                logLevel: 'silent',
                plugins: [unplugin.vite(options(method))],
                build: {
                  outDir: out,
                  minify: false,
                  lib: { entry: join(dir, 'entry.mjs'), formats: ['es'], fileName: () => 'out.mjs' },
                  rolldownOptions: { external: id => external.test(id) || compatible && id.startsWith('node:'), platform: compatible ? 'node' : 'neutral' },
                },
              });
              return compileWebpack(compilers[host]({
                mode: 'development',
                devtool: false,
                entry: join(dir, 'entry.mjs'),
                target: 'node',
                experiments: { outputModule: true },
                externals: [external],
                externalsType: compatible ? 'node-commonjs' : 'import',
                output: { path: out, filename: 'out.mjs', module: true, library: { type: 'module' } },
                plugins: [unplugin[host](options(method))],
              }));
            }
            if (!compatible) {
              await assert.rejects(build, host === 'esbuild' ? onlyEsbuildRequireErrors : onlyRequireErrors);
            } else {
              await build();
              await assertExternalAt(file, method);
            }
          });
        }
      }
    }
    for (const host of ['webpack', 'rspack']) for (const method of ['usage-global', 'usage-pure']) {
      // Side-effect `usage-global` imports have no default member; only `usage-pure` distinguishes `default` from `whole`.
      for (const member of method === 'usage-pure' ? [false, true] : [false]) {
        await run(`${ host }/${ method }/external namespace/${ member ? 'default' : 'whole' }`, async () => {
          const out = join(dir, `${ host }-${ method }-namespace-${ member }`);
          const compiler = compilers[host]({
            mode: 'development',
            devtool: false,
            entry: join(dir, 'entry.mjs'),
            target: 'node',
            experiments: { outputModule: true },
            externalsType: 'module',
            // eslint-disable-next-line promise/prefer-await-to-callbacks -- webpack and rspack external resolver protocol
            externals: [({ request }, callback) => callback(null, external.test(request)
              ? member ? [request, 'default'] : request : undefined)],
            output: { path: out, filename: 'out.mjs', module: true, library: { type: 'module' } },
            plugins: [unplugin[host]({ ...options(method), phase: 'pre+post' })],
          });
          if (method === 'usage-pure' && !member) await assert.rejects(() => compileWebpack(compiler), onlyRequireErrors);
          else {
            await compileWebpack(compiler);
            await assertExternalAt(join(out, 'out.mjs'), method);
          }
        });
      }
    }
    for (const host of ['webpack', 'vite']) for (const leg of ['babel', 'unplugin']) {
      await run(`${ host }/${ leg }/asset and worker URL discovery`, async () => {
        const input = join(dir, `assets-${ host }-${ leg }`);
        const out = join(input, 'dist');
        await mkdir(input);
        await writeFile(join(input, 'logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg"><text>asset-marker</text></svg>');
        // Importing a sibling module proves the bundler compiled `worker.js` as a Worker entry
        // rather than emitting a raw file copy through plain `new URL(...)`.
        await writeFile(join(input, 'worker-dep.js'), 'export const marker = "worker-marker";');
        await writeFile(join(input, 'worker.js'), 'import { marker } from "./worker-dep.js";\npostMessage(marker);');
        let code = 'export const asset = new URL(`./logo.svg`, import.meta.url);\n'
          + 'export const worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });';
        const opts = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
        if (leg === 'babel') ({ code } = await transformAsync(code, {
          configFile: false,
          babelrc: false,
          filename: join(input, 'entry.mjs'),
          plugins: [[babelPlugin, opts]],
        }));
        const entry = join(input, 'entry.mjs');
        await writeFile(entry, code);
        let files;
        if (host === 'vite') {
          const result = await vite.build({
            root: input,
            configFile: false,
            logLevel: 'silent',
            base: './',
            resolve: { alias: aliases },
            plugins: leg === 'unplugin' ? [unplugin.vite(opts)] : [],
            build: { outDir: out, minify: false, assetsInlineLimit: 0, rolldownOptions: { input: entry } },
          });
          files = (Array.isArray(result) ? result : [result]).flatMap(build => build.output);
        } else {
          const compiler = require('webpack')({
            mode: 'development',
            devtool: false,
            entry,
            resolve: { alias: aliases },
            experiments: { outputModule: true },
            output: { path: out, filename: 'out.mjs', module: true, library: { type: 'module' } },
            plugins: leg === 'unplugin' ? [unplugin.webpack(opts)] : [],
          });
          compiler.hooks.done.tap('asset-result', stats => {
            files = stats.compilation.getAssets().map(asset => ({ fileName: asset.name, isEntry: asset.name === 'out.mjs' }));
          });
          await compileWebpack(compiler);
        }
        const entries = await Promise.all(files.map(async file => ({
          ...file,
          contents: await readFile(join(out, file.fileName), 'utf8'),
        })));
        const entryFiles = entries.filter(file => file.isEntry);
        assert.equal(entryFiles.length, 1, 'one entry chunk is emitted');
        const [entryFile] = entryFiles;
        const svgFiles = entries.filter(file => file.fileName.endsWith('.svg'));
        assert.equal(svgFiles.length, 1, 'one svg asset is emitted');
        assert.ok(svgFiles[0].contents.includes('asset-marker'), 'the emitted svg asset is the source asset');
        assert.ok(entryFile.contents.includes(basename(svgFiles[0].fileName)), 'the entry references the emitted svg asset');
        const workerFiles = entries.filter(file => file !== entryFile && /\.[cm]?js$/u.test(file.fileName) && file.contents.includes('worker-marker'));
        assert.equal(workerFiles.length, 1, 'one separate bundled worker chunk contains the imported worker marker');
        assert.doesNotMatch(workerFiles[0].contents, /\bfrom\s+["']\.\/worker-dep\.js["']/u, 'the worker chunk bundles its dependency instead of copying source');
        assert.ok(!entryFile.contents.includes('worker-marker'), 'the worker body is not inlined into the entry chunk');
        assert.ok(entryFile.contents.includes(basename(workerFiles[0].fileName)), 'the entry references the emitted worker chunk');
        assert.ok(entries.every(file => !file.contents.includes(pathToFileURL(input).href)), 'no build-machine URL leaks into the bundle');
      });
    }
  }, 'core-js-asset-externals-');
}
