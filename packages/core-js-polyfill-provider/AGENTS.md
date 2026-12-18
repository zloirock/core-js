# @core-js/polyfill-provider

Shared detection, type resolution, injection decisions and ESTree rendering for `@core-js/babel-plugin` and `@core-js/unplugin`.

## Target environment

Build-time only, ESM. Node `^22.18.0 || >=24.11.0`.

## Core and bindings

The plugins are one transpiler with two hosts. Each question has one owner:

- **Detection:** source forms, claims, aliases, scope and type facts. Parser-dialect differences go through shared canon predicates.
- **Decisions:** inject, collapse, guard or bail; evaluation order and method biases. Decisions depend on source and targets, never on the host.
- **Render canon:** literal ESTree nodes from the closed builder vocabulary in `render.js`.
- **Bindings:** parsing, traversal, scope queries and insertion. Babel converts canonical nodes at insertion and handles scope registration, requeueing and later plugins; unplugin inserts ESTree directly and owns printing, sourcemaps, module filtering and SFC handling.

Dependencies follow that order, and only bindings know which host they serve. Separate parsers, traversals, scope trackers and printers are by design; a common pipeline and byte parity are non-goals. Duplicated decisions or render forms belong here: fix a shared rule once, collapse the existing paths, and justify any new path in writing.

- Ask a shared decision before any competing route rewrites the shape it reads. A speculative question must not mutate analysis state or prime a later decision; test that by calling it and ignoring the answer, since disabling the call mixes its effects with its verdict.
- A render skip-marks only the claims it serves: defaults, computed keys, call arguments and surviving subtrees with claims of their own stay visitable. Fix an overbroad skip instead of making the plan bail around it.
- Same input and options give the same semantic output. Formatting is defined by `tests/unplugin/structural.mjs`, accepted structural spellings by the unplugin `AGENTS.md`. Every divergence between the legs is classified and a sidecar justifies its actual divergence; runtime and stripped-realm oracles are required because both bindings can share a bug.
- Classify through scoped predicates and structure, never raw identifier names: shadowing, aliases and mutations invalidate name-only answers. Before adding a function or branch search the canon (`npm run canon -- find` with several descriptions, `show` the candidates) and extend, export or lift an existing helper, or name the rejected candidates and why. At handoff adjudicate every `canon -- delta` addition and `canon -- sets` hit (`scripts/canon/AGENTS.md`). Wrapper sets and peels belong to `helpers/ast-patterns.js`.

A mechanism's cases, examples and edge forms live in the contract above its definition and in regression fixtures, and so does what one spelling is accepted to do. This file holds ownership, the rules and accepted boundaries that span many mechanisms, and validation.

## Input model

What the analyses serve, and so where a finding is a bug. Precision past it costs transform time on every real file and maintenance.

- Source is non-adversarial JS, TS or Flow written by people or emitted by mainstream tools in documented host phases and plugin order. Code crafted against the analysis - hand-written imitations of generated names or output, or indirection whose only purpose is to hide a binding or value - is outside this model.
- Preserve each binding's guarantees for later transforms. Hosts and sibling plugins keep their documented contracts: recovering from a sibling that removes, retypes or invalidates an emitted runtime binding applies only when a real plugin does so in a documented configuration on realistic source, not when a hypothetical one could.
- Re-transformation preserves runtime behavior on our own unmodified output (`detect-usage/own-output.js`), under documented guarantees and accepted exceptions. User identifiers may collide with generated names; resemblance alone does not establish provenance, and output edited between passes is ordinary source.
- Across all static analyses, cover realistic uses in order and fall back conservatively when evidence runs out (statics and globals: below). Handle a rarer route only where existing canon gives it almost free, never by logic of its own or at a transform-time cost; existing handling that costs anything is removed. A new walk, state layer or hot-path cost needs a supported use and a cost estimate.
- A probe outside this model has found no bug, even when output throws or does not parse: name the shape, estimate transform-time cost and complexity, and bring both to a maintainer first. The model narrows inputs, not guarantees: on source inside it, a crash, invalid output, or a lost or wrong polyfill stays a bug.

## Injection methods

