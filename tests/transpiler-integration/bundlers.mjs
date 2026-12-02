// The bundler adapters, one entry per supported tool. The caller supplies the plugins it wants
// registered - unplugin's adapter for a bundler, or a sibling beside it - and gets the bundle back as
// text. The adapters configure Node-loadable output, including separate chunks for split cases,
// so `runner.mjs` can focus on the matrix.
//
// The shape as a table, because the eight do not share it exactly and a dropped option changes no
// result - it changes what a leg covers:
//
//   in   input    string entry path, or - esbuild only - the esbuild input option itself
//        plugins  registered as given, in order
//        extra    inlineDynamic for single-file cells, or splitDynamic for real chunk loaders
//   out  code     the entry, as text (every adapter)
//        ext      the entry extension (.mjs by default, .cjs for esbuild and Farm)
//        map      the output sourcemap (Rollup, Vite)
//        chunks   additional script outputs from split builds
//        dynamicImports  the entry's dynamic import targets (Rollup)
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { closeRollupBundle, makeStrictWarn } from './warning-policy.mjs';

async function withTmpDir(fn) {
  const dir = await mkdtemp(join(tmpdir(), 'core-js-bundlers-'));
  try {
    return await fn(dir);
  } finally {
    // its own `try`, per `tests/AGENTS.md`: a bundler still holding a file open is what raises here,
    // and the directory is under the system temp, which something other than this suite sweeps
    try {
      await rm(dir, { recursive: true, force: true });
    } catch (error) {
      console.warn(`could not remove ${ dir } - ${ error.message } (left behind on purpose)`);
    }
  }
}

async function readBundle(directory, entry, ext, splitDynamic) {
  const code = await readFile(join(directory, entry), 'utf8');
  if (!splitDynamic) return { code, ext };
  const files = await readdir(directory, { recursive: true });
  const chunks = await Promise.all(files.filter(name => name !== entry && /\.[cm]?js$/u.test(name)).map(async name => ({
    fileName: name,
    code: await readFile(join(directory, name), 'utf8'),
  })));
  return { code, ext, chunks };
}

// esbuild and the webpack family reject unresolved imports themselves. Print other warnings
// on both successful and failed compilations. esbuild's own logger is silent to avoid duplicates.
// The Rollup family delegates warning escalation to makeStrictWarn in warning-policy.mjs.
// Rsbuild and Farm use their own logging and error paths.
function reportWarnings(label, messages) {
  for (const message of messages) console.warn(`[${ label }] ${ message }`);
}

function esbuildWarning({ pluginName, text }) {
  return pluginName ? `[${ pluginName }] ${ text }` : text;
}

