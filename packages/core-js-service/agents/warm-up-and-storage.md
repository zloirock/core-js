# Warm-up and storage

## Preparation

- **configure-4** - Compression options replace the entire set of encodings. Default to identity and gzip. Capture codec options and dictionary bytes at service creation so planning and compression use the same inputs. Reject configurations that cannot deliver a complete, independently decodable response. See [compression validation](../internals/application/resolve-compression.js).
- **warm-1** - Start once and reuse both promises. Baseline failure rejects both. After `ready`, await the optional `beforeBuckets` hook, then build in descending traffic share. Hook failure rejects `warmed`. Record failed bucket IDs and continue. On cancellation finish claimed work and skip pruning unless it has already started.
- **warm-2** - Skip complete bundles in the current generation. Allow parallel bucket writes within a single warm-up.
- **warm-3** - Bound parallel builds by half the available CPUs, rounded down with a minimum of one. Apply `maxParallelBuilds` as a further cap on background builds per instance. Keep it out of cache identities.
- **get-bundle-1** - A planned ID is ready only with all current representations. Otherwise it is cold. An unplanned ID is ready if stored and unknown otherwise. Serve only the requested ID's bytes at its immutable URL.

## Cache ownership and retention

- **bundles-1** - Expose reads, the generation ID and a frozen encoding list. Missing bytes or metadata return `null`. Require an array of module names in each sidecar.
- **bundles-2** - Start asynchronous discovery at service creation. Read from memory after discovery. If a disk write fails, warn once per condition, keep the bundle in memory and try later writes. Bound delays during sustained failures and allow later short locks to clear again.
- **bundles-3** - Wait for discovery before writing. Publish each representation atomically through a unique temporary file in its destination directory. Publish the sidecar last. Only clean up recognized temporary files present before warm-up.
- **bundles-4** - Resolve the cache path at creation, before dispatch. Reserve only `<directory>/core-js-service/` for this application. Ignore siblings, reject path separators in IDs and keep each generation in its own directory.
- Give one instance exclusive use of its cache from creation until warm-up settles. After that, another instance can reuse the directory while the first keeps serving from memory.
- Discover previous generations once. Ignore directories without bundle metadata for retention. Keep the newest `retain` previous activations and the newest `retain` confirmed activations. Load the union in activation order, then unlisted generations in ID order when needed. The single-manifest container retains previous generations on disk only. Zero loads no previous bundles. `null` loads all and disables cleanup.
- Isolate read errors per generation. Retry failed reads once. A persistent failure on one file must not exhaust the retries for another. Defer deletion on an incomplete scan. With zero retention, an unreadable previous generation must not block cleanup of others after a clean root scan.
- If the current generation's directory listing fails after a retry, keep new bundles in memory and leave the disk cache untouched until restart.
- Atomically replace `order`. After history loss, keep unlisted generations outside positive limits until newer confirmations fill both groups. Preserve this protection across interrupted reactivations. Never overwrite an unreadable file.
- Record activation before `ready`, including on reuse. Preserve the previous confirmation until all planned files are present after successful warm-up. Check cancellation after verification, before writing the confirmation, and again before cleanup.
- Only a successful publication permits automatic cleanup. Keep the current generation and the selected previous generations. Move obsolete directories out of discovery before recursive removal and finish interrupted removals on the next cleanup.
- **bundles-5** - Compute SHA-256 for each built or loaded representation and reuse it for HTTP validation. Return independent copies of bytes to callers.
- Discover bundles by sidecar, including compressed-only forms. Require and verify the digest for each representation. Rebuild incomplete planned bundles. For unplanned IDs take the newest valid copy of each encoding across generations.
