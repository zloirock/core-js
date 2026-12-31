# From application scope to bundles

## Configuration

- **configure-1** - Warn once per unknown option name. Identify unused input properties and ignore them.
- **configure-2** - Resolve package versions and Browserslist targets in the caller's environment before dispatching work. Read the core-js version installed for the builder. Copy and freeze the scope and exclusions.
- **configure-3** - Require an array of non-empty strings for the scope. An empty array is valid. Keep compat filter semantics and identify the failing service option.

## Targets and buckets

- **target-1** - Use compat to canonicalize engines and aliases. A matchable target needs an engine and a version with a numeric prefix.
- **targets-1** - Index each declared browser floor and its higher compat thresholds. Warn about unknown engines in effective direct or nested browser maps, declared server engines and declarations with no browser entries. Skip warnings for server engines added implicitly by `esmodules`.
- **build-plan-1** - Finish planning before handling requests. Without explicit targets or a project config, cover the full range. An explicit declaration resolving to no browsers uses the full-range baseline with an empty index. Neither case may pick up a different config in a worker.
- Keep all declared browser floors in the baseline. Index only engines that [browser selection](browser-selection.md) can identify. Warm only reachable buckets, preserving all compilation targets in a shared bucket.
- **buckets-1** - Group by module set regardless of order. Keep each engine's lowest version and sum traffic shares. Obtain module lists through the injected compat adapter. For ambiguous Safari requests with zstd, add a distinct fallback only if the combined Safari and iOS requirements form a strict subset of the baseline. Preserve existing compilation targets and IDs.
- **buckets-2** - Derive the matcher index and warm-up queue from the same buckets. Reuse the baseline ID for its module set. Even an empty set has a valid bundle.
- **builder-1** - Pass each engine's floor in the bucket to the builder for both module selection and syntax transforms.
- **builder-2** - Verify that the complete output, including bundler wrappers and helpers, parses on every target in the bucket.

## Cache identity

- **buckets-3** - Include sorted modules, compilation targets, core-js, compat and builder versions and minification in the bundle ID. Exclude transitive versions, UA parsing and traffic shares.
- **buckets-4** - A generation identifies the scope, exclusions, resolved targets, the same package versions, minification, compression and bundle ID format. Include the compression options format for compressed output.
- Preserve the distinction between an unrestricted range and an explicit empty range across [cache generations](warm-up-and-storage.md), even when their baseline IDs coincide.
- Keep IDs stable across equivalent input orders and worker cloning. Preserve regular expression flags and the visible bytes of binary dictionaries. See the hash inputs in [buckets.js](../internals/domain/buckets.js).
