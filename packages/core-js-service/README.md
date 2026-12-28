# @core-js/service

Serves a core-js bundle selected for the visitor's browser. Supply the complete list of core-js modules the application may use (`scope`) **before** the application build filters modules by browser target. Unrecognized browsers receive the **baseline**, a bundle covering the application's declared targets.

Requires Node.js `^22.18.0 || >=24.11.0`. The package exports ES modules and TypeScript declarations. Install optional dependencies for your platform. Importing the service loads the native Rolldown and SWC bindings even with a warm disk cache. The service plans and builds with the version of core-js installed for `@core-js/builder`.

## Usage

```js
import createService from '@core-js/service';

const service = createService({ scope: ['es.array.at'], delivery: 'fixed' });
await service.start().ready;
```

- Pass Node.js request and response objects. In Fastify, call `reply.hijack()` and pass `request.raw` and `reply.raw`. Set application headers such as CORS and `Vary` on `reply.raw` before handing it off. Convert Fetch headers with `Object.fromEntries(headers)`.
- Header names are case-insensitive. If two keys differ only in case, the last value wins. Pass repeated `Accept-Encoding` or `If-None-Match` values as an array and `User-Agent` as a single string.
- For fixed delivery, use `service.scriptUrl` (default `/__core-js/polyfills.js`) as the `src` of a blocking script before application scripts. Route the corresponding local path to `service.serveScript(request, response)`.
- For bundle delivery, use `service.srcFor(request.headers)` as the script source and pass requests for `<route>/<bundleId>.js` to `service.serve(request, response, bundleId)`. Include both `User-Agent` and `Accept-Encoding` in the HTML cache key.

Include the public prefix in `route`. For example, with `route: '/app/js'` the public script URL is `/app/js/polyfills.js`. If a proxy strips `/app` or a Fastify plugin supplies that prefix, register `/js/polyfills.js` locally. Fastify expects decoded spaces and Unicode in route definitions. A relative redirect to the baseline preserves the public prefix.

Use `service.urlOf(bundleId)` to construct a bundle URL. The service strips trailing slashes from `service.config.route`, so `route: '/'` gives `/<bundleId>.js`.

## Delivery and caching

| | `delivery: 'bundle'` (default) | `delivery: 'fixed'` |
| --- | --- | --- |
| Script URL | `<route>/<bundleId>.js`, selected on the HTML request | `<route>/polyfills.js`, selected on the script request |
| HTML caching | Set `Vary: User-Agent, Accept-Encoding` and configure the CDN to key on both headers. | The same tag works for every browser. |
| Script caching | `public, max-age=31536000, immutable, no-transform`. Varies by `Accept-Encoding`. | `private, no-cache, no-transform`. Varies by `User-Agent, Accept-Encoding`. |
| Selected bundle still warming | `302` to the baseline URL with `Cache-Control: private, no-store` | Serves baseline bytes at the same URL |

Bundle ID URLs work in both modes. The service's ETag includes the bundle ID, the selected stored encoding and the SHA-256 digest of that representation. The fixed URL's ETag also includes the generation ID. With a matching `If-None-Match` within the header limit, GET and HEAD return `304`. Other methods return `412`. HEAD requests receive the corresponding GET headers without a body.

A planned bundle is ready only when the current generation has all configured encodings. For a saved ID outside the plan, the bundle URL can serve encodings from retained generations. In all other cases, including unknown IDs, the handlers negotiate among the configured encodings.

Both handlers return `406` when an `Accept-Encoding` field within the limit rules out every eligible encoding. With an acceptable encoding, an unknown ID or a missing baseline ID returns `404`. The fixed URL returns `503` when neither the selected bundle nor the baseline is available. Redirects and errors use `Cache-Control: private, no-store`. A `304` keeps the cache policy of the corresponding `200` response.

Without `Accept-Encoding`, the service prefers gzip, then identity, then Brotli. An empty field accepts only identity. For equal explicit weights, Brotli takes priority over gzip and identity.

The service limits each of `User-Agent`, `Accept-Encoding` and `If-None-Match` to 1024 UTF-16 code units, counting the comma and space between repeated list fields. For browser selection, a longer `User-Agent` selects the baseline. A longer `Accept-Encoding` supplies no `zstd` signal and selects identity if available, then Brotli or gzip. Both script handlers ignore an oversized `If-None-Match` and send the normal response.

