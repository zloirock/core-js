import type compat from '@core-js/compat/compat';

type CompatOptions = Exclude<Parameters<typeof compat>[0], undefined>;

type Method = 'entry-global' | 'usage-global' | 'usage-pure';

type Mode = 'es' | 'stable' | 'actual' | 'full';

// rich Targets re-exported from `@core-js/compat/compat`. preserves per-engine literal keys
// (chrome / firefox / node / ...), `esmodules: true | 'intersect'`, and `browsers:
// BrowserslistQuery` form. parity with unplugin's `Targets` export
type Targets = CompatOptions['targets'];

type Options = {
  /** polyfilling method: 'entry-global', 'usage-global' or 'usage-pure' */
  method: Method,
  /** Local targets replace Babel targets. An empty object requests local Browserslist lookup. */
  targets?: Targets | null,
  /** used `core-js` version. Special values: `'node_modules'` (default; auto-detect the configured package from the project working directory); `'package.json'` (read the configured package from CWD `package.json`'s `dependencies` / `devDependencies` / `peerDependencies`). When specified as an explicit SemVer string, the minor component is required, e.g. `'4.1'` */
  version?: string | null,
  /** entry point layer: 'es', 'stable', 'actual', or 'full', by default 'actual' */
  mode?: Mode | null,
  /** the package to use for imports, by default `'core-js'` for global, `'@core-js/pure'` for pure */
  package?: string | null,
  /** additional packages to recognize as core-js entry points */
  additionalPackages?: readonly string[] | null,
  /** Include a module name, a pattern or an array of either.
   *  String patterns are raw regex syntax (not glob) anchored to start/end; use `es\\..*`
   *  to match all `es.` modules. `*` is a regex quantifier. Entry paths (`'array/at'`) are allowed
   *  only for `method: 'usage-pure'` and select the import path itself. */
  include?: CompatOptions['exclude'],
  /** exclude polyfill modules - same pattern semantics as `include` */
  exclude?: CompatOptions['exclude'],
  /** enable debug output */
  debug?: boolean | null,
  /** The decision for a given module name and default must be stable across files using this configuration.
   *  Nonempty `include` or `exclude` filters are incompatible with this callback. */
  shouldInjectPolyfill?: ((name: string, defaultShouldInject: boolean) => boolean) | null,
  /** resolve injected imports from the project working directory; missing entries throw */
  absoluteImports?: boolean | null,
  /** directory to search for browserslist config (for monorepos) */
  configPath?: string | null,
  /** browserslist env name (falls back to `production` / `defaults`) */
  browserslistEnv?: string | null,
  /** Skip Browserslist lookup and Babel targets. Explicit plugin targets still apply. */
  ignoreBrowserslistConfig?: boolean | null,
  /** import style for injected polyfills: 'import' (ESM) or 'require' (CJS), by default auto-detected from surviving ESM syntax and source format */
  importStyle?: 'import' | 'require' | null,
};

declare function plugin(api: object, options: Options, dirname: string): { name: string, visitor: object };

export default plugin;
export type { Options, Method, Mode, Targets };
