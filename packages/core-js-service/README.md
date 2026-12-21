# @core-js/service

Serves a core-js bundle selected for the visitor's browser. Supply the complete list of core-js modules the application may use (`scope`) **before** the application build filters modules by browser target. Unrecognized browsers receive the **baseline**, a bundle covering the application's declared targets.

Requires Node.js `^22.18.0 || >=24.11.0`. The package exports ES modules and TypeScript declarations.

## Express

Register the middleware after `compression()` and before routes that serve HTML. Set `Content-Type: text/html` with `res.type()` or `res.setHeader()` before writing the body. The middleware scans up to 4096 bytes to insert or reuse a blocking script before application code. It skips compressed, partial and UTF-16 bodies, responses with sent headers, and responses that declare `ETag`, `Content-Digest` or `Repr-Digest` in `Trailer`.

The middleware removes stale body headers when it changes the HTML. If the media type changes during buffering, it forwards the original bytes in order and removes stale body headers while the headers are still writable. After the handler sends the headers, the next body write forwards any buffered prefix immediately.

```js
import compression from 'compression';
import express from 'express';
import polyfillService from '@core-js/service/express';

const app = express();
const polyfills = polyfillService({
  scope: ['es.array.at', 'es.object.group-by'],
});

app.use(compression());
app.use(polyfills);
app.use(express.static('public'));
await polyfills.service.start().ready;
app.listen(3000);
```

This example waits for the baseline before accepting requests. If the build fails, the app never starts listening. Without the explicit `start()` call, the first request through the middleware waits for the baseline and a build failure leaves pages without the injected tag.

Full HTML responses from `express.static` support insertion. Page handlers own conditional and range requests. The middleware leaves HEAD requests to the page handler and preserves the headers of 304 and partial responses. To validate the final HTML with an ETag, insert the tag with `polyfills.service.scriptTag()` before `res.send()` and set the page's `Vary` for the delivery mode.

The middleware reads the `Content-Security-Policy` response header. An empty applicable script source list or a sole `'none'` disables insertion. For a new tag it uses a nonce shared by all policies that list nonces. If those policies have no common nonce, it inserts the tag without one and warns.

To render your own blocking tag, prepend the middleware's mount path to `polyfills.service.srcFor(req.headers)` and let your template escape the HTML attribute. The middleware preserves the tag and its attributes when the parsed `src` matches that string exactly. Writing a literal space in place of `%20` can produce a second tag.

Script URLs start with the Express mount path followed by the service's `route` (default `/__core-js`). For example, with `delivery: 'fixed'`, `app.use(polyfills)` serves `/__core-js/polyfills.js`, and `app.use('/app', polyfills)` serves `/app/__core-js/polyfills.js`. To use the latter URL with middleware mounted at the root, set `route: '/app/__core-js'`.

## Delivery and caching

| | `delivery: 'bundle'` (default) | `delivery: 'fixed'` |
| --- | --- | --- |
| Script URL | `<route>/<bundleId>.js`, selected on the HTML request | `<route>/polyfills.js`, selected on the script request |
| HTML caching | Adds `User-Agent, Accept-Encoding` to `Vary` when selecting a tag, including reuse of an existing tag | The same tag for every browser. Preserves existing `Vary`. |
| Script caching | `public, max-age=31536000, immutable, no-transform`. Varies by `Accept-Encoding`. | `private, no-cache, no-transform`. Varies by `User-Agent, Accept-Encoding`. |
| Selected bundle still warming | `302` to the baseline URL with `Cache-Control: no-store` | Serves baseline bytes at the same URL |

Bundle ID URLs work in both modes. The service's ETag includes the bundle ID, the selected stored encoding and the SHA-256 digest of that representation. The fixed URL's ETag also includes the generation ID. With a matching `If-None-Match`, GET and HEAD return `304`. Other methods return `412`. HEAD requests receive the corresponding GET headers without a body.

