# @core-js/service invariants

The **baseline** covers the application scope across all declared targets. A **bucket** groups targets that need the same modules. A **generation** identifies a plan and its stored bundles. A **representation** holds the bytes for one bundle and content encoding.

## Across the layers

- **layers-1** - `config.js` contains environment-independent constants. The warm-up code reads the available CPU count.

## Domain

### Targets, buckets and matching

- **target-1** - Represent a target as `{ engine, version }`. Resolve engine names and aliases through the compat target parser. An unrecognized engine or a version without a numeric prefix yields `null`.
- **target-2** - Compare versions by semver components. Parse the lookup version once per search and thresholds once per matcher. Preserve the original version strings in the plan.
- **target-3** - Matching and traffic aggregation use the same binary search over sorted thresholds. Return the last entry at or below the requested version, or `null` if none qualifies. An empty index returns before parsing the version.
- **targets-1** - Include each declared browser floor and all higher compat thresholds for that browser. Warn for unknown engines in direct and nested `browsers` maps, for excluded server engines, and for a declaration that produces no browser entries. Use the resolved browser floors for the baseline, or the full core-js range when no floors remain.
- **buckets-1** - Group by module set regardless of order. Keep the lowest version of each engine in the bucket and sum the traffic shares.
- **buckets-2** - Derive the matcher index and warm-up queue from the same buckets. A bucket with the baseline's module set uses the baseline ID. An empty module set has a valid bundle.
- **buckets-3** - The bundle ID hashes the sorted module list, compilation targets, core-js, compat and builder versions, and `minify`. Transitive dependency versions, UA parsing and traffic shares are outside the hash.
- **buckets-4** - The generation ID is the first 16 hex digits of the SHA-256 hash of the scope, exclusions, resolved targets, the same three package versions, `minify`, compression settings and bundle ID format. Enabling gzip or Brotli also includes the compression options format in the hash. Hash compression options by sorted own enumerable keys and binary dictionaries by their visible bytes. Hash exclusions by their sorted string forms, including RegExp flags.
  - The full range and an explicit declaration resolving to no browsers share a baseline ID and have distinct generation IDs.
- **matcher-1** - For a recognized engine in the declared range, the nearest lower or equal threshold must cover every required module. Check this property against live compat data, including versions between thresholds. Missing engines and versions below the first threshold select the baseline. Android WebView 37+ can use Chrome Android thresholds when the plan has no Android row.
- **matcher-2** - For a named browser and its underlying Chromium, select the candidate whose modules cover both. Incomparable module sets select the baseline. EdgeHTML's `Edge/` token suppresses the Chromium candidate.
- **matcher-3** - A Safari UA on macOS can also describe an iPad or iPhone. Match the Safari version and a separate iOS lower bound. With `AppleWebKit/605.1.15`, use `11.1` for iOS, or up to `26.2` with explicit `zstd` support. Without a known WebKit floor, use the baseline.

### Browser identification

- **resolver-1** - An empty, non-string, oversized or unrecognized UA resolves to `null`. The matcher selects the baseline.
- **resolver-2** - Use a conservative engine version. On iOS prefer a stated OS version or an app-reported system version. If both exist, take the lower. For frozen OS values `18.6`, `18.6.2` and `18.7`, a Safari-positioned `Version/` can also be a Firefox compatibility string. Cap it at the Firefox iOS floor from resolver-4.
- **resolver-3** - Chrome and Firefox compat thresholds use major versions on desktop and Android. When the UA exposes only the major version, use that lower bound for matching.
- **resolver-4** - On iOS, Firefox 20 always reports iOS 13.0. Use its deployment floor of `11.4`. When Bowser identifies iOS and the Firefox major version is 147 or higher, use the iOS floor `15.0`, or `26.2` if the client explicitly accepts `zstd` with positive quality. Other iOS WebViews with only a frozen OS token use that value, or `26.2` with the same encoding signal. Proxies must preserve the client's encoding signal.
- **resolver-5** - Resolve iOS browsers to `ios`. The tokens `CriOS`, `EdgiOS`, `FxiOS` and `OPiOS` identify iOS even in a desktop UA. On that path, `AppleWebKit/605.1.15` establishes a floor of `11.1`. An Apple device with no usable WebKit version falls back to the baseline.
- **resolver-6** - Bowser supplies browser and OS names and versions. Read engine-specific tokens from the original UA:
  - `OculusBrowser/` identifies Quest. Known `Trident/` versions identify IE and establish its minimum version, including in compatibility view.
  - Match `Tizen` as a whole word so a product such as `Citizen/2.0` cannot supply the OS version. On Tizen, `SamsungBrowser/` alone does not identify Samsung Internet for Android. Require Tizen 3 or later and a Chromium version to consider both candidates. Otherwise use the baseline.
  - `EkiohFlow/`, `Goanna/`, `Ladybird/`, `SeaMonkey/`, `Servo/` and `Waterfox/` identify browsers without a reliable compat row. They resolve to `null` even when they advertise another browser.
  - Recognize both `Chrome/` and `Chr0me/`. An Android Chromium UA with `; wv)` in the platform field identifies a system WebView from Chromium 37. If the parsed Chromium version and the Chrome token differ, use the lower version. Named browser engines retain precedence. A Gecko fallback accepts `rv:` only beside a dotted Gecko version or a build-date token matching the supported format.
  - Read dotted and underscored iOS versions. Accept an app-reported OS from `FBSV/` or a device-model-qualified iOS field.
