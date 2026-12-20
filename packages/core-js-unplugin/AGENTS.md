# @core-js/unplugin

Bundler binding. Read the [provider contract](../core-js-polyfill-provider/AGENTS.md) for shared decisions, rendering and checks.

## Target environment

Build-time ESM for Node `^22.18.0 || >=24.11.0`, plus Bun for its entry. Keep `@core-js/compat` for the types imported by `index.d.ts`.

## Entry points and layout

- Each [supported bundler](README.md#usage) has a `<bundler>.js` / `<bundler>.d.ts` pair re-exporting `index.js`. Keep `KNOWN_BUNDLERS` equal to the public entries. For new entries check `CHUNK_LOADER_BUNDLERS`, Rollup/Rolldown hooks and `PRE_POST_UNSAFE_BUNDLERS`.
- `index.js` builds adapters and filters module IDs. SFC filtering uses `enforce` to distinguish markup at pre from JS at post. Translate the provider's `moduleIdLanguage` through `sourceDialectOf`. Parse and print the same dialect.

Files below are in `internals/`.

- `plugin.js` parses with oxc, traverses with estree-toolkit, applies the provider's minifier sequence split before detection, edits the body and prints with esrap.
- `detect-entry.js`, `detect-usage.js` and `entry.js` adapt detection and entry insertion. See `import-injector.js` for imports and generated references.
- `host-loading.js` and `external-requires.js` handle loaders. `snapshot-cache.js` transfers state. `source-maps.js` composes maps.
- Use `print.js`, `estree-compat.js`, `sfc-shapes.js` and `plugin-helpers.js` for printing, dialects, component IDs and host helpers respectively.
- `usage-pure.js` dispatches through `proxy-spine.js`, `optional-dispatch.js`, `se-dispatch.js`, `claim-guards.js` and `nav-spine.js`.
- `destructure.js` and `destructure-drain.js` visit patterns and defer insertion with `destructure-helpers.js` and `destructure-emit-utils.js`.
- Share ESTree replacement, spans and effect handling through `emit-shared.js`. Keep dependencies acyclic. Create `proxy-spine`, `optional-dispatch` and `destructure-drain` per transform.

## Host contracts

### Module coverage

- Cover JS, JSX, TS and TSX including virtual code modules. Flow is Babel-only.
- Follow the [phase contract](README.md#options). Use original syntax and types at pre and visible sibling output at post. Type erasure can widen imports.
- On ordered hosts `pre+post` runs both passes. Default `pre` adds a post pass only for compiled components. `entry-global` fixes that schedule. On esbuild and Bun `pre+post` warns and runs only post.
- Cover compiled scripts and templates, including Vue loader templates without a language tag. Preserve the component IDs supported by the [phase contract](README.md#options). Never parse markup as JS.
- Judge code versus data by host, phase, ID and actual loader or module type. Vite suffixes alone cannot exclude another host's JS. Keep shared import-specifier checks independent.
- Skip text, bytes, webpack/rspack assets and `noParse` bodies, core-js and Vite's optimized cache. Respect [loader limits](README.md#differences-from-core-jsbabel-plugin) on foreign esbuild namespaces and bodies already returned by another loader.
- Preserve ESM, CommonJS, supported mixed graphs, synchronous requires, split chunks and [asset and worker URLs](../core-js-polyfill-provider/agents/injection-and-rendering.md#instance-calls-guards-and-asset-urls).
- Preserve paths, source maps, comments and directive associations across passes and rebuilds. Check the [integration matrix](../../tests/transpiler-integration/AGENTS.md) for affected hosts.

### Passes and rebuilds

- Read the host options `phase` and `bundler` once each when separating them from the remaining options. Check getter counts on Node 22.
- Parse each phase separately. Transfer only injector state between passes. Rescan sibling imports at post.
- In Vite dev pair phases by transform request. Invalidated requests can finish but only the current request publishes require metadata.
- Elsewhere pair by environment, path, query and fragment. Ignore only numeric HMR timestamps. Keep pending state until post, watch invalidation or build end. Follow `snapshot-cache.js` for paths.
- Report finalized CJS dependencies and preserve module-cache metadata across phases. Diagnose incompatible external loading from the resolved dependency and output format. Never change external settings or omit a needed polyfill.

### Binding invariants

- During scoped traversal edit attached lists through NodePath APIs to keep sibling indices current. Build new lists before attaching. Locate targets after traversal by node identity.
- Inserting an array hole requires shifting cached indices. Substituting `void 0` would erase inherited reads.
- Before printing undo detection-only edits such as `neutralizeUnwalkedParamPatterns`, including on clones retaining source positions. Restore parameter-property wrappers around live defaults and decorators.
- Normalize instantiated callees before optional calls in every method (`optionalCallInstantiationCallee`).
- Stamp nodes from other evaluation frames with `stampNodeSite`. Use `nodeSite` for scope queries and `cloneStamped` for copies. Never borrow an unrelated `metaPath`.
- Stop realm collapse below write targets, including assignments, deletions, patterns and loop heads (`isMemberWriteHost`). Preserve the target receiver even if the write never runs.
- Clone embedded source nodes, including `fromSource` keys from `synthEntryKey`. Shared nodes leak mutations.

## Validation and sidecars

- Run `npm run test-unplugin-unit` for internals and `npm run test-unplugin-fixtures` for structural comparison with Babel (`tests/unplugin/structural.mjs`).
- `npm run test-unplugin-roundtrip` requires stable structure, comment neighbors, directive associations and a print fixed point.

### Differences from Babel

An `output-unplugin.mjs` sidecar records a reviewed difference byte for byte. Explain the exact difference after formatting normalization. Runtime equivalence alone is insufficient. Both outputs must parse even during regeneration. Use the [fixture runner](../../tests/transpiler-fixtures/AGENTS.md) to regenerate and remove obsolete sidecars.

Accepted structural differences include only documented cases:

- Environment (targets and require dialect), parser acceptance, retained aliases, reference hoists and TS type printing
- Comment placement after splitting an anchored hop, guard placement over a window alias and retention of `self.window`
- Dead code folded by one binding and differences in splitting, memoizing, ordering and emitting residual patterns and captures

These recorded runtime differences require fixes under the [host parity rule](../core-js-polyfill-provider/AGENTS.md#support-contract). A sidecar documents the current output without granting an exception.

- For unusual patterns writing to their source literal, `destructure-drain.js` can change the order or count of getters, key effects and calls. A nested use beside an outer one can stay native where Babel supplies it.
- Babel sometimes leaves reads native where unplugin supplies them, including keys on a probed `window`, dead navigation defaults and key effects batched before bindings. Record unplugin's actual output.

### Behavior changes

Run bare `npm run test-transpiler-differential` and `npm run test-e2e-usage-pure`. The `unplugin` filter omits import parity. Runtime tests cover all phases and stripped realms on `pre+post`. Add `npm run test-transpiler-integration` for hooks, module IDs and bundler behavior.

Follow the [final gates](../../tests/agents/transpiler-gates.md) for code changes. A change confined to one host branch of `index.js` or `internals/host-loading.js` needs only the unit and integration commands above.