Both handlers return `406` when the client accepts no eligible encoding. For a ready bundle ID URL, the eligible encodings come from that bundle, including retained generations. The fixed URL and unavailable bundle ID URLs use the configured encodings. With an acceptable encoding, an unknown ID or a missing baseline ID returns `404`. The fixed URL returns `503` with `Cache-Control: no-store` when neither the selected bundle nor the baseline is available.

Configure proxies and CDNs to honor `Vary` and `Cache-Control` and forward `User-Agent`, `Accept-Encoding` and `If-None-Match` unchanged. The service uses the browser's advertised `zstd` support to identify some iOS versions.

### Updating an application

During a rolling update, a browser can get HTML from one replica and request its script from another. Keep both versions' scripts available for as long as visitors can load either version of the HTML, including from a cache or after a rollback.

**Bundle URLs.** An old replica can return `404` for a new bundle ID, and a new replica with an empty cache can return `404` for an old ID. Set up routing for both versions before publishing new HTML.

- **Separate routes.** Set `route` to a different path for each version, such as `/polyfills/v1` and `/polyfills/v2`. Have your proxy forward each prefix to the corresponding replicas.
- **Shared route with a [disk cache](#disk-cache-ownership-and-upgrades).** Follow these steps even if the replicas share a disk.
  1. Let the old service finish warming without cancellation. Check that `(await service.start().warmed).failed` is empty. `ready` only guarantees the baseline.
  2. Copy or mount the required generations before calling `createService()` or `polyfillService()` on each new replica. The service scans the cache once, when you create it. Waiting until `start()` can be too late.
  3. Verify that each new replica serves both versions' URLs, then switch script traffic to those replicas.

`retain` counts previous generations on disk. The default keeps one. If cached HTML can reference bundles from two previous generations, set `retain` to at least `2` before either generation is pruned.

**Fixed URL.** Every replica serving the URL needs a `scope` covering both versions before you publish new HTML. Remove modules used only by the old version once visitors can no longer load its HTML.

## Startup

Creating the service computes the bundle plan synchronously. The baseline covers all declared browser targets. The service builds separate bundles only for browsers it can identify from request headers.

- `start()` returns the same `{ ready, warmed }` object on every call. `ready` resolves to `true` when the baseline was built and `false` when it was reused.
- After baseline readiness, remaining bundles warm in the background, highest traffic share first. To defer that work, pass a `beforeBuckets` hook to the first `start()` call. `warmed` resolves to `{ built, failed }` with IDs of bundles built or failed during this phase.
- To stop background warm-up, pass an `AbortSignal` as `signal` on the first `start()` call. After the baseline and hook finish, workers complete any buckets already claimed. Aborting skips the remaining queue and automatic pruning.
- A baseline failure rejects both promises. Express then passes HTML through without inserting a tag. A failed `beforeBuckets` rejects `warmed` and skips bucket builds. A failed bucket leaves the baseline available and skips automatic pruning.

## Options

| Option | Default | Effect |
| --- | --- | --- |
| `scope` | Required | Array of core-js module names the application may use. |
| `targets` | Project Browserslist config, otherwise the full core-js range | Supported browsers as a Browserslist query or a core-js compat target object. An empty string falls back to project config. A query with no supported browsers builds only the full-range baseline. |
| `configPath`, `browserslistEnv` | Browserslist defaults | Set the project config directory and select the Browserslist environment. Top-level values override the corresponding fields in `targets`. For explicit queries, Browserslist looks up usage statistics and shared configs (`extends`) from the working directory. |
| `ignoreBrowserslistConfig` | `false` | Set this top-level service option to `true` to skip the project config lookup. The service ignores this field inside `targets`. |
| `exclude` | `[]` | Exclude modules by name or regular expression. |
| `version` | `'node_modules'` | `'node_modules'` or `null` selects the core-js version installed for `@core-js/builder`. `'package.json'` reads the project's declared dependency. An explicit core-js 4 version must include the minor component. |
| `minify` | `true` | Minify generated bundles. |
| `route` | `'/__core-js'` | Base path for script URLs, relative to the mount point. Must start with `/`. Spaces and Unicode are URL-encoded. Existing percent escapes are preserved. |
| `delivery` | `'bundle'` | `'bundle'` uses a URL containing the selected bundle ID. `'fixed'` uses one URL and selects the bundle on the script request. |
| `compression` | `{ identity: true, gzip: true }` | Set the complete list of stored encodings. Use booleans for `identity`, `gzip` and `br`, or zlib options for either compressor. The service reads these options at creation. Enable at least one encoding. |
| `directory` | `null` | Keep bundles in memory. To reuse them across restarts, set a separate directory per application. The service owns the `core-js-service` subdirectory. |
| `retain` | `1` | Previous generations to keep on disk after a successful warm-up. `0` keeps only the current one. `null` keeps all. |
| `warn` | `console.warn` | Receive a message once per condition per service instance. |

For HTTP delivery, leave `finishFlush` at its default or set it to `Z_FINISH` for gzip or `BROTLI_OPERATION_FINISH` for Brotli. Brotli requires an empty or omitted `dictionary` and a disabled or omitted `BROTLI_PARAM_LARGE_WINDOW`. The service rejects `BROTLI_OPERATION_EMIT_METADATA` for `br.flush` because it treats the script as metadata. Incompatible settings throw at service creation.

### Disk cache ownership and upgrades

The service resolves a relative `directory` against the working directory when you create the service. Changing the working directory later does not move the cache.

Reserve `<directory>/core-js-service/` for this application's cache. Keep other files outside it. After a successful warm-up, the service deletes each generation beyond `retain` **with all its contents**, including incomplete bundles and any files you added.

The service ignores everything alongside `core-js-service/`, including generations stored directly under `directory` by earlier versions. Without migration, the first start rebuilds the current bundles and URLs unique to older generations return `404`.

To keep older bundle URLs, stop all writers before the first start with the new version. Move only this application's known service generation directories into `<directory>/core-js-service/`, preserving their names and contents. Set `retain` high enough to keep the generations still referenced by cached pages.

## Without Express

```js
import createService from '@core-js/service';

const service = createService({ scope: ['es.array.at'], delivery: 'fixed' });
await service.start().ready;
```

- Header names are case-insensitive. If two keys differ only in case, the last value wins. Pass repeated `Accept-Encoding` or `If-None-Match` values as an array and `User-Agent` as a single string.
- For fixed delivery, use `service.scriptUrl` (default `/__core-js/polyfills.js`) as the `src` of a blocking script before application scripts. Route that path to `service.serveScript(request, response)`.
- For bundle delivery, use `service.srcFor(request.headers)` as the script source and pass requests for `<route>/<bundleId>.js` to `service.serve(request, response, bundleId)`. Vary the HTML by `User-Agent` and `Accept-Encoding`.
- To insert the tag into an HTML prefix, use `service.scriptTag(prefix, { src, csp })`.

## Diagnostics

Express exposes the service as `polyfills.service`. Use `service.identify(headers)` to inspect the visitor's browser and `service.chooseBundle(headers)` to find the selected bundle ID.

Treat `service.config` and `service.plan` as read-only. They describe the effective settings (including `config.versions`) and the plan used for selection and warm-up. The plan lists the baseline and browser buckets. For each engine, `plan.byEngine` lists thresholds in ascending order. The matcher uses the last entry whose `version` is at or below the browser version, or the baseline if none qualifies.

`service.bundles` exposes the current `generation` ID and configured `encodings`. Use `has(id)` to check completeness in the current generation. `get(id, encoding)` returns a copy of the bytes and `modules(id)` lists the modules. Both can read retained bundles and return `null` for missing data.

## Standalone container

The `@core-js/service/container` and `@core-js/service/container/build-plan` entry points are for the matching version of the standalone container. They may change together with it.

The container accepts a module manifest and serves a script through a same-origin proxy. The application places the blocking tag in its HTML. Single-manifest deployments use `/polyfills.js`. Versioned deployments use `/polyfills/<release>.js`. For manifest format, Docker commands, readiness checks and rollout, see the [container deployment guide](../core-js-service-container/README.md).
