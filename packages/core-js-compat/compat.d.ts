import type { ModuleName, Target, TargetAlias, TargetVersion } from "./shared.js";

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
  /** entry / module / namespace / an array of them, by default - the `actual` entry point */
  modules?: Modules,
  /** entry / module / namespace / an array of them to exclude, by default - empty list */
  exclude?: Modules | null,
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
}

declare function compat(options?: CompatOptions): CompatOutput;

export default compat;