export function makeBundlers({
  // the directory vite, rsbuild and farm root their configuration at
  root,
  // the plugin name makeStrictWarn matches on, derived by the caller from an instance
  unpluginName,
} = {}) {
  // vite, rsbuild and farm all resolve from `root`, and each of them silently falls back to the
  // process working directory - which under `zxi cd` is whichever suite happens to be running
  if (!root) throw new Error('makeBundlers: `root` is required');
  // required rather than defaulted, because the plugin name comes from the caller: a default IS a
  // literal, and its drift is the silent kind
  if (!unpluginName) throw new Error('makeBundlers: `unpluginName` is required');
  const strictWarn = makeStrictWarn(unpluginName);

  async function webpackLike(name, compiler, input, plugins, { inlineDynamic, splitDynamic } = {}) {
    return withTmpDir(async dir => {
      const filename = 'out.mjs';
      const all = [...plugins];
      // Fold async chunks into the entry for inlineDynamic.
      if (inlineDynamic) all.push(new compiler.optimize.LimitChunkCountPlugin({ maxChunks: 1 }));
      const instance = compiler({
        mode: 'production',
        devtool: false,
        entry: input,
        output: { path: dir, filename, module: true, library: { type: 'module' }, ...splitDynamic && { chunkFilename: 'chunk-[id].mjs', chunkLoading: 'import' } },
        experiments: { outputModule: true },
        optimization: { minimize: false },
        plugins: all,
      });
      try {
        const stats = await promisify(instance.run.bind(instance))();
        if (stats.hasWarnings()) reportWarnings(name, stats.compilation.warnings.map(warning => warning.message));
        if (stats.hasErrors()) throw new Error(stats.compilation.errors[0].message);
      } finally {
        try {
          await promisify(instance.close.bind(instance))();
        } catch (error) {
          console.warn(`could not close ${ name } compiler: ${ error.message }`);
        }
      }
      return readBundle(dir, filename, '.mjs', splitDynamic);
    });
  }

  return {
    // `input` is an entry path, or the esbuild input option itself - `{ stdin: ... }` for a caller
    // that has the source in hand rather than on disk
    // No `extra`: without `splitting` esbuild emits ONE file for any input, so `inlineDynamic` is
    // already true of the output and there is nothing to wire. Declared in the table above rather than
    // taken and ignored - a parameter that is accepted and dropped reads as one that is honoured
    async esbuild(input, plugins = []) {
      const { build } = await import('esbuild');
      let result;
      try {
        result = await build({
          ...typeof input === 'string' ? { entryPoints: [input] } : input,
          plugins,
          bundle: true,
          write: false,
          // see `reportWarnings`: the line it prints is the one this suite controls
          logLevel: 'silent',
          // the runner loads what it built, and this suite takes the output of two of its tools as
          // CommonJS - this one and farm below - hence the extension that goes with it
          format: 'cjs',
          platform: 'node',
        });
      } catch (error) {
        reportWarnings('esbuild', (error.warnings ?? []).map(esbuildWarning));
        throw error;
      }
      reportWarnings('esbuild', result.warnings.map(esbuildWarning));
      return { code: result.outputFiles[0].text, ext: '.cjs' };
    },

    async rollup(input, plugins = [], { inlineDynamic, splitDynamic } = {}) {
      const { rollup } = await import('rollup');
      const nodeResolve = (await import('@rollup/plugin-node-resolve')).default;
      const commonjs = (await import('@rollup/plugin-commonjs')).default;
      const bundle = await rollup({
        input,
        plugins: [...plugins, nodeResolve(), commonjs()],
        onwarn: strictWarn,
      });
      try {
        const { output } = await bundle.generate({
          format: 'es',
          sourcemap: true,
          inlineDynamicImports: !!inlineDynamic,
          ...splitDynamic && { entryFileNames: 'bundle.mjs', chunkFileNames: 'chunk-[hash].mjs' },
        });
        const [entry] = output;
        const chunks = output.filter(item => item.type === 'chunk' && item !== entry);
        return { code: entry.code, map: entry.map, chunks, dynamicImports: entry.dynamicImports };
      } finally {
        await closeRollupBundle(bundle);
      }
    },

    async vite(input, plugins = [], { inlineDynamic } = {}) {
      const { build } = await import('vite');
      const result = await build({
        root,
        // `warn`, not `silent`: what a log level decides here is only whether what the handler below
        // hands back is printed or destroyed
        logLevel: 'warn',
        build: {
          write: false,
          sourcemap: true,
          minify: false,
          lib: { entry: input, formats: ['es'] },
          // the ids vite hands to its CommonJS interop: the inputs here need core-js alone
          commonjsOptions: { include: [/core-js/] },
          // vite bundles with rolldown, so the output option follows rolldown's spelling - and the
          // handler reaches it the same way. Reuse `strictWarn` so unresolved injections and
          // the plugin's own warnings fail the build under the same policy as Rollup and Rolldown.
          rollupOptions: { onwarn: strictWarn, ...inlineDynamic ? { output: { codeSplitting: false } } : {} },
        },
        resolve: { dedupe: ['core-js'] },
        plugins,
      });
      const [{ output }] = Array.isArray(result) ? result : [result];
      return { code: output[0].code, map: output[0].map };
    },

    async webpack(input, plugins = [], extra = {}) {
      const webpack = (await import('webpack')).default;
      return webpackLike('webpack', webpack, input, plugins, extra);
    },

    async rspack(input, plugins = [], extra = {}) {
      const { rspack } = await import('@rspack/core');
      return webpackLike('rspack', rspack, input, plugins, extra);
    },

    // Rsbuild drives Rspack and receives the plugin through unplugin's Rsbuild adapter.
    // The output targets Node, including any chunks emitted for dynamic imports.
    async rsbuild(input, plugins = [], { inlineDynamic, splitDynamic } = {}) {
      const { createRsbuild } = await import('@rsbuild/core');
      return withTmpDir(async dir => {
        const rsbuild = await createRsbuild({
          cwd: root,
          rsbuildConfig: {
            mode: 'production',
            logLevel: 'error',
            source: { entry: { index: input } },
            plugins,
            output: {
              target: 'node',
              distPath: { root: dir },
              filenameHash: false,
              minify: false,
              sourceMap: false,
            },
            performance: { chunkSplit: { strategy: 'all-in-one' } },
            tools: {
              rspack: async config => {
                config.output = { ...config.output, module: true, library: { type: 'module' } };
                if (splitDynamic) Object.assign(config.output, { chunkFilename: 'chunk-[id].mjs', chunkLoading: 'import' });
                config.experiments = { ...config.experiments, outputModule: true };
                // Fold async chunks into the entry for inlineDynamic.
                if (inlineDynamic) {
                  const { rspack } = await import('@rspack/core');
                  config.plugins.push(new rspack.optimize.LimitChunkCountPlugin({ maxChunks: 1 }));
                }
                return config;
              },
            },
          },
        });
        await rsbuild.build();
        return readBundle(dir, 'index.js', '.mjs', splitDynamic);
      });
    },

    async rolldown(input, plugins = [], { inlineDynamic } = {}) {
      const { build } = await import('rolldown');
      return withTmpDir(async dir => {
        const file = join(dir, 'out.mjs');
        await build({
          input,
          platform: 'node',
          treeshake: false,
          plugins,
          onwarn: strictWarn,
          output: {
            format: 'esm',
            file,
            externalLiveBindings: false,
            keepNames: true,
            // rolldown spells single-chunk output as `codeSplitting: false` and deprecated
            // `inlineDynamicImports`, which warns whenever the key is PRESENT - even set to `false`
            ...inlineDynamic && { codeSplitting: false },
          },
        });
        return { code: await readFile(file, 'utf8') };
      });
    },

    async farm(input, plugins = [], { splitDynamic } = {}) {
      const { build, NoopLogger } = await import('@farmfe/core');
      // farm's own logger for tests: silences the progress chatter like a hand-nulled `Logger`,
      // but THROWS a build error where the real one prints it and calls `process.exit`
      const silent = new NoopLogger();
      return withTmpDir(async dir => {
        await build({
          root,
          logger: silent,
          plugins,
          compilation: {
            input: { index: input },
            output: { path: dir, targetEnv: 'node', format: 'cjs' },
            minify: false,
            sourcemap: false,
            lazyCompilation: false,
            persistentCache: false,
            // Force a single file for cells that do not test the chunk loader.
            ...!splitDynamic && { partialBundling: { enforceResources: [{ name: 'index', test: ['.+'] }] } },
          },
          server: { hmr: false },
        });
        // Farm emits CommonJS in index.js. Use .cjs so Node selects the correct loader.
        return readBundle(dir, 'index.js', '.cjs', splitDynamic);
      });
    },
  };
}
