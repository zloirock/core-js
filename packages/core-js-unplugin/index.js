import { createUnplugin } from 'unplugin';
import createPlugin from './internals/plugin.js';
import { splitOption } from './internals/plugin-helpers.js';
import { moduleIdLanguage, stripQueryHash } from '@core-js/polyfill-provider/helpers/path-normalize';
import { brand } from '@core-js/polyfill-provider/helpers/error-tag';
import { esbuildSetup, webpackModuleType } from './internals/host-loading.js';
import { externalRequireHooks, webpackExternalRequires } from './internals/external-requires.js';
import {
  isHtmlProxyScript,
  isSfcScriptBlock,
  isSfcSourceFile,
  isViteAssetQuery,
  parseModuleId,
} from './internals/sfc-shapes.js';

// `enforce` says where this sub-plugin sits against the framework plugins that COMPILE an SFC: at
// `pre` such an id still holds the author's markup, at `post` the JavaScript they turned it into.
// It is the only phase-dependent input here; every other rule is a language fact of the id.
export function shouldTransform(id, enforce = 'pre') {
  if (id.includes('\0')) return false;
  const compiled = enforce === 'post';
  const parsed = parseModuleId(id);
  const { path, params, hash } = parsed;
  // Rollup appends these markers to proxy module ids. A fragment can contain the same text.
  const resource = hash ? id.slice(0, -hash.length) : id;
  if (resource.includes('?commonjs-') || resource.includes('?commonjsExternal')) return false;
  // Vite asset imports: resolved body isn't user JS even if the path looks like one
  if (isViteAssetQuery(params)) return false;
  // a real JS/TS source file by extension, `.d.ts` declarations excluded - the language canon
  // answers both, case-insensitively, and is the same answer the parser's dialect is read from
  if (moduleIdLanguage(path)) return true;
  if (isHtmlProxyScript(params)) return true;
  // a framework SOURCE file's bare id, once its own plugin has compiled it into a module
  if (compiled && isSfcSourceFile(parsed)) return true;
  return isSfcScriptBlock(params, { compiled });
}

const VALID_PHASES = new Set(['pre', 'post', 'pre+post']);

// Bun and esbuild have no interleaving slot around a sibling component compiler.
// Their pre+post request therefore becomes one pass, with a warning; even at post,
// raw component ids remain excluded. Ordered hosts keep separate pre/post hooks.
const PRE_POST_UNSAFE_BUNDLERS = new Set(['bun', 'esbuild']);

