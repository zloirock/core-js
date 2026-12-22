# Warm-up and storage

## Preparation

- **configure-4** - Compression options replace the entire set of encodings. Default to identity and gzip. Capture codec options and dictionary bytes at service creation so planning and compression use the same inputs. Reject configurations that cannot deliver a complete, independently decodable response. See [compression validation](../internals/application/resolve-compression.js).
- **warm-1** - Start once and reuse both promises. Baseline failure rejects both. After `ready`, await the optional `beforeBuckets` hook, then build in descending traffic share. Hook failure rejects `warmed`. Record failed bucket IDs and continue. On cancellation finish claimed work and skip pruning unless it has already started.
- **warm-2** - Skip complete bundles in the current generation. Allow concurrent builders with identical inputs to publish the same ID without a build lock.
- **warm-3** - Bound parallel builds by half the available CPUs, rounded down with a minimum of one. Leave room for parallel work inside the builder.
- **get-bundle-1** - A planned ID is ready only with all current representations. Otherwise it is cold. An unplanned ID is ready if stored and unknown otherwise. Serve only the requested ID's bytes at its immutable URL.

## Cache ownership and retention

- **bundles-1** - Expose reads, the generation ID and a frozen encoding list. Missing bytes or metadata return `null`. Require an array of module names in each sidecar.
- **bundles-2** - Start asynchronous discovery at service creation. Read from memory after discovery. If a disk write fails, warn once per condition, keep the bundle in memory and try later writes.
- **bundles-3** - Wait for discovery before writing. Publish each representation atomically through a unique temporary file in its destination directory. Publish the sidecar last.
- **bundles-4** - Resolve the cache path at creation, before dispatch. Reserve only `<directory>/core-js-service/` for this application. Ignore siblings, reject path separators in IDs and keep each generation in its own directory.
- Record activation before resolving `ready`, including on reuse. Warn on write failure. On recovery restore the original activation time only if the marker is still missing. Never recreate a generation after pruning.
- Use directory mtime for missing markers. Load generations of unknown age last and skip pruning with positive retention if the order is uncertain.
- After successful warm-up use a single directory listing. Keep the newest `retain + 1` generations by activation time and skip the pruning instance's own generation. The default keeps one previous generation, zero keeps none and `null` keeps all.
- Move obsolete directories outside the generation naming scheme before removing them recursively even with unknown or incomplete files. Tolerate concurrent removal.
- **bundles-5** - Compute SHA-256 for each built or loaded representation and reuse it for HTTP validation. Return independent copies of bytes to callers.
- Discover bundles by sidecar, including compressed-only forms. Accept older sidecars without digests and verify recorded digests when present. Rebuild incomplete planned bundles. For unplanned IDs take the newest valid copy of each encoding across generations.
