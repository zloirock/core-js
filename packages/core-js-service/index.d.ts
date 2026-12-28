import type compat from "@core-js/compat/compat";

type CompatOptions = Exclude<Parameters<typeof compat>[0], undefined>;

type BrowserslistQuery = string | readonly string[];
type TargetObject = Exclude<CompatOptions["targets"], BrowserslistQuery | undefined>;
type Targets = BrowserslistQuery | (TargetObject & Pick<Options, "configPath" | "browserslistEnv">) | undefined;

// Accept named zlib interfaces as well as open option records without requiring Node declarations.
type CompressionOptions<Key extends string> = Readonly<Record<string, unknown>>
  | { readonly [option in 'chunkSize' | 'dictionary' | 'flush' | 'finishFlush' | 'info' | 'maxOutputLength' | Key]?: unknown };

export interface Options {
  /** Modules the application may use, before the build filters them by target. */
  scope: readonly string[];
  /** Supported browsers. Defaults to the project Browserslist config or the full core-js range. */
  targets?: Targets | null;
  /**
   * Directory for project Browserslist config and its local usage data.
   * Explicit queries, shared configs and statistics packages resolve from the working directory first.
   */
  configPath?: string | null;
  /** Browserslist environment. */
  browserslistEnv?: string | null;
  /** Set this top-level option to skip the project Browserslist config lookup. */
  ignoreBrowserslistConfig?: boolean | null;
  /** Modules to exclude by name or pattern. */
  exclude?: readonly (string | RegExp)[];
  /** Whether to minify bundles. Defaults to `true`. */
  minify?: boolean;
  /** Positive safe integer limiting background builds per instance. Cannot raise the automatic CPU limit. */
  maxParallelBuilds?: number;
  /** Cache parent for one replica. Give the service exclusive access from creation through warm-up. Defaults to `null` for memory-only storage. */
  directory?: string | null;
  /**
   * Keep this many previous generations in activation order and as many in confirmation order.
   * Defaults to `1`. Use `0` for the current generation only or `null` to load all and disable cleanup.
   */
  retain?: number | null;
  /** Public script path prefix, including any proxy prefix. Defaults to `'/__core-js'`. */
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

type ResolvedTargets = Omit<TargetObject, "browsers">
  & Pick<Options, "configPath" | "browserslistEnv" | "ignoreBrowserslistConfig">
  & { browsers?: Readonly<NonNullable<TargetObject["browsers"]>> };

export interface Configuration {
  readonly scope: readonly string[];
  readonly exclude: readonly (string | RegExp)[];
  readonly targets: Readonly<ResolvedTargets> | null;
  readonly minify: boolean;
  readonly maxParallelBuilds: number | undefined;
  readonly directory: string | null;
  readonly retain: number | null;
  readonly compression: Readonly<Partial<Record<'identity' | 'gzip' | 'br', object>>>;
  readonly route: string;
  readonly delivery: 'bundle' | 'fixed';
  readonly versions: Readonly<{ coreJS: string, compat: string, builder: string }>;
}

export interface Bucket {
  readonly bundleId: string;
  readonly modules: readonly string[];
  /** Compilation floor for each engine in the bucket. */
  readonly targets: Readonly<Record<string, string>>;
  readonly share: number;
}

/** Bundle storage keyed by bundle ID and encoding. */
export interface Bundles {
  readonly encodings: readonly string[];
  /** ID of the active generation. */
  readonly generation: string;
  /** Checks whether the current generation has all configured encodings of this bundle. */
  has(bundleId: string): Promise<boolean>;
  /** Returns a copy of the stored representation, including from retained generations. */
  get(bundleId: string, encoding: string): Promise<(Uint8Array & { readonly buffer: ArrayBuffer }) | null>;
  modules(bundleId: string): Promise<readonly string[] | null>;
}

export interface Plan {
  /** ID of the plan and its stored bundles. */
  readonly generation: string;
  readonly baseline: {
    readonly bundleId: string;
    readonly modules: readonly string[];
    readonly targets: Readonly<Record<string, string>> | null;
  };
  readonly byEngine: ReadonlyMap<string, readonly { readonly version: string, readonly bundleId: string }[]>;
  readonly buckets: readonly Bucket[];
}

export interface Target {
  engine: string;
  version: string;
  /** Additional engine and version that the selected bundle must cover. */
  alternate?: { engine: string, version: string };
}

interface RequestHeaders {
  readonly [name: string]: string | readonly string[] | undefined;
  readonly 'user-agent'?: string | undefined;
  readonly 'User-Agent'?: string | undefined;
}

export interface BundleRequest {
  headers: RequestHeaders;
  method?: string | undefined;
}

export interface BundleResponse {
  statusCode: number;
  getHeader(name: string): unknown;
  setHeader(name: string, value: string | number): void;
  removeHeader?(name: string): void;
  end(body?: Uint8Array): void;
}

export interface Service {
  readonly config: Configuration;
  readonly plan: Plan;
  readonly bundles: Bundles;
  /** Returns the URL path for a bundle ID. */
  urlOf(bundleId: string): string;
  /** Fixed URL path served by `serveScript`. */
  readonly scriptUrl: string;
  /** Returns the script URL path for the configured delivery mode. */
  srcFor(headers: RequestHeaders): string;
  /** Identifies the visitor's engine and version. Returns `null` for an unrecognized visitor. */
  identify(headers: RequestHeaders): Target | null;
  /** Selects a bundle ID for the visitor. */
  chooseBundle(headers: RequestHeaders): string;
  /** Handles a request for a bundle ID. */
  serve(request: BundleRequest, response: BundleResponse, bundleId: string): Promise<void>;
  /** Serves the visitor's bundle or the baseline at the fixed URL. With an acceptable encoding, returns HTTP 503 if neither is ready. */
  serveScript(request: BundleRequest, response: BundleResponse): Promise<void>;
  /**
   * Starts warm-up once. `ready` resolves to `true` if the baseline was built and `false` if reused.
   * `warmed` reports bucket builds and failures. Disk writes can fail with only a warning.
   * Pass `beforeBuckets` on the first call to run a hook after the baseline is ready.
   * Aborting `signal` skips pending buckets and prevents cleanup from starting.
   */
  start(options?: { beforeBuckets?: () => void | PromiseLike<void>, signal?: { readonly aborted: boolean } }):
    { ready: Promise<boolean>, warmed: Promise<{ built: string[], failed: string[] }> };
}

declare function createService(options: Options): Service;

export default createService;