- **resolver-7** - A parsed browser name requires a usable version. If the name came from a device model, continue with engine tokens.
- **resolver-8** - For a macOS fallback, recognize `Version/` beside `Safari/`. The `AppleWebKit/605.1.15` token establishes a Safari floor of `11.1` even without a version. Match tokens at word boundaries.
- **user-agents-1** - Each real UA fixture records the expected target, pinned source and license. Expected results describe browser identification independently of current module counts.
- **user-agents-2** - iPhone and iPad fixtures resolve to iOS or the baseline. Resolved versions respect stated OS and Chromium bounds. Chromium alternatives require a valid engine token. Untracked engines resolve to the baseline.
- **user-agents-3** - Pin Bowser to an exact version and run the UA corpus when updating it.

## Application

- **configure-1** - Warn once per unknown option name and ignore it. Derive unknown names from the unused input properties.
- **configure-2** - Apply defaults and resolve package versions during configuration. An omitted or null `version` selects the core-js version installed for `@core-js/builder`. Copy and freeze `scope` and `exclude`. Resolve targets in the caller's Browserslist environment before dispatch. Distinguish a missing project config from a query that selects no supported browsers. Suppress further config lookup for the full range.
- **configure-3** - Require `scope` as an array of strings. An empty array is valid.
- **configure-4** - `compression` specifies the complete set of stored encodings. Defaults are `identity` and `gzip`. Normalize `true` to default options and omit `false`. Only `gzip` and `br` accept option objects. Capture their settings, including Brotli parameters and dictionary bytes, at service creation for both planning and compression. Reject unsupported encodings and an empty set. Require the final flush for each codec. Reject Brotli metadata flushes, external dictionaries and large-window streams at configuration time.
- **build-plan-1** - The plan is available before requests. Index only engines the resolver can identify and warm only buckets reachable through that index. Keep all matching compilation targets in shared buckets. The baseline covers all declared browser floors, even for engines outside the index. An explicit declaration resolving to no browsers produces an empty index and uses the full-range baseline.
- **warm-1** - The first `start()` builds or reuses the baseline. Later calls return the same `ready` and `warmed` promises. Baseline failure rejects both. After `ready` resolves, run the optional `beforeBuckets` hook, then start the remaining buckets in descending traffic share. A hook failure rejects `warmed`. A bucket failure adds its ID to `failed` and the warm-up continues. An aborted startup signal lets claimed buckets finish and skips remaining buckets and pruning.
- **warm-2** - Skip bundles already complete in the current generation. Concurrent builds of identical inputs can publish the same ID without a build lock.
- **warm-3** - Limit concurrent builders to `max(1, floor(availableParallelism() / 2))`.
- **get-bundle-1** - A planned ID is `ready` only with its complete current-generation representations, otherwise `cold`. An unplanned ID is `ready` if stored representations exist in the current or a retained generation, otherwise `unknown`. An ID URL serves only that bundle's bytes.

## UI

### HTTP delivery

