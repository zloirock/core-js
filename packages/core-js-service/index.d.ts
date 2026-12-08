import type compat from "@core-js/compat/compat";

type CompatOptions = Exclude<Parameters<typeof compat>[0], undefined>;

type BrowserslistQuery = string | readonly string[];
type TargetObject = Exclude<CompatOptions["targets"], BrowserslistQuery | undefined>;
type Targets = BrowserslistQuery | (TargetObject & Pick<Options, "configPath" | "browserslistEnv">) | undefined;

/** reports a condition to the developer once, however many times it is hit */
type Warn = (condition: string, message: string) => boolean;

interface Options {
  /** the modules the application can reach for, as the build sees them. required: the fallback
   *  would be the whole of core-js, at several times the cost and without a word */
  scope: readonly string[];
  /** the declared support. by default the project browserslist config, and the whole floor of
   *  core-js when there is none */
  targets?: Targets | null;
  /** An omitted version, `null` and `'node_modules'` all select the installed core-js version.
   *  `'package.json'` reads the dependency from the current project's `dependencies`,
   *  `devDependencies` or `peerDependencies`. An explicit core-js 4 version must include the minor component. */
  version?: string | null;
  /** path to search the browserslist config at */
  configPath?: string | null;
  /** browserslist environment */
  browserslistEnv?: string | null;
  /** Set this top-level option to skip the project Browserslist config lookup. */
  ignoreBrowserslistConfig?: boolean | null;
  /** polyfill modules to exclude, by name or pattern */
  exclude?: readonly (string | RegExp)[];
  /** minify the bundles, `true` by default. part of the identity of a bundle */
  minify?: boolean;
  /** where the built bundles are kept between restarts. `null` by default, which keeps them in
   *  memory alone and warms up again on every start */
  directory?: string | null;
  /** how many generations of bundles stay on disk beside the one being served, `1` by default.
   *  `0` keeps only the generation being served, `null` keeps every generation forever */
  retain?: number | null;
  /** where the bundles are mounted, `'/__core-js'` by default */
  route?: string;
  /** what the tag points at, `'bundle'` by default: the bundle's own address, cached for a year, in
   *  a page that varies by browser. `'fixed'` puts `${route}/polyfills.js` into every page and
   *  picks the bundle when the script is asked for; that address is revalidated on every load */
  delivery?: 'bundle' | 'fixed';
  /** which representations of every bundle are stored, keyed by the content coding a client asks
   *  for. `{ identity: true, gzip: true }` by default; `true` enables an encoding with the
   *  defaults of `node:zlib`, an object enables it and configures the compressor. brotli is off
   *  because it costs about as much as building the bundle again, for little over gzip */
  compression?: {
    identity?: boolean,
    gzip?: boolean | Readonly<Record<string, unknown>>,
    br?: boolean | Readonly<Record<string, unknown>>,
  };
  /** where developer-facing warnings go, by default `console.warn`. deduplication is applied
   *  before the message reaches it, so an application logger can be passed as it is */
  warn?: ((message: string) => void) | null;
}

interface Configuration {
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

interface Bucket {
  bundleId: string;
  modules: readonly string[];
  /** every engine of the bucket, at the lowest version of it that landed there */
  targets: Record<string, string>;
  share: number;
}

/** the bundle store: bytes by identifier and encoding, never a path.
 *  the bytes are typed as `Uint8Array`, which is what a `Buffer` is: naming `Buffer` here would
 *  make every consumer of these types need `@types/node` */
interface Bundles {
  encodings: readonly string[];
  /** the generation being served: one directory of the store */
  generation: string;
  has(bundleId: string): Promise<boolean>;
  /** Returns a copy of the stored representation. */
  get(bundleId: string, encoding: string): Promise<Uint8Array | null>;
  modules(bundleId: string): Promise<readonly string[] | null>;
  /** Reuse a bundle ID only for identical script bytes across all generations. */
  put(bundleId: string, bundle: { modules: readonly string[], script: string }): Promise<void>;
  /** Keeps the current generation and the newest `retain` others by activation time.
   *  A null retention keeps all generations. Returns the names of removed generations. */
  prune(): Promise<string[]>;
}

interface Plan {
  /** the name of this plan: what a store keeps or drops whole */
  generation: string;
  baseline: { bundleId: string, modules: readonly string[], targets: Targets | null };
  byEngine: Map<string, { version: string, bundleId: string }[]>;
  buckets: Bucket[];
}

interface Target {
  engine: string;
  version: string;
  /** another row the same visitor could be on: the Chromium a named build runs, or `ios` for a
   *  Mac string, which is what an iPad sends. The bundle served covers both */
  alternate?: { engine: string, version: string };
}

type RequestHeaders = Readonly<Record<string, string | readonly string[] | undefined>>;

interface BundleRequest {
  headers: RequestHeaders;
  method?: string | undefined;
  baseUrl?: string | undefined;
}

interface Service {
  config: Configuration;
  plan: Plan;
  bundles: Bundles;
  warn: Warn;
  /** the address a bundle is served under */
  urlOf(bundleId: string): string;
  /** the fixed address, the same for every browser, answered by `serveScript` */
  scriptUrl: string;
  /** request headers to what the tag points at: the bundle's address, or the fixed one */
  srcFor(headers: RequestHeaders): string;
  /** request headers to the engine and version the service takes the visitor for, `null` when it
   *  recognizes none - which is an answer, not a failure: that visitor gets the baseline. Where the
   *  string leaves two rows open - a named build and the Chromium under it, a Mac string that an
   *  iPad may have sent - both travel, and the bundle served is the one that covers them both */
  identify(headers: RequestHeaders): Target | null;
  /** request headers to the name of the bundle for that visitor */
  chooseBundle(headers: RequestHeaders): string;
  /** the beginning of an HTML response, with the tag put where it runs before the application */
  scriptTag(prefix: string, options: { src: string, csp?: string | readonly string[] | null }): string;
  /** answers one request for a bundle */
  serve(request: BundleRequest, response: unknown, bundleId: string): Promise<void>;
  /** answers one request for the fixed address: the bundle for that visitor, the baseline while it
   *  warms, `503` while there is no baseline */
  serveScript(request: BundleRequest, response: unknown): Promise<void>;
  /** starts the warm-up, idempotently. `ready` is the baseline, which requests wait for; `warmed`
   *  is the rest of the plan, which they do not - a miss goes to the baseline.
   *  The first call may defer the remaining bundles with a hook invoked after baseline readiness. */
  start(options?: { beforeBuckets?: () => void | PromiseLike<void> }):
    { ready: Promise<boolean>, warmed: Promise<{ built: string[], failed: string[] }> };
}

declare function createService(options: Options): Service;

export default createService;