- `entry-global` replaces side-effect core-js entry loads (require, dynamic import, sequence-joined loads, subpaths) with target-specific `core-js/modules/*` imports. Loads with bindings stay, even unused, `import x = require()` included.
- `usage-global` injects side-effect imports wherever a polyfill might be needed.
- `usage-pure` rewrites proven receivers to `@core-js/pure` imports; an uncertain type takes the generic fallback or bails, and a bail must not strand a polyfillable global (`globalThis`, `Symbol`) on a target lacking it.

Pure keeps the `URL` callee in `new URL(<string or template>, import.meta.url)`: bundlers consume that source form to emit assets and workers. This exclusion belongs to shared resolution, including Babel's late sweep. Ordinary URL construction and usage-global injection remain eligible.

## Statics and globals: realistic spellings only

- Inferring instance receivers through data flow is part of the product. For statics, globals and global proxies, cover direct reads and writes first, then aliases and destructuring, then one proxy level and conditions selecting or testing the value.
- Apply the input model to rarer routes such as written containers, factories, deeper proxy chains and indirect patches. Detection, the census and both transforms share this boundary.
- Pure chooses one constructor import per name per file. A served read must work on every target. Honor supported user writes without mistaking a broken builtin for a write. Keep the claim and mutation analyses consistent about which reads are served.

## Read on demand

Before changing, reviewing or assessing a finding, read the guides for all affected subjects.

- `agents/statics-and-selections.md` - constructor entries, escapes, inherited statics, global or static reads and writes, fallback patches and selections, including dead arms and defaults
- `agents/walks-and-caches.md` - the cost of an analysis: its walk, a cache of its answers, a question asked at every node or at every read of a binding
- `agents/global-proxies.md` - `globalThis` / `self` / `window` navigation: how it is detected, collapsed and guarded
- `agents/destructuring-and-callers.md` - how a destructuring pattern or a destructured parameter is rewritten; what a call returns and who owns a local method or a class's own static; what the caller and mutation censuses answer, and where a proof may read a value

## Accepted semantic boundaries

Keep these limits distinct from the proofs required above. See the subject guides for narrower boundaries.

- No output typechecking guarantee: typecheck the source. A wrapper around a replaced value stays; one around a removed read may leave with it.
- `with` and direct `eval` are outside the binding and value model. The unwritten-local check declines to fold a read when either can change its binding or value.
- Generated calls through `call`, `apply` and `bind` assume their standard behavior; custom overrides are outside that guarantee.
- Usage-pure may use `value == null` in generated guards and treat `document.all` as nullish.
- An unbound receiver name can be reread unless the file shows a write or accessor that can change the value. This also covers erased TypeScript declarations.
- `Symbol.iterator in x` is an is-iterable test (`helpers/in-expression.js`).
- Library callbacks and the composite-depth budget can hide writes from pure substitution or field inference. Both censuses see only the parameter's own default.
- When a builtin static is absent, a borrowed read through a function receiver may use its ponyfill even if the receiver class explicitly supplies `undefined`.
- An unnamed receiver (a catch parameter, an opaque host) cannot prove a static.
- A read deferred into a function body or default is taken as initialized (`initializerMayRunBeforeUsage`). A source string key removed from a pattern or member read additionally proves that its initializer precedes the invocation (`resolveStringKey`, `initializerReachesRead` with `requireInitialized`), so an early key read still throws or sees hoisted `undefined`.
- Partial assignment state after a throw can differ from native.
- Top-level `this` is the realm (`isTopLevelThisContext`).
- A prototype patch under an unreadable key keeps its constructor pure, so the patch lands on the prototype pure's instances carry.
- A prototype install is read where its setter is spelled, by a read it may run before (`noReassignmentReachesUsage`, `spellsMemberKey`).
- Write order is read where it is plain (`writeOutrunsUse`).
- Parameter type annotations follow TypeScript 7.1 outer-scope visibility: declarations inside the function body, including function declarations, are hidden (`signatureTypeScope`).

## Canon owners and dialect rules