- **serve-1** - Ready ID URLs set `Cache-Control: public, max-age=31536000, immutable, no-transform`, vary by `Accept-Encoding` and include the bundle ID, encoding and digest of the selected stored representation in the ETag. Merge `Vary` fields case-insensitively and preserve `*`. On either script URL, a matching `If-None-Match` returns 304 for GET or HEAD and 412 with `no-store` for other methods. HEAD on either script URL sends the corresponding GET headers without a body.
- **serve-2** - Bundle ID URLs negotiate among stored encodings for ready bundles and configured encodings otherwise. Fixed URLs use configured encodings. Reject a request with 406 if no eligible encoding is acceptable. Otherwise, a cold bucket ID redirects to the baseline with 302 and `no-store`. An unknown ID or a missing baseline ID returns 404.
  - Public methods read request header names case-insensitively. The last key wins when names differ only in case. Preserve field values and the caller's headers object.
  - Parse explicit encoding weights and wildcards. Rank implicit `identity` last. Break ties in the order `br`, `gzip`, `identity`. An absent header or `[]` permits any stored encoding. An empty field (`''` or `['']`) permits only `identity`.
  - Apply `HEADER_LIMIT` (1024 string code units) to the entire UA, `Accept-Encoding` and `If-None-Match` before parsing. For the two list fields, count repeated values in order, including the comma and space between them. An oversized UA selects the baseline. An oversized encoding header selects stored identity or the preferred available coding and provides no iOS version signal. An oversized validator yields a full response for a ready bundle.
- **serve-3** - The fixed URL's ETag includes the generation ID, bundle ID, encoding and digest of the selected stored representation.
- **serve-4** - The fixed URL sets `Cache-Control: private, no-cache, no-transform` and varies by `User-Agent` and `Accept-Encoding`. While the selected bundle warms, serve the baseline at the same URL. If both are unavailable, return 503 with `no-store`.

### HTML and Express

- **script-tag-1** - Install a blocking classic script before executable HTML scripts. Escape the URL in the generated attribute. Match the parsed `src` against the exact script URL. Reuse a matching first executable script or move a later matching blocking tag with its attributes. Preserve raw script text, comments and inert template contents.
- **script-tag-2** - Preserve a leading byte order mark and the doctype. If the first charset declaration precedes the first script, insert after that declaration. Use source offsets for insertion. Keep the common path linear and use the HTML parser for ambiguous markup.
- **script-tag-3** - For each enforced policy, read `script-src-elem`, falling back to `script-src` and then `default-src`. An empty source list or a sole `'none'` suppresses insertion and warnings. Use a nonce shared by all policies that list nonces. If no nonce is shared by all of them, insert the tag without a nonce and warn. Also warn on a new tag under a hash-only policy or `strict-dynamic` without a nonce.
- **adapter-1** - Register the adapter after compression middleware. Match only the `text/html` media type, ignoring case and parameters. Treat a single Content-Type value in an array like a string for both media type and charset. Preserve encoded, explicitly partial and UTF-16 bodies, and responses that declare `ETag`, `Content-Digest` or `Repr-Digest` in `Trailer`. Recognize UTF-16 by charset or byte order mark. Warn when compression prevents insertion or the body looks like HTML but its content type does not declare HTML.
- **adapter-2** - Page handlers evaluate request conditions and ranges. Bypass body interception on HEAD. Preserve the handler's headers on 304 and partial responses. Discard buffered bytes when the final status forbids a body. On 205, the first write commits headers and the adapter discards the page handler's body.
  - When a buffered full HTML response ends with a mismatched `Content-Length`, remove it together with `ETag`, `Content-Digest` and `Repr-Digest` before sending the complete body.
  - Drop `Content-Length`, `Content-Digest`, `Repr-Digest`, `ETag`, `Last-Modified` and `Accept-Ranges` when changing the HTML or when a buffered response ceases to be HTML. Apply these changes before sending headers. Preserve headers on partial responses and responses with these declared trailers.
  - In bundle mode, add `User-Agent` and `Accept-Encoding` to `Vary` when selecting a tag, including on tag reuse. In fixed mode preserve the page's existing `Vary`.
