// The bundler adapters, one per tool: the caller supplies the plugins, the adapter returns
// Node-loadable output as text.
//
//   in   input    entry path, or - esbuild only - the esbuild input option itself
//        plugins  registered as given, in order
//        extra    inlineDynamic for one file (Rollup, Rolldown, Vite), splitDynamic for separate chunks
//   out  code     the entry
//        ext      its extension: .mjs by default, .cjs for esbuild and Farm
//        map      the sourcemap (Rollup, Vite)
//        chunks   the other scripts of a split build
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { withTmpDir } from './runtime.mjs';
import { closeRollupBundle, makeStrictWarn } from './warning-policy.mjs';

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

// Neither option has a default, and a missing one fails in silence: vite, rsbuild and farm fall back
// from `root` to the working directory, and `strictWarn` matches the plugin's warnings by `unpluginName`.
export function makeBundlers({ root, unpluginName }) {
  if (!root || !unpluginName) throw new Error('makeBundlers: `root` and `unpluginName` are required');
  const strictWarn = makeStrictWarn(unpluginName);

  async function webpackLike(name, compiler, input, plugins, { splitDynamic } = {}) {
    return withTmpDir(async dir => {
      const filename = 'out.mjs';
      const instance = compiler({
        mode: 'production',
        devtool: false,
        entry: input,
        output: { path: dir, filename, module: true, library: { type: 'module' }, ...splitDynamic && { chunkFilename: 'chunk-[id].mjs', chunkLoading: 'import' } },
        experiments: { outputModule: true },
        optimization: { minimize: false },
        plugins,
      });
      try {
        const stats = await promisify(instance.run.bind(instance))();
        for (const warning of stats.compilation.warnings) console.warn(`[${ name }] ${ warning.message }`);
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
    // no `extra`: without `splitting` esbuild emits one file for any input
    async esbuild(input, plugins = []) {
      const { build } = await import('esbuild');
      const result = await build({
        ...typeof input === 'string' ? { entryPoints: [input] } : input,
        plugins,
        bundle: true,
        write: false,
        format: 'cjs',
        platform: 'node',
      });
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
        return { code: entry.code, map: entry.map, chunks };
      } finally {
        await closeRollupBundle(bundle);
      }
    },

    async vite(input, plugins = [], { inlineDynamic } = {}) {
      const { build } = await import('vite');
      const result = await build({
        root,
        // not `silent`, which would drop the warnings `strictWarn` passes on
        logLevel: 'warn',
        build: {
          write: false,
          sourcemap: true,
          minify: false,
          lib: { entry: input, formats: ['es'] },
          commonjsOptions: { include: [/core-js/] },
          // vite bundles with rolldown, so the output option follows rolldown's spelling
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

    // rsbuild drives rspack: same chunk-loader semantics, plugin passed through unplugin's
    // rsbuild adapter
    async rsbuild(input, plugins = [], { splitDynamic } = {}) {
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