- `index.js`, `resolver.js`, `injector-base.js`: resolution context, injection state, final-tree import liveness and slot numbering. The injector allocates plugin-owned names through `findUniqueName`. Feature data comes from `@core-js/compat`.
- `detect-usage/resolve.js`: value identity, aliases, calls and proxy navigation; type resolution uses the same answer. `detect-usage/own-output.js` recognizes prior output, so a re-transformation respects deliberately retained reads.
- `detect-usage/proxy-navigation.js` owns navigation claim routes. `guard-preparation.js` owns probe composition and memo provenance. Both bindings use the surface proof in `optional-split.js`. The unplugin rebuilds the split chain from its member and continuation plans. Babel applies the guard to a live path and revisits nested claims. For a declined receiver, `members.js` selects the span to replace and its ordered effects for both bindings.
- `detect-usage/destructure.js`, `detect-usage/destructure-plan.js`, `destructure-host-shape.js`: destructure decisions and host classification. Bindings only apply `planMinifierSequenceSplit`.
- `detect-usage/mutations.js`: the census of writes and escapes.
- `render.js`: canonical builders, imports, guards, memos and mirrors. Host-owned subtrees pass through `hostSlot`; the Babel converter is total over the builder vocabulary, not over arbitrary source.
- `helpers/ast-patterns.js` owns wrapper peels, hop context, invocation pairing, evaluation order, module format, require sources (`requireCallSource`) and imported binding names (`importBindingView`). Reuse its hop descriptor. Other `helpers/` modules own class walking, skip subsumption, binding indexing and path normalization.
- `resolve-node-type/` owns receiver types for both usage methods. Share union folding (`foldUnionTypes`). Resolve guards in the test scope and narrow only in proven branches (`guardProves` in `guard-shapes.js`). Read types from declarations and assertions along the path (`typeofSource`, `findNameAnnotation`). Use the decision adapter for build decisions. In `structural-key.js` equality proves identity, inequality proves nothing.
- `plugin-options/`: trusted configuration, usage-global dispatch and module injection.

The nearest var-scope owner of a path is kept for a whole walk (`withVarScopeOwners`), so a render must not swap a function or a class in under a path that exists; a subtree it moves into a new activation goes into a call.

- Peel before node tests, parent climbs and identity comparisons (`unwrapRuntimeExpr`, `peelTransparentExprAncestorPath`, `stepOverChainWrappers`). Never discard sequence effects with `unwrapExpressionChain`. Treat Babel's `extra.parenthesized` and explicit parens alike.
- Use `useRegionFrames` for climbs across keys, decorators, fields, parameters, catch parameters and bodies. Preserve source offsets in Babel clones and frame stamps in ESTree clones.
- Ask for bindings in the requested scope starting at the read (`lookupReadPath`). Pass `read` through every adapter. Use `hoistedDeclarationInScope` or `hoistedBindingVisibleInScope` for var-hoist fallback.
- Share the Program verdict of `resolveModuleFormat` across strictness, Annex B, caller boundaries, imports and escapes. Use `programTopLevelIsRealm` for script handouts.
- Disable directives suppress injection but keep mutation observation. A member write under opt-out retains the native constructor throughout the file for both reads and captures. Preserve directive coverage when printing (`helpers/source-scan.js`).

## Validation

For focused suite runs see [provider tests](../../tests/polyfill-provider/AGENTS.md). For behavior changes run `npm run test-polyfill-provider`, bare `npm run test-transpiler-differential` and `npm run test-e2e-usage-pure`. The provider feeds both emitters and both usage methods, so `pure` or single-emitter filters omit oracles, and matching fixtures or import sets alone cannot validate a shared decision. An intentional divergence from native belongs in explicit e2e assertions and fixtures, not in native-equality differential rows.

- Flow arms need fixtures in both usage methods; only Babel parses Flow.
- Syntax entry sets in `detect-syntax.js` are measured from downstream lowering with `@babel/plugin-transform-runtime`, or its helper source; inlined helpers can hide a missing injection.
- New residual shapes must survive downstream lowering: an empty trailing destructure husk can lose bindings or throws there (`arrayWrapperResidualTrailingShed`). Inspect the lowered output; our own parity does not cover it.

At final handoff of transpiler code changes follow `tests/agents/transpiler-gates.md`: a change to this package feeds both emitters, so it takes the whole composite. Suite and fixture rules are in `tests/AGENTS.md` and `tests/transpiler-fixtures/AGENTS.md`.