- **adapter-3** - Once the baseline is ready, process the first `HTML_PREFIX` bytes of HTML synchronously and forward the tail byte for byte. Preserve a leading UTF-8 BOM and byte order across string, Buffer and Uint8Array writes. Forward the original bytes if the response ceases to be HTML during buffering. Once headers are sent, the next body write forwards any buffered prefix immediately. Check whether the tag needs changing only at `end()` or when the prefix reaches `HTML_PREFIX`.
- **adapter-4** - If baseline preparation or tag construction fails, warn and pass through the original page. Forward script handler failures to `next(error)`.
- **adapter-5** - Serialize `route` as a root-relative URL path, preserving percent escapes. Strip trailing slashes, including the sole slash in `/`. Capture the Express mount prefix before calling `next()`. Include it in tag URLs and baseline redirects. The adapter handles its script routes for every HTTP method.
- **adapter-6** - Fixed delivery injects the same `<route>/polyfills.js` URL for every browser and preserves the page's existing `Vary`. ID URLs work in both modes. Only fixed mode handles `polyfills.js`.
- **adapter-7** - Acknowledge buffered writes asynchronously once their bytes are safe to reuse. When flushing the prefix, pass the callback to the final write and return false if any write returned false. Delegate subsequent writes and end callbacks to the downstream handler. After flushing the body, end with the callback and omit the consumed chunk and its encoding.
- **adapter-8** - Middleware registered after the adapter sees each application call to the response methods it wraps exactly once, including after the adapter releases the prefix. Internal writes use the downstream writer. Preserve the request headers.

## Infrastructure

- **builder-1** - Pass every engine in the bucket at its lowest included version to `@core-js/builder`. These targets govern module selection and syntax transforms.
- **builder-2** - Generated bundles, including bundler wrappers and helpers, must parse on every target in the bucket.
- **bundles-1** - The public bundle API exposes only reads, the generation ID and a frozen list of configured encodings. Public reads return representation bytes and a frozen module list. Missing bytes or metadata return `null`. A stored module list must be an array of strings.
- **bundles-2** - Store operations are asynchronous in both memory and disk modes. Load retained data once at startup. Serve subsequent hits and misses from memory. If persisting a bundle fails, warn once and keep subsequent bundles in memory only.
- **bundles-3** - Write each file to a unique temporary path in its destination directory, then rename atomically. Publish the JSON sidecar after all representations. Writes wait for initial discovery.
- **bundles-4** - Store each generation in its own directory. Before resolving `ready`, attempt to record activation on disk, including when reusing the baseline. A marker write failure warns and startup continues. Use directory mtime when the marker is absent. Load generations with unreadable or invalid markers last. Skip pruning if selecting which generations to retain requires their unknown activation times.
  - After successful warm-up, prune only generation directories from a single listing. Keep the current generation and the newest `retain` others by activation time. The default is one previous generation, `0` keeps only the current one, and `null` keeps all. Tolerate concurrently removed directories.
  - Resolve a relative `directory` against the working directory at service creation, before dispatching the plan. Later working directory changes must not redirect reads, writes or pruning.
  - Reserve `<directory>/core-js-service/` exclusively for this application's cache. Ignore its siblings even if they look like generations. Reject path separators in bundle IDs for disk storage.
  - Prune each selected generation recursively, including incomplete bundles and unrecognized files. A missing sidecar or a leftover temporary file must never prevent cleanup.
  - `has` tests current-generation completeness. For an unplanned ID, merge available encodings from the current and retained generations, preferring the newest valid copy for each encoding.
- **bundles-5** - Compute SHA-256 over each representation's bytes when built or loaded. Reuse the digest for HTTP validation. Public byte reads return an independent copy.
  - Discover bundles by their sidecar, including compressed-only bundles. Require a module array. Verify recorded digests when present. Rebuild incomplete planned bundles. For unplanned IDs, use each valid encoding independently. Sidecars containing only the module list remain readable.
- Obtain module lists from `@core-js/compat` through the injected module-list function. Fold `caniuse-lite` traffic shares onto the nearest lower or equal threshold, using the lower end of version ranges. Shares affect warm-up order only.

## Standalone container configuration

