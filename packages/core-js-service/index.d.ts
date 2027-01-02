import type compat from '@core-js/compat/compat';

type CompatOptions = Exclude<Parameters<typeof compat>[0], undefined>;

type BrowserslistQuery = string | readonly string[];
type TargetObject = Exclude<CompatOptions['targets'], BrowserslistQuery | undefined>;
type Targets = BrowserslistQuery | (TargetObject & Pick<Options, 'configPath' | 'browserslistEnv'>);

// Accept named zlib interfaces as well as open option records without requiring Node declarations.
type CompressionOptions<Key extends string> = Readonly<Record<string, unknown>>
  | { readonly [option in 'chunkSize' | 'dictionary' | 'flush' | 'finishFlush' | 'info' | 'maxOutputLength' | 'rejectGarbageAfterEnd' | Key]?: unknown };

export interface Options {
  /** Module names, entry points or whole-name patterns, before filtering by target. */
  scope: readonly string[];
  /** Supported browsers. Defaults to the project Browserslist config or the full core-js range. */
  targets?: Targets | null;
  /**
   * Directory for Browserslist config and local usage data (`in my stats`) in both explicit and project queries.
   * A null option inherits targets.configPath. Browserslist resolves `extends` from the working directory first,
   * then this directory. Statistics packages resolve from the working directory only.
   */
  configPath?: string | null;
  /** Browserslist environment. A null option inherits targets.browserslistEnv. */
  browserslistEnv?: string | null;
  /** Set this top-level option to skip the project Browserslist config lookup. */
  ignoreBrowserslistConfig?: boolean | null;
  /** The same string filters as scope, or regular expressions that can match part of a name. */
  exclude?: readonly (string | RegExp)[];
  /** Whether to minify bundles. Defaults to `true`. */
  minify?: boolean;
  /** Positive safe integer limiting background builds per instance. Cannot raise the automatic CPU limit. */
  maxParallelBuilds?: number;
  /** Non-empty cache path for one replica. Give the service exclusive access from creation through warm-up. Defaults to `null` for memory-only storage. */
  directory?: string | null;
  /**
   * Keep this many previous generations in activation order and as many in confirmation order.
   * Defaults to `1`. Use `0` for the current generation only or `null` to load all and disable cleanup.
   */
  retain?: number | null;
  /** Public script path prefix, including any proxy prefix. Trailing slashes are stripped, so '/' adds no prefix. Defaults to `'/__core-js'`. */
  route?: string;
  /**
   * `'bundle'` selects an immutable bundle URL (`service.urlOf(bundleId)`) when serving the page.
   * `'fixed'` uses `service.scriptUrl` (the normalized prefix plus `/polyfills.js`) and selects the bundle when serving the script.
   * Defaults to `'bundle'`.
   */
  delivery?: 'bundle' | 'fixed';
  /**
   * Complete set of stored encodings. Defaults to `{ identity: true, gzip: true }`.
   * Enable an encoding with `true` or pass `node:zlib` options for `gzip` or `br`.
   * Omit unused encodings or pass `false`. Explicit `undefined` values are rejected.
   */
  compression?: {
    identity?: boolean,
    gzip?: boolean | CompressionOptions<'level' | 'memLevel' | 'strategy' | 'windowBits'>,
    br?: boolean | CompressionOptions<'params'>,
  };
  /** Receives each warning condition once per service instance. Omit or pass `null` to use `console.warn`. */
  warn?: ((message: string) => void) | null;
}

type ResolvedTargets = Omit<TargetObject, 'browsers'> & {
  browsers?: Readonly<NonNullable<TargetObject['browsers']>>,
  configPath?: string,
  browserslistEnv?: string,
  ignoreBrowserslistConfig?: boolean,
};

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
  readonly targets: Readonly<Partial<Record<string, string>>>;
  readonly share: number;
}

// slice() returns array-buffer-backed bytes on both sides of the TS 5.7 typed array change.
type BundleBytes = ReturnType<Uint8Array['slice']>;

/** Bundle storage keyed by bundle ID and encoding. */
export interface Bundles {
  readonly encodings: readonly (keyof Configuration['compression'])[] & {
    includes(value: string, fromIndex?: number): boolean,
  };
  /** ID of the active generation. */
  readonly generation: string;
  /** Checks whether the current generation has all configured encodings of this bundle. */
  has(bundleId: string): Promise<boolean>;
  /** Returns a copy of the stored representation, including from retained generations. */
  get(bundleId: string, encoding: string): Promise<BundleBytes | null>;
  modules(bundleId: string): Promise<readonly string[] | null>;
}

export interface Plan {
  /** ID of the plan and its stored bundles. */
  readonly generation: string;
  readonly baseline: {
    readonly bundleId: string;
    readonly modules: readonly string[];
    readonly targets: Readonly<Partial<Record<string, string>>> | null;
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

type RequestHeaders = {
  readonly [name: string]: string | readonly string[] | undefined;
  readonly 'user-agent'?: string | undefined;
  readonly 'User-Agent'?: string | undefined;
  readonly 'USER-AGENT'?: string | undefined;
};

export interface BundleRequest {
  headers: RequestHeaders;
  method?: string | undefined;
}

export interface BundleResponse {
  statusCode: number;
  getHeader: (name: string) => unknown;
  setHeader: (name: string, value: string | number) => void;
  /** Required if earlier middleware may have set headers that conflict with the response. */
  removeHeader?: (name: string) => void;
  end: {
    (body?: undefined): void;
    (body?: BundleBytes): void;
  };
}

// Node HTTP/2 overloads end(callback) and end(data).
type HandlerResponse = Omit<BundleResponse, 'end'> & {
  end: {
    (body?: undefined): void,
    (body: BundleBytes): void,
  },
};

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
  serve(request: BundleRequest, response: HandlerResponse, bundleId: string): Promise<void>;
  /** Serves the visitor's bundle or the baseline at the fixed URL. With an acceptable encoding, returns HTTP 503 if neither is ready. */
  serveScript(request: BundleRequest, response: HandlerResponse): Promise<void>;
  /**
   * Starts warm-up once. `ready` resolves to `true` if the baseline was built and `false` if reused.
   * `warmed` reports bucket builds and failures. Disk writes can fail with only a warning.
   * Only the call that starts warm-up supplies the options.
   * `beforeBuckets` runs after the baseline is ready.
   * Aborting `signal` skips pending buckets and prevents cleanup from starting.
   */
  start(options?: { beforeBuckets?: () => unknown, signal?: { readonly aborted: boolean } }):
    { ready: Promise<boolean>, warmed: Promise<{ built: string[], failed: string[] }> };
}

declare function createService(options: Options): Service;

export default createService;
