import type { ModuleName, Target, TargetAlias, TargetVersion } from './shared.js';

type StringOrRegExp = string | RegExp;

type Modules = StringOrRegExp | readonly StringOrRegExp[];

type BrowserslistQuery = string | ReadonlyArray<string>;

type Environments = {
  [target in Target | TargetAlias]?: string | number;
};

type Targets = Environments & {
  browsers?: Environments | BrowserslistQuery,
  esmodules?: boolean | 'intersect',
};

type CompatOptions = {
  /** Entry point, module name, whole-name regex source, RegExp or an array of these. Defaults to `actual`. */
  modules?: Modules | null | undefined,
  /** Filters to subtract from `modules`, in the same format. Defaults to an empty list. */
  exclude?: Modules | null | undefined,
  /** optional browserslist or `@core-js/compat` format query */
  targets?: Targets | BrowserslistQuery,
  /** directory to search for browserslist config (for monorepos) */
  configPath?: string,
  /** do not use browserslist config, only explicit `targets` */
  ignoreBrowserslistConfig?: boolean,
  /** used `core-js` version, by default the latest */
  version?: string,
  /** inverse of the result, shows modules that are NOT required for the target environment */
  inverse?: boolean,
};

type CompatOutput = {
  /** array of required modules */
  list: ModuleName[],
  /** object with targets for each module */
  targets: {
    [module: ModuleName]: {
      [target in Target]?: TargetVersion
    }
  }
};

declare function compat(options?: CompatOptions): CompatOutput;

export default compat;