- **container-config-1** - Default to `0.0.0.0:3000`. Preserve valid overrides and return the port as a number.
- **container-config-2** - Before listening, require a nonempty string for the selected manifest path or releases directory and for the host. The port must be a positive decimal integer from 1 through 65535.
- **container-config-3** - Disk caching is optional. Scope its directory to the image's runtime-file digest. Require `sha256:` followed by 64 lowercase hex digits for either the built-in key or an explicit override.

## Standalone container manifest

- **container-manifest-1** - Accept an empty module list. Deduplicate module names in first-occurrence order.
- **container-manifest-2** - Require a readable JSON object whose only field is a `modules` array of exact names from compat data. Reject malformed input, extra fields and unknown modules.

## Standalone container lifecycle

- **container-lifecycle-1** - Start preparation once. A successful baseline changes the state from `started` to `ready`. Set `fullyWarmed` only after all buckets succeed.
- **container-lifecycle-2** - Enable script delivery once the baseline is ready. Keep it available if a later bucket fails.
- **container-lifecycle-3** - Report terminal failures as `manifest_invalid`, `plan_failed`, `baseline_build_failed` or `bundle_build_failed`. Status exposes the stage code and readiness flags. Exception details stay in logs.
- **container-lifecycle-4** - Log each startup incident once with the underlying error or failed bundle IDs. Script requests never retry preparation. If logging throws, fall back to stderr when available.

## Standalone container HTTP

- **container-http-1** - Status responses use `Cache-Control: no-store`. Status remains available after preparation failure. A registered script returns 503 with `no-store` until its baseline is ready.
- **container-http-2** - Forward GET requests for `/polyfills.js` or `/polyfills/:release.js` according to the selected mode. Preserve script bytes, encoding, cache headers and validators. Disable HEAD on script and status routes.
- **container-http-3** - Log an unexpected script handler error once. Before headers are sent, clear pending headers and return 500 with `no-store`. After headers are sent, destroy the socket. A logging failure must still allow the response to terminate.

## Standalone container process

- **container-process-1** - Open the listener before preparing the manifest. Invalid manifests remain observable through status. A valid manifest produces a baseline and starts the remaining warm-up.
- **container-process-2** - Invalid listener settings or listen errors exit nonzero. On termination, allow accepted requests to finish. Execution through a symlink starts the listener. Importing the entry point with no script argument leaves it inactive.
- **container-cache-1** - A replacement instance reuses complete cached bundles for the same image and plan on the same volume. Rebuild incomplete bundles. Isolate versioned caches by release directory.

## Standalone container releases

- **container-releases-1** - Configure either a manifest path or a releases directory. A retention override requires versioned mode and a positive integer duration in seconds. Reject conflicting settings before listening.
- **container-releases-2** - Scan release manifests independently. Each defines its own scope. Unknown and expired releases return 404 with `no-store`. Directories cannot publish or retire a release.
  - A failed directory read preserves registrations and pauses pending warm-up. A failed metadata read preserves known files for that release while others are reconciled. Continue scanning even if error reporting fails.
  - A listed symlink losing its target preserves the known registration. Removal of the manifest directory entry withdraws the release. A filesystem error on initial manifest read is retryable on a later scan. Invalid contents and build failures are terminal for that registration.
- **container-releases-3** - A present manifest without a retirement marker remains active indefinitely. A valid marker sets expiry to its timestamp plus retention. If a listed marker's target is unreadable, withhold the release at its deadline until a scan confirms or invalidates the marker. Serve only the requested release.
- **container-releases-4** - Versioned script URLs use the fixed URL's browser selection, encoding negotiation and revalidation. A validator for different bytes requires a fresh response body.
- **container-releases-5** - Prepare the baselines waiting at the start of each batch. Each becomes available immediately. Between batches, warm the first eligible prepared release, skipping expired or unreadable entries. Warm one release's buckets at a time.
  - New arrivals enter the next batch. Requeue retryable manifest reads behind waiting baselines on a later scan, after the batch gives a prepared release its turn or finishes without one.
- **container-plan-worker-1** - Reuse one worker for planning off the HTTP thread. Its plan and warnings must match synchronous planning. Existing releases continue serving and revalidating while another plan is pending.
- **container-plan-worker-2** - A rejected plan or worker exit settles the active request. Replace an exited worker for subsequent plans. Shutdown terminates the worker, settles pending work and allows accepted HTTP requests to finish.