// `phase` controls when the plugin runs. See index.d.ts for the full trade-off matrix.
// `entry-global` is pinned to pre so `import 'core-js'` is seen before siblings transform it.
const unplugin = createUnplugin((options, meta) => {
  const [phase, rest] = splitOption(options ?? {}, 'phase');
  const isEntryGlobal = rest.method === 'entry-global';

  // treat explicit `null` like `undefined` so `{ phase: cond ? 'post' : null }` falls back.
  // explicit `'pre'` is also accepted as a no-op (matches the d.ts contract: `phase?: 'pre'`)
  if (isEntryGlobal && phase !== undefined && phase !== null && phase !== 'pre') {
    throw new TypeError(brand('`phase` option is not supported for `entry-global` - it always runs at pre'));
  }

  const effective = isEntryGlobal ? 'pre' : phase ?? 'pre';
  if (!VALID_PHASES.has(effective)) {
    // show the string value quoted, otherwise show its type - avoids JSON.stringify
    // blowing up on BigInt, circular objects, Symbol, etc.
    const got = typeof phase === 'string' ? `'${ phase }'` : typeof phase;
    throw new TypeError(brand(`invalid \`phase\` option: ${ got } - expected 'pre', 'post', or 'pre+post'`));
  }

  // A phase label cannot turn esbuild/Bun's raw onLoad input into compiled code.
  // Keep the single-pass fallback observable without broadening its admission.
  const bundler = meta?.framework;
  const fallbackToPost = effective === 'pre+post' && PRE_POST_UNSAFE_BUNDLERS.has(bundler);
  if (fallbackToPost) {
    // eslint-disable-next-line no-console -- one-time bundler-specific cadence warning
    console.warn(brand(`\`phase: 'pre+post'\` is not reliably honored on \`${ bundler }\` (upstream sibling-ordering gap); falling back to single-mode 'post'`));
  }
  const resolvedPhase = fallbackToPost ? 'post' : effective;
  const plugin = createPlugin({ ...rest, bundler });
  const webpackLike = bundler === 'webpack' || bundler === 'rspack' || bundler === 'rsbuild';
  const externalESM = bundler === 'vite' || bundler === 'rolldown';
  let viteCacheRoot;
  let viteServe = false;

  function stage(enforce, pass, compiledOnly = false) {
    const admissionPhase = PRE_POST_UNSAFE_BUNDLERS.has(bundler) ? 'pre' : enforce;
    // core-js's own modules are refused here rather than in the transform: webpack then attaches no
    // loader to them, esbuild and Bun read no file. Checked last, after the cheaper refusals. webpack
    // asks before a `NormalModuleReplacementPlugin` matching the resolved path swaps the file, so a user
    // file put in place of a core-js module that way stays untransformed - by the owner's decision, that
    // setup is the user's to fix
    function include(id, filePhase = admissionPhase) {
      return (!viteCacheRoot || !stripQueryHash(id).replaceAll('\\', '/').startsWith(viteCacheRoot))
        // eslint-disable-next-line unicorn/no-unnecessary-default-arguments -- compiled-only files must skip the pre phase
        && shouldTransform(id, filePhase) && (!compiledOnly || !shouldTransform(id, 'pre'))
        && !plugin.isCoreJSFile(id);
    }
    // Vite 6+ names the environment; earlier versions distinguish SSR via hook options.
    function environmentOf(context, hookOptions) {
      return context?.environment?.name ?? (hookOptions?.ssr ? 'ssr' : '');
    }
    // plugin.transform reports a parse failure through the `warn` of the context it is called
    // with and throws without one, so forward the bundler's context.
    function transform(code, id, hookOptions) {
      const environment = environmentOf(this, hookOptions);
      const moduleType = webpackLike ? webpackModuleType(this) : undefined;
      if (moduleType === null) return null;
      // Vite dev gives all transform hooks of one request the same context, even if another
      // generation of this module finishes first. Build hosts pair phases by module id.
      const host = { moduleType, loader: hookOptions?.loader, request: viteServe ? this : undefined };
      if (webpackLike || externalESM || hookOptions?.validateRequires) {
        host.onRequire = (source, value) => { (host.requires ??= []).push([source, value]); };
      }
      const result = plugin.transform.call(this, code, id, pass, environment, host);
      const { requires } = host;
      if (webpackLike) {
        const { _module: module } = this?.getNativeBuildContext?.().loaderContext ?? {};
        if (module?.buildInfo) module.buildInfo.coreJSRequires = requires;
      } else if (externalESM && !host.stale && (requires || this?.getModuleInfo?.(id)?.meta.coreJSRequires?.length)) {
        return {
          ...result ?? { code, map: null },
          meta: { coreJSRequires: requires ?? [] },
        };
      }
      // eslint-disable-next-line promise/prefer-await-to-then -- only esbuild is async; keep other transform hooks synchronous
      return hookOptions?.validateRequires ? hookOptions.validateRequires(requires).then(() => result) : result;
    }
    return {
      name: `${ plugin.name }:${ enforce }`,
      enforce,
      transformInclude: include,
      // Optimized dependency chunks can contain core-js itself. Their generated paths no
      // longer carry package ownership, and Vite owns their already-bundled dependency graph.
      vite: {
        configResolved(config) {
          viteCacheRoot = `${ config.cacheDir.replaceAll('\\', '/').replace(/\/$/, '') }/`;
          viteServe = config.command === 'serve';
        },
        ...pass === 'pre' && { transform(code, id, hookOptions) {
          if (include(id)) return transform.call(this, code, id, hookOptions);
          // The component compiler owns the raw source. Remember only which dev request
          // arrived so its late post cannot publish metadata over a newer compile.
          if (viteServe && include(id, 'post')) plugin.beginSnapshot(id, environmentOf(this, hookOptions), this);
        } },
      },
      // rollup / rolldown ignore the vite-style top-level `enforce` (upstream maps it for
      // webpack-family rules, farm priorities and vite's plugin sorting, but its rollup
      // conversion leaves the field foreign) - without ordering, `pre+post` degenerates to two
      // adjacent passes that never straddle sibling plugins. express the ordering there with
      // the per-hook object form (`transform: { order, handler }`), which rollup >= 3 /
      // rolldown honor natively and upstream's hook normalization passes through
      ...bundler === 'esbuild' ? { esbuild: { setup: esbuildSetup(include, transform) } } : {
        transform: bundler === 'rollup' || bundler === 'rolldown'
          ? { order: enforce, handler: transform }
          : transform,
      },
    };
  }

  // bound snapshot retention in long-running dev servers. attach to the last sub-plugin -
  // unplugin invokes buildEnd / watchChange once per plugin instance:
  //   `buildEnd`     - clear all pre-pass snapshots when the build ends (Vite watch,
  //                    HMR rebuilds, programmatic stop). prevents unbounded accumulation
  //                    when a post pass was skipped for some id (tree-shake, sibling bail)
  //   `watchChange`  - per-file invalidation when a file is edited/added/removed during
  //                    dev. drops only the changed file's snapshot so other files' state
  //                    survives. without this, HMR sessions accumulated orphan snapshots
  // standalone `phase: 'post'` MUST dispatch `pass='post'` (not `'single'`) so the post-only
  // machinery activates: snapshot pickup and rest-sentinel recognition of prior output.
  // standalone `phase: 'pre'` stays at `pass='single'` - 'pre' would enable `deferImports`
  // expecting a follow-up post pass that never comes
  const subs = resolvedPhase === 'pre+post'
    ? [stage('pre', 'pre'), stage('post', 'post')]
    : [stage(resolvedPhase, resolvedPhase === 'post' ? 'post' : 'single')];
  // Components reach pre as markup. Give only those ids a post slot after their compiler;
  // ordinary JS keeps its single pass and entry imports are still caught before siblings.
  if (resolvedPhase === 'pre' && !PRE_POST_UNSAFE_BUNDLERS.has(bundler)) subs.push(stage('post', 'single', true));
  if (webpackLike) Object.assign(subs.at(-1), { webpack: webpackExternalRequires, rspack: webpackExternalRequires });
  if (externalESM) {
    const hooks = externalRequireHooks();
    Object.assign(subs.at(-1), { rolldown: hooks, vite: { ...subs.at(-1).vite, ...hooks } });
  }
  Object.assign(subs.at(-1), {
    buildEnd() { plugin.reset(); },
    watchChange(id) { plugin.invalidateSnapshot(id); },
  });
  return subs;
});

export default unplugin;
export const { vite } = unplugin;
export const { webpack } = unplugin;
export const { rollup } = unplugin;
export const { esbuild } = unplugin;
export const { rspack } = unplugin;
export const { rsbuild } = unplugin;
export const { rolldown } = unplugin;
export const { farm } = unplugin;
export const { bun } = unplugin;
