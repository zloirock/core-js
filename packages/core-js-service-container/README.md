# Connect an application to the containerized polyfill service

The standalone container reads a module manifest, builds browser-specific core-js bundles, and serves them at `/polyfills.js`. Your application supplies the manifest, includes a blocking script tag, and proxies that path to the container. The container does not modify your HTML or generate the manifest.

## Prerequisite: a ready module manifest

Before starting the container, you need a JSON manifest containing the complete list of core-js modules your browser application might use, **before filtering by browser targets**. Producing this list is outside the scope of the container integration; this repository does not provide a manifest generator for applications.

The container accepts a JSON object with only a `modules` array of exact names from `@core-js/compat/data`. Include the dependencies your application needs. For example, to use `Array.from` on strings in browsers without a string iterator, include `es.string.iterator` as well.

```json
{
  "modules": ["es.array.from", "es.string.iterator", "es.promise.constructor"]
}
```

Keep manifests small and remove duplicate names before deployment. The container reads
each file in full without a size limit. Parsing and checking a large list on the HTTP thread
can delay requests, including those for releases already serving traffic.

The example below assumes the ready manifest is available as `app-modules.json` in the monorepo root. The container runs as the unprivileged `node` user (UID `1000`), so that user must be able to read the mounted file. If the manifest names an unknown module, the HTTP listener stays up and `/status` reports `manifest_invalid`. The container reads the file once at startup; to use a different manifest, start a replacement container. The image supplies the core-js version independently of the manifest.

## Build and start the container

Run these commands from the repository root. The image is built from the current checkout of the monorepo:

```sh
docker build -f packages/core-js-service-container/Dockerfile -t core-js-service .
docker run --rm --name core-js-service -p 127.0.0.1:3000:3000 \
  -v "$PWD/app-modules.json:/config/modules.json:ro" \
  --mount type=volume,source=core-js-service-cache,target=/var/cache/core-js \
  -e CORE_JS_MANIFEST_PATH=/config/modules.json \
  -e CORE_JS_CACHE_DIR=/var/cache/core-js core-js-service
```

This example makes the service available to a proxy running on the same host. If your proxy runs in a different container or on another host, connect it to the service over your deployment network instead; do not use `127.0.0.1` as the proxy's upstream address unless both processes share a network namespace. The container listens on `0.0.0.0:3000` by default. Set `HOST` or `PORT` if your deployment needs a different listener, and update the port mapping and proxy address accordingly.

With `HOST=localhost` the service may listen on both IPv4 and IPv6. An occupied address
prevents startup. To listen on one address, set `HOST` to its IP address. Set the proxy's
upstream idle timeout below Fastify's 72-second keep-alive timeout.

The [ignore rules](Dockerfile.dockerignore) for this Dockerfile exclude the root-level `app-modules.json`
from the build context. You can also keep the manifest with your application outside the monorepo
and use its absolute path as the mount source.

The named volume keeps bundles across container replacements. Set `CORE_JS_CACHE_DIR` to its mount.
Give each replica its own writable volume or directory. Keep the cache out of image layers.
On OverlayFS, renaming a directory from a lower layer can fail with `EXDEV`, leaving obsolete
generations on disk.

The image includes a cache key computed at build
time from the packaged service, its dependencies, and the Node runtime. Changes to those inputs
use a separate directory even when the core-js version stays the same. The `node` user (UID `1000`)
needs write access if you mount your own directory. The builder also needs a writable temporary
directory even with caching disabled. For a read-only root filesystem, mount a writable `tmpfs` at `/tmp`.

