import type compat from "@core-js/compat/compat";

type CompatOptions = Exclude<Parameters<typeof compat>[0], undefined>;

type BrowserslistQuery = string | readonly string[];
type TargetObject = Exclude<CompatOptions["targets"], BrowserslistQuery | undefined>;
type Targets = BrowserslistQuery | (TargetObject & Pick<Options, "configPath" | "browserslistEnv">) | undefined;

/** Reports a warning once per condition and returns whether it was emitted. */
type Warn = (condition: string, message: string) => boolean;

// Accept named zlib interfaces as well as open option records without requiring Node declarations.
type CompressionOptions<Key extends string> = Readonly<Record<string, unknown>>
  | { readonly [option in 'chunkSize' | 'dictionary' | 'flush' | 'finishFlush' | 'info' | 'maxOutputLength' | Key]?: unknown };

export interface Options {
  /** Modules the application may use, before the build filters them by target. */
  scope: readonly string[];
  /** Supported browsers. Defaults to the project Browserslist config or the full core-js range. */
  targets?: Targets | null;
  /**
   * Defaults to the installed core-js version. Pass `'package.json'` to use the project's declared dependency.
   * Explicit core-js 4 versions require a minor component.
   */
  version?: string | null;
  /** Path for Browserslist config and usage statistics. */
  configPath?: string | null;
  /** Browserslist environment. */
  browserslistEnv?: string | null;
  /** Set this top-level option to skip the project Browserslist config lookup. */
  ignoreBrowserslistConfig?: boolean | null;
  /** Modules to exclude by name or pattern. */
  exclude?: readonly (string | RegExp)[];
  /** Whether to minify bundles. Defaults to `true`. */
  minify?: boolean;
  /** Cache parent for this application. The service owns its `core-js-service` subdirectory. Defaults to `null` for memory-only storage. */
  directory?: string | null;
  /** Number of previous generations to retain on disk. Defaults to `1`. Pass `null` to keep all generations. */
  retain?: number | null;
  /** Script route prefix within the mount point. Defaults to `'/__core-js'`. */
  route?: string;
  /**
   * `'bundle'` selects an immutable bundle URL when serving the page.
   * `'fixed'` uses `${route}/polyfills.js` and selects the bundle when serving the script.
   * Defaults to `'bundle'`.
   */
  delivery?: 'bundle' | 'fixed';
  /**
   * Complete set of stored encodings. Defaults to `{ identity: true, gzip: true }`.
   * Enable an encoding with `true` or pass `node:zlib` options for `gzip` or `br`.
   */
  compression?: {
    identity?: boolean,
    gzip?: boolean | CompressionOptions<'level' | 'memLevel' | 'strategy' | 'windowBits'>,
    br?: boolean | CompressionOptions<'params'>,
  };
  /** Receives each warning condition once per service instance. Defaults to `console.warn`. */
  warn?: ((message: string) => void) | null;
}

export interface Configuration {
  scope: readonly string[];
  exclude: readonly (string | RegExp)[];
  targets: Targets | null;
  minify: boolean;
  directory: string | null;
  retain: number | null;
  compression: Readonly<Record<string, object>>;
  route: string;
  delivery: 'bundle' | 'fixed';
  versions: { coreJS: string, compat: string, builder: string };
}

export interface Bucket {
  bundleId: string;
  modules: readonly string[];
  /** Compilation floor for each engine in the bucket. */
  targets: Record<string, string>;
  share: number;
}

/** Bundle storage keyed by bundle ID and encoding. */
export interface Bundles {
  encodings: readonly string[];
  /** ID of the active generation. */
  generation: string;
  /** Checks whether the current generation has all configured encodings of this bundle. */
  has(bundleId: string): Promise<boolean>;
  /** Returns a copy of the stored representation, including from retained generations. */
  get(bundleId: string, encoding: string): Promise<Uint8Array | null>;
  modules(bundleId: string): Promise<readonly string[] | null>;
  /** Reuse a bundle ID only for identical script bytes across all generations. Disk IDs cannot contain path separators. */
  put(bundleId: string, bundle: { modules: readonly string[], script: string }): Promise<void>;
  /** Deletes entire generation directories beyond `retain`, including all their contents, and returns their IDs. */
  prune(): Promise<string[]>;
}

export interface Plan {
  /** ID of the plan and its stored bundles. */
  generation: string;
  baseline: { bundleId: string, modules: readonly string[], targets: Targets | null };
  byEngine: Map<string, { version: string, bundleId: string }[]>;
  buckets: Bucket[];
}

export interface Target {
  engine: string;
  version: string;
  /** Additional engine and version that the selected bundle must cover. */
  alternate?: { engine: string, version: string };
}

type RequestHeaders = Readonly<Record<string, string | readonly string[] | undefined>>;

export interface BundleRequest {
  headers: RequestHeaders;
  method?: string | undefined;
  baseUrl?: string | undefined;
}

export interface Service {
  config: Configuration;
  plan: Plan;
  bundles: Bundles;
  warn: Warn;
  /** Returns the URL path for a bundle ID. */
  urlOf(bundleId: string): string;
  /** Fixed URL path served by `serveScript`. */
  scriptUrl: string;
  /** Returns the script URL path for the configured delivery mode. */
  srcFor(headers: RequestHeaders): string;
  /** Identifies the visitor's engine and version. Returns `null` for an unrecognized visitor. */
  identify(headers: RequestHeaders): Target | null;
  /** Selects a bundle ID for the visitor. */
  chooseBundle(headers: RequestHeaders): string;
  /** Inserts or reuses a blocking script in the HTML prefix before application code. */
  scriptTag(prefix: string, options: { src: string, csp?: string | readonly string[] | null }): string;
  /** Handles a request for a bundle ID. */
  serve(request: BundleRequest, response: unknown, bundleId: string): Promise<void>;
  /** Serves the visitor's bundle or the baseline at the fixed URL. With an acceptable encoding, returns HTTP 503 if neither is ready. */
  serveScript(request: BundleRequest, response: unknown): Promise<void>;
  /**
   * Starts warm-up once. `ready` resolves to `true` if the baseline was built and `false` if reused.
   * `warmed` tracks the remaining bundles.
   * Pass `beforeBuckets` on the first call to run a hook after the baseline is ready.
   */
  start(options?: { beforeBuckets?: () => void | PromiseLike<void>, signal?: { readonly aborted: boolean } }):
    { ready: Promise<boolean>, warmed: Promise<{ built: string[], failed: string[] }> };
}

declare function createService(options: Options): Service;

export default createService;
