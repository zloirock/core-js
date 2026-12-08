// The Babel side of a build: which toolchain, which configuration, and which modules it is allowed
// to touch. `@rollup/plugin-babel` is what wires Babel into rollup - this module configures it
// rather than reimplementing the wiring.
import { shouldTransform } from '@core-js/unplugin';
import { babel } from '@rollup/plugin-babel';
import { createRequire } from 'node:module';
import { SUPPORTED_ENGINES } from './cells.mjs';
import { PACKAGE_JSON, isCoreJsModule, isExerciseChecker } from './paths.mjs';
import { TS_EXTENSION } from './ts-sources.mjs';

// absolute paths rather than bare names: Babel resolves a bare one from the FILE being compiled,
// which here is a library module deep in node_modules
const requireHere = createRequire(PACKAGE_JSON);
const PRESET = requireHere.resolve('@babel/preset-env');
const TYPESCRIPT = requireHere.resolve('@babel/plugin-transform-typescript');
const COREJS = requireHere.resolve('@core-js/babel-plugin');

const BABEL_EXTENSIONS = ['.js', '.mjs', '.cjs', '.ts', '.mts', '.cts'];

function isPlainTransformResult(result) {
  return Boolean(result)
    && typeof result === 'object'
    && typeof result.code === 'string'
    && (result.map === null || result.map === undefined)
    && Object.keys(result).every(key => key === 'code' || key === 'map');
}

// Reuse plain ES5 down-compilation across a group's unplugin phases without touching provider builds.
function withTransformCache(plugin, cache) {
  const { transform } = plugin;
  async function handler(code, id, options) {
    let byCode = cache.get(id);
    const hit = byCode?.get(code);
    if (hit) return { ...hit };
    const result = await transform.handler.call(this, code, id, options);
    if (isPlainTransformResult(result)) {
      if (!byCode) cache.set(id, byCode = new Map());
      byCode.set(code, Object.hasOwn(result, 'map') ? { code: result.code, map: result.map } : { code: result.code });
    }
    return result;
  }
  return { ...plugin, transform: { ...transform, handler } };
}

// The ES5 down-compile. `coreJs` turns the same pass into the babel-plugin PROVIDER build.
export function makeBabelPlugin(coreJs = null, cache = null) {
  if (coreJs && cache) throw new TypeError('makeBabelPlugin: cannot cache transforms with a core-js plugin');
  const provider = coreJs ? [[COREJS, coreJs]] : [];
  const plugin = babel({
    // `bundled` moves the helpers into a module the bundler creates, which no provider transforms,
    // so the polyfills they need leave the bundle while every gate stays green
    babelHelpers: 'inline',
    // Options below hardcode `configFile: false`, `babelrc: false`, `modules: false` and `inline` helpers,
    // so plugin-babel's uncached per-module preflight transform would only re-check fixed settings.
    skipPreflightCheck: true,
    extensions: BABEL_EXTENSIONS,
    filter: id => !isCoreJsModule(id) && shouldTransform(id),
    configFile: false,
    babelrc: false,
    sourceMaps: false,
    compact: false,
    presets: [[PRESET, { targets: SUPPORTED_ENGINES, useBuiltIns: false, modules: false }]],
    overrides: [
      { test: TS_EXTENSION, plugins: [[TYPESCRIPT, {}], ...provider] },
      { exclude: [TS_EXTENSION, isExerciseChecker], plugins: provider },
    ],
  });
  return cache ? withTransformCache(plugin, cache) : plugin;
}