For bundle delivery, verify the HTML cache key at every layer. Some CDNs ignore `Vary`. If either header is missing from the key, mark the page `private`, bypass shared caching and set the minimum TTL to zero. For shared HTML, use fixed delivery. On bundle URLs, cache immutable scripts but never force a positive TTL on the temporary `302` returned during warm-up.

The service trusts the `User-Agent` value. Some browsers send another browser's complete string, for example to resist fingerprinting. Apart from a few known strings, the service cannot tell them from the browser they imitate. If the string claims a newer version than the real one, the visitor can receive a bundle without required polyfills.

Forward the visitor's original `User-Agent`, `Accept-Encoding` and `If-None-Match` wherever you control the proxy. Compare the headers at the browser and at the service, including on HTML requests that select a bundle. Normalizing the encoding list can cause an unsupported encoding or a `406`.

[Cloudflare](https://developers.cloudflare.com/speed/optimization/content/compression/) sends `br, gzip` to the origin by default. Managed platforms such as [Render](https://render.com/articles/how-render-handles-ddos-attacks) and [DigitalOcean App Platform](https://docs.digitalocean.com/products/app-platform/details/limits/) also route traffic through Cloudflare. You may have no way to recover the original field in the application. Test with a client that requests only `identity` and one that advertises `zstd`.

The service uses explicit, positive `zstd` support as an iOS version signal even though it never sends zstd. A proxy that adds this token can cause missing polyfills on iPhones and iPads running versions before 26.2. If the proxy cannot preserve the original field, strip any unverified `zstd` before selection. This can increase the bundle size. Only advertise encodings the visitor accepts. Forward the response unchanged to honor `no-transform`. If the proxy cannot do this, bypass it for script requests. Some iOS browsers report a frozen OS version, and Firefox can send the same `Version/...` and `Mobile/...` tokens as Safari. Without a stronger signal, Safari can receive polyfills for older versions.

Honor `Vary` and `Cache-Control`. Disable shared caching for fixed URLs, including any positive minimum TTL on CloudFront. Remove inherited `CDN-Cache-Control` and `Surrogate-Control` overrides on all responses, including redirects and errors.

### Updating an application

During a rolling update, a browser can get HTML from one replica and request its script from another. Keep both versions' scripts available for as long as visitors can load either version of the HTML, including from a cache or after a rollback.

Browserslist can cache relative date queries within a process. Replicas started on different days can produce different script URLs from the same code. Pin browser versions or use a fixed target such as `baseline 2024`. For dated queries such as `baseline widely available on 2026-06-01`, also set `TZ=UTC` on every replica. Deploy the same dependency and browser data versions everywhere.

**Bundle URLs.** A new replica can start with an empty cache. It builds the current plan and returns `404` for bundle IDs found only in previous generations. An old replica can also return `404` for new IDs. If visitors can still load cached HTML, choose how to serve both versions before publishing new HTML.

- **Separate routes.** Set `route` to a different path for each version, such as `/polyfills/v1` and `/polyfills/v2`. Have your proxy forward each prefix to the corresponding replicas.
- **Shared route with a [disk cache](#disk-cache-ownership-and-upgrades).** To serve both versions from the new replicas, give each replica its own writable cache directory.
  1. Let the old service finish warming without cancellation. Check that `(await service.start().warmed).failed` is empty and the service reported no disk warnings. `ready` only guarantees the baseline.
  2. Before calling `createService()`, reuse a directory containing the required generations or copy a fully warmed cache into an empty directory.
  3. Verify that each new replica serves both versions' URLs, then switch script traffic to those replicas.

`retain` counts previous generations on disk. By default it keeps the most recently activated generation and the one with the most recent confirmed activation. These usually coincide. If cached HTML can reference bundles from two previous generations, set `retain` to at least `2` before either generation is pruned.

**Fixed URL.** Use a separate `route` per version if the two versions need different polyfills. To share one URL, make sure every replica's `scope` and `targets` cover both versions and `exclude` removes no module needed by either. Keep these settings while visitors can load either version's HTML, including during a rollback.

## Startup

Creating the service computes the bundle plan synchronously. The baseline covers all declared browser targets. The service builds separate bundles only for browsers it can identify from request headers.
Each process keeps its own bundles in memory. On a cold start, each instance builds its own copies. Measure peak memory during a cold start with the full application scope and allow for overlapping replicas. Node can see more CPUs than the container quota permits. Lower `maxParallelBuilds` to reduce concurrent work. A single build can still use several threads.

- `start()` returns the same `{ ready, warmed }` object on every call. `ready` resolves to `true` when the baseline was built and `false` when it was reused.
- After baseline readiness, remaining bundles warm in the background, highest traffic share first. To defer that work, pass a `beforeBuckets` hook to the first `start()` call. `warmed` resolves to `{ built, failed }` with IDs of bundles built or failed during this phase.
- To stop background warm-up, pass an `AbortSignal` as `signal` on the first `start()` call. Aborting skips unclaimed buckets. The baseline, hook and any claimed buckets still finish. The service checks for cancellation before confirming the generation on disk and again before cleanup. Neither operation is interrupted once started.
- A baseline failure rejects both promises. A failed `beforeBuckets` rejects `warmed` and skips bucket builds. A failed bucket leaves the baseline available and skips automatic pruning.

## Options

| Option | Default | Effect |
| --- | --- | --- |
| `scope` | Required | Array of core-js module names the application may use. |
| `targets` | Project Browserslist config, otherwise the full core-js range | Supported browsers as a Browserslist query or a core-js compat target object. See [relative dates and replicas](#updating-an-application). An empty string falls back to project config. A query with no supported browsers builds only the full-range baseline. |
| `configPath`, `browserslistEnv` | Browserslist defaults | Set the project config directory and select the Browserslist environment. Top-level values override the corresponding fields in `targets`. The project directory also locates local usage data (`in my stats`) for queries in that config. Explicit queries use the working directory. Even inside a project config, Browserslist looks for shared configs (`extends`) and statistics packages from the working directory first. |
| `ignoreBrowserslistConfig` | `false` | Set this top-level service option to `true` to skip the project config lookup. The service ignores this field inside `targets`. |
| `exclude` | `[]` | Exclude modules by name or regular expression. |
| `minify` | `true` | Minify generated bundles. |
| `maxParallelBuilds` | Automatic | Positive safe integer that caps simultaneous background builds per instance. It can only lower the automatic limit of half the CPUs available to Node, rounded down with a minimum of one. `service.config.maxParallelBuilds` shows the requested cap. |
| `route` | `'/__core-js'` | Public path for script URLs, including any proxy or mount prefix (for example, `/app/__core-js`). Must start with `/`. Spaces and Unicode are URL-encoded. Existing percent escapes are preserved. |
| `delivery` | `'bundle'` | `'bundle'` uses a URL containing the selected bundle ID. `'fixed'` uses one URL and selects the bundle on the script request. |
| `compression` | `{ identity: true, gzip: true }` | Set the complete list of stored encodings. Use booleans for `identity`, `gzip` and `br`, or zlib options for either compressor. The service reads these options at creation. Enable at least one encoding. |
| `directory` | `null` | Keep bundles in memory. To reuse them across restarts, set a [private directory](#disk-cache-ownership-and-upgrades) per replica. The service owns the `core-js-service` subdirectory. |
| `retain` | `1` | Previous generations to keep in each [retention group](#disk-cache-ownership-and-upgrades). `0` keeps only the current one. `null` keeps all. |
| `warn` | `console.warn` | Receive a message once per condition per service instance. Throw synchronously during configuration to reject setup. Later failures and rejected promises fall back to `console.warn`. |

For HTTP delivery, leave `finishFlush` at its default or set it to `Z_FINISH` for gzip or `BROTLI_OPERATION_FINISH` for Brotli. Brotli requires an empty or omitted `dictionary` and a disabled or omitted `BROTLI_PARAM_LARGE_WINDOW`. The service rejects `BROTLI_OPERATION_EMIT_METADATA` for `br.flush` because it treats the script as metadata. Incompatible settings throw at service creation.

### Disk cache ownership and upgrades

Use one cache directory per application and replica, including cluster workers. From `createService()` until `start().warmed` settles, the service needs exclusive access to its cache. This includes the time between `ready` and `warmed`. Overlapping starts in one directory are unsupported and can delete bundles needed by another deployment.

Once warm-up finishes, the service answers requests from memory. A replacement can then reuse the directory while the old instance serves traffic. The old instance will not see new bundles. See [updating an application](#updating-an-application) before switching traffic.

The service resolves a relative `directory` against the working directory when you create the service. Changing the working directory later does not move the cache.

A disk write failure leaves the bundle available in memory. The service warns once per issue, tries later writes and skips automatic cleanup for this run. Check for disk warnings even when `(await service.start().warmed).failed` is empty. If the disk is full, you may need to free space before restarting.

At startup the service checks saved bundles and rebuilds missing or damaged bundles in the current plan. It records a new activation even when it reuses the whole plan. The previous confirmation stays in place until warm-up succeeds and the service verifies that all planned files are present.

For a positive `retain`, the service selects the latest `retain` previous generations in activation order and the latest `retain` in confirmation order. It skips directories without bundle metadata and loads each selected generation once, newest activation first.

For example, with `retain: 1`, start a rollback from B to A and cancel it before the confirmation write. The next deployment can serve saved bundles from A (latest activation) and B (latest confirmed activation). Allow extra memory and disk space for partial deployments.

Reserve `<directory>/core-js-service/` for this application's cache. After confirmation, cleanup keeps the current generation and the previous generations selected at startup. It deletes each obsolete directory **with all its contents**, including incomplete bundles and any files you added.

The service retries failed disk reads once. If the order file is missing or fails structural validation, the service starts a new history. It cannot detect changes that leave the structure valid. For positive retention it warns and loads unlisted generations last, outside the limit, until enough newer generations have been confirmed to fill both groups. Restarting one of those generations preserves its protection until it completes or both groups fill.

A persistent error reading the order file leaves it untouched and prevents automatic cleanup. An incomplete directory scan defers cleanup. With `retain: 0`, the service can still remove accessible generations after a successful scan of the cache root.

Upgrading only Rolldown or SWC does not change bundle IDs. To deploy changed output, use a fresh cache directory and a new public route so previously cached URLs keep their original bytes.

The service ignores earlier cache formats. After a format change, expect a cold start. Bundle URLs available only in the old cache can return `404`. Keep the old route available until pages referencing those URLs have expired. Remove the old cache manually once no processes use it.

## Diagnostics

Use `service.identify(headers)` to inspect the visitor's browser and `service.chooseBundle(headers)` to find the selected bundle ID.

Treat `service.config` and `service.plan` as read-only. They describe the effective settings (including `config.versions`) and the plan used for selection and warm-up. The plan lists the baseline and browser buckets. For each engine, `plan.byEngine` lists thresholds in ascending order. The matcher starts with the last entry at or below the browser version. For Chromium-based Android WebView (version 37 or later), it uses the Chrome Android row when the plan has no Android row. If `identify` returns an `alternate`, the bundle must cover both targets. For example, a desktop Safari user agent can also represent an iPad, so the service checks iOS support too.

When a recognized browser would receive the baseline, the service can reuse a smaller bundle planned for another browser. It checks the full scope after exclusions and the syntax requirements for both engines. Among compatible alternatives it prefers the fewest modules, breaking ties by bundle ID. This does not extend the range of browsers your application supports.

`service.bundles` exposes the current `generation` ID and configured `encodings`. All three lookup methods return promises. Use `await service.bundles.has(id)` to check completeness in the current generation. `get(id, encoding)` returns a copy of the bytes and `modules(id)` lists the modules. Both can read retained bundles and return `null` for missing data.

## Standalone container

The `@core-js/service/container` and `@core-js/service/container/build-plan` entry points are for the matching version of the standalone container. They may change together with it.

The container accepts a module manifest and serves a script through a same-origin proxy. The application places the blocking tag in its HTML. Single-manifest deployments use `/polyfills.js`. Versioned deployments use `/polyfills/<release>.js`. For manifest format, Docker commands, readiness checks and rollout, see the [container deployment guide](https://github.com/zloirock/core-js/blob/v4/packages/core-js-service-container/README.md).