Reserve the `core-js-service/` subdirectory under each cache key or release for the service.
Cleanup deletes obsolete copies and all files inside them. The service ignores earlier cache formats.
Cleanup only runs inside the current key. After the rollback window closes, remove obsolete
key directories from the volume yourself. First stop every container using the key and make sure
no deployment can restart with it. For individual releases, follow the [release cleanup instructions](#check-release-status).

To pin the cache directory across restarts, set the same explicit
`CORE_JS_IMAGE_DIGEST` for the same image (`sha256:` and 64 lowercase hexadecimal digits).
When deploying a new image, update the override to the new image's digest or remove it to use
the built-in key. For disk caching when running the package directly from a checkout, supply
an explicit digest because the checkout has no built-in key.

On restart with the same image and module set, the service loads complete bundles from the cache
and builds any that are missing, incomplete, or damaged. The baseline becomes ready as soon as it is
available. With `CORE_JS_CACHE_DIR` unset, the service stores bundles in memory. It also falls back
to memory and logs a warning if writing to the cache fails.

In single-manifest mode the container keeps the previous generation on disk for rollback.
Only the current generation's scripts are loaded into memory. Rolling back on the same volume
and image key can reuse intact scripts. Wait for `baselineReady` before switching traffic to
the replacement. It can return `503` until the baseline is ready.

Set `CORE_JS_MAX_PARALLEL_BUILDS` to a positive safe decimal integer without leading zeros to limit background builds in either mode. By default the service uses half the CPUs available to Node, rounded down, with a minimum of one. The setting can only lower that limit. Node may see more CPUs than the container quota permits. Measure peak memory during a cold start with your full manifest and allow for all active releases and overlapping replicas.

## Check readiness

The container accepts only `GET` on script and status routes. A `HEAD` request returns `404`. Check readiness before sending application traffic to the container.

```sh
curl -fsS http://127.0.0.1:3000/status
```

The endpoint always returns HTTP `200`, **including when preparation fails**. Inspect the JSON fields instead of using the HTTP status as a readiness signal:

| Condition | Meaning |
|---|---|
| `state: "started"`, `baselineReady: false` | The manifest, plan, or baseline is still being prepared. |
| `state: "ready"`, `baselineReady: true`, `fullyWarmed: false` | The baseline works; other bundles are still warming. |
| `state: "ready"`, `baselineReady: true`, `fullyWarmed: true` | All planned bundles are available in memory. Check the logs for disk cache warnings before relying on reuse. |
| `state: "error"`, `baselineReady: false` | Preparation failed; the script endpoint is unavailable. |
| `state: "error"`, `baselineReady: true` | Later warm-up failed; the baseline remains available. |

Before `baselineReady` is true, `/polyfills.js` returns `503` with `Cache-Control: no-store`. Afterward, the service can return the baseline while a visitor's bundle is still warming. For a deployment that requires all planned bundles to be built before switching traffic, wait for both `state: "ready"` and `fullyWarmed: true`. On error, check the container logs: `/status` reports an `errorCode` (`manifest_invalid`, `plan_failed`, `baseline_build_failed`, or `bundle_build_failed`) without exposing exception details. A failed instance does not retry preparation; start a replacement instance after correcting the cause.

On `SIGTERM` or `SIGINT`, the container stops scheduling background bundles. Builds and writes already in progress finish, and accepted HTTP requests can complete.

## Proxy the script through your application origin

The example uses NGINX 1.23 or later on the same host as the container. It forwards repeated `Accept-Encoding` fields, but drops an explicitly empty field. In that case the service defaults to gzip instead of sending uncompressed bytes. Use the njs variant below if you need to preserve this distinction.

Add this location to the application's server block.

```plaintext
location = /polyfills.js {
    proxy_pass http://127.0.0.1:3000/polyfills.js;
    proxy_pass_request_headers off;
    proxy_set_header User-Agent $http_user_agent;
    proxy_set_header Accept-Encoding $http_accept_encoding;
    proxy_set_header If-None-Match $http_if_none_match;
    proxy_cache off;
    expires off;
}
```

For exact negotiation, install the njs HTTP module for your NGINX build (njs 0.6 or later). Replace `$http_accept_encoding` in the location above with `$script_encoding`.

Save this module as `/etc/nginx/selection.js`. An empty field requests uncompressed bytes. For an absent field, returning an empty string tells NGINX to omit the header.

```js
function acceptEncoding(request) {
  const values = [];
  request.rawHeadersIn.forEach(field => {
    if (field[0].toLowerCase() === 'accept-encoding') values.push(field[1]);
  });
  if (!values.length) return '';
  return values.join(', ') || 'identity';
}

export default { acceptEncoding };
```

Load `ngx_http_js_module` once at the top level of the NGINX configuration and register the function in `http`.

```plaintext
load_module modules/ngx_http_js_module.so;

http {
    js_import selection from /etc/nginx/selection.js;
    js_set $script_encoding selection.acceptEncoding;
    # ...
}
```

Forward the original `User-Agent`, `Accept-Encoding` and `If-None-Match` through every proxy. Compare direct and proxied requests with no `Accept-Encoding`, an empty field and two fields such as `br, identity;q=0` followed by `gzip`. Check the status, encoding, `Cache-Control` and `ETag`. Verify that cookies, credentials and custom headers do not reach the container. The service uses explicit support for `zstd` to identify some iOS versions even though it never sends zstd. Adding it can leave iPhones and iPads before 26.2 without required polyfills. If an upstream proxy replaces the original field, strip any unverified `zstd` before selection, at the cost of a potentially larger script. Dropping the entire field allows gzip. This does not prevent an unsupported encoding or a `406`. Only advertise encodings the visitor accepts. Forward the response unchanged to honor `no-transform`. If the proxy cannot do this, route script requests around it.

Exclude script paths from service worker caches. Disable shared caching for script paths, including any positive minimum TTL on CloudFront. Remove inherited `CDN-Cache-Control` and `Surrogate-Control` overrides even on errors. Disable inherited compression and decompression filters such as NGINX `gunzip` that can change the bytes and invalidate the strong `ETag`. Do not generate a `304` from a stale copy during a container switch. Preserve the response headers: the service uses `Cache-Control: private, no-cache, no-transform`, `Vary: User-Agent, Accept-Encoding`, and an `ETag` for the selected representation. Keep `/status` accessible to your deployment's health check; it does not have to be exposed to visitors.

## Add the script to your HTML

Place a normal, blocking script tag before any application script that needs polyfills. Use the same-origin path handled by your proxy:

```html
<script src="/polyfills.js"></script>
<script src="/app.js"></script>
```

Do not add `async` or `defer` to the polyfill tag: dependent application code must run only after it loads.

## Verify the integration

After the proxy points to a ready container, request the script through your application's origin:

```sh
curl -i -H 'Accept-Encoding: identity' https://your-app.example/polyfills.js
```

Expect HTTP `200` with JavaScript, `Vary: User-Agent, Accept-Encoding`, and an `ETag`. Load an application page and confirm that `/polyfills.js` finishes before your application scripts run. If the script returns `503`, check `/status` and the container logs before routing traffic to that instance.

## Update the service

For a new manifest or image, start a replacement container without stopping the current one.
Use a separate cache or omit `CORE_JS_CACHE_DIR`. In single-manifest mode you can reuse the previous volume once the previous container reports `fullyWarmed: true` at `/status` and its logs show no disk warnings.

For example, after building the replacement image, use a different name and host port:

```sh
docker run -d --rm --name core-js-service-next -p 127.0.0.1:3001:3000 \
  -v "$PWD/app-modules.json:/config/modules.json:ro" \
  -e CORE_JS_MANIFEST_PATH=/config/modules.json core-js-service
curl -fsS http://127.0.0.1:3001/status
```

Repeat the status check until the replacement reaches your required readiness state, then switch the application's proxy to the replacement. Keep the old instance available until traffic has moved. The container does not perform that switch, and editing the mounted manifest does not update an already running instance.

If the new application needs additional modules, add them to the existing manifest and
roll it out to every container serving `/polyfills.js` before publishing the application.
Keep modules that older pages still use. You can remove them in a later update, once visitors
can no longer load those pages, including from cached HTML.

## Use versioned URLs

Use this mode when visitors can load several versions of the application, for example when
some terminals are pinned to an older release, during a gradual rollout, or while old HTML
is cached. Each version of the HTML points to the manifest for its own release. The container
chooses a bundle for the requesting browser.

Mount a stable, read-only directory at `/releases` and set `CORE_JS_RELEASES_DIR=/releases` in place of
`CORE_JS_MANIFEST_PATH`. UID `1000` needs read and search permissions on the directory.
The container checks the directory at startup and about once a second
afterward. Update individual files on the host. Replacing the directory itself can leave the
container watching the old mount.
The proxy should forward `/polyfills/` with the same headers and cache rules as `/polyfills.js`.
If the app already uses `/polyfills.js`, route the new prefix to a versioned container alongside
the existing container. Keep the fixed route available until visitors can no longer load HTML
that uses it.

1. Publish a manifest such as `release-42.json` in the directory. Use the same `modules` format
   as above. Release IDs are 1 to 64 lowercase ASCII letters, digits, or hyphens, starting with
   a letter or digit. Write to `release-42.json.tmp` in the same directory. Avoid temporary names that match
   a manifest or retirement marker. For example, `tmp.json` would register a release named `tmp`. Make sure UID `1000`
   can read the file before renaming it into place. Files created by `mktemp` are normally
   readable only by their owner. Use a new ID for each release and keep each published manifest immutable.
2. Wait for `GET /status/release-42` to report `baselineReady: true` on every container serving
   the script. Then publish the HTML with a blocking tag before the application scripts.

   ```html
   <script src="/polyfills/release-42.js"></script>
   ```

### Keep several releases active

A release stays active indefinitely while its manifest is present and it has no retirement
marker. For example, terminals pinned to release 41 can keep receiving HTML with
`/polyfills/release-41.js` while other terminals use `/polyfills/release-42.js` or a later release.
Keep the manifests for all active releases on every replica. A new replica can build them from scratch.
Use separate writable cache directories for containers that run at the same time. Even after warm-up, both containers can discover a new release and start building it.
Each release builds and stores its own bundles, even if two manifests are identical. The disk cache saves rebuilds on restart. All loaded bundles still occupy memory.

For example, a full-range manifest of 333 modules produced 199 bundles on Node 26. The uncompressed and gzip bytes alone occupied about 45 MiB per release, or 90 MiB for two overlapping releases. Allow extra memory for the runtime, planning and builds. Include retired releases that can still serve traffic.

The container starts each warm-up batch with the baselines already waiting. Each release can
serve requests as soon as its own baseline is ready. Between batches the container warms the
remaining bundles for one prepared release. Releases discovered during a batch or during bundle
warm-up join the next batch.

### Retire a release

Once the origin stops serving a release's HTML to all users, add an empty file named
`<release>.retired.<unix-seconds>` to record when that happened. For example, to retire
`release-41` at the current time, run this on the host in the directory mounted at `/releases`:

```sh
touch "release-41.retired.$(date +%s)"
```

Set `CORE_JS_RELEASE_RETENTION_SECONDS` to cover how long cached HTML can still be served after
retirement. The default is seven days (604800 seconds). Keep the manifest in place throughout
this period. Removing it withdraws the release on the next scan that sees it missing.
The release expires at the earliest marker timestamp plus the retention period, including
across restarts. After expiry, remove the manifest before its markers. Use the same files and
retention setting across replicas.

Before rolling back, make sure every replica can see the release manifest and remove all its
retirement markers. The old deadline still applies until each replica scans the directory
after the removal. During the retention period, both `/status` and `/status/<release>` can
already report readiness before that scan.

If you cannot confirm a fresh scan, restart or replace the replicas once the markers are gone
from their mounted directories. Before serving the old HTML again, check `/status/<release>`
for `baselineReady: true` on every replica. Add a new marker when you retire the release again.

### Check release status

`GET /status` returns `{ "state": "started" }` before the initial scan finishes and `{ "state": "ready" }` after a successful scan. Check
`GET /status/<release>` for warm-up progress. If a scan fails, the catalog
reports `state: "error"` and `errorCode: "releases_unavailable"`. A ready baseline remains available.
The scanner ignores names outside the manifest and marker formats, including timestamps in
milliseconds. A new manifest link with a missing target does not register a release.
Check the status of the intended release before routing traffic to it. If a previously
readable manifest link points to a directory, the catalog reports an error and keeps the
registration until the entry is removed or the release expires.

A failed directory scan pauses pending work. If the container cannot read one entry's
metadata, it pauses pending work for that release. Scans check file metadata without
rereading a manifest that has already loaded. A filesystem error while reading a manifest during
preparation sets `errorCode: "manifest_unavailable"` in the release status. The container
retries the read on a later scan.
Once a listed marker reaches its deadline, the release stays unavailable while the container
checks a missing marker target. A readable retirement marker confirms expiry.
The container continues discovering other releases. Per-release status has the same fields
as in single-manifest mode. Unknown or expired releases return `404` for both status and
script requests. A known release returns `503` for the script until its baseline is ready, including after a preparation failure.
A failed release reports its own error code and leaves other releases available. Use a fresh
release ID to stage a corrected manifest.

Before switching traffic to a replacement versioned container, check its `GET /status/<release>`
for every release whose URL still needs to work, including releases in their retention period.
Wait for each release to report `baselineReady: true`.

With disk caching enabled, each release has its own cache under
`<cache-directory>/<cache-key>/releases/<release>`. A `404` for an expired release can precede
the end of its warm-up. Delete the cache only after the release has expired and its warm-up
has finished. If you cannot confirm that after a `404`, stop the container before deleting the cache. If the release becomes active again, the
container waits for the old warm-up to settle before reusing its cache.
