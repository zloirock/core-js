# @core-js/polyfill-provider

Build-time ESM for Node `^22.18.0 || >=24.11.0`.

## Core and bindings

Babel and unplugin share one transpiler. Paths in subject guides start at the provider root unless qualified. Follow this dependency order.

1. Detection resolves scope, uses, aliases and types through shared predicates for both AST dialects.
2. The provider decides what to inject, replace, guard or leave alone, including evaluation order. Compare Babel and unplugin on the same input with equivalent options, targets, phases and pass counts.
3. `render.js` builds canonical ESTree nodes from a closed vocabulary.
4. Only the bindings know the host. Each parses, traverses, tracks scope and inserts nodes. Babel converts nodes on insertion and handles requeueing and siblings. Unplugin owns filtering, components, printing and source maps.

- Fix a shared decision or render form once. Merge duplicate paths and justify new ones in writing. Keep separate host pipelines.
- Resolve competing uses before rewriting their input. A speculative query must change neither state nor later answers. Test it by ignoring the result.
- Classify each difference between emitters and justify it in its sidecar under the [unplugin rules](../core-js-unplugin/AGENTS.md#validation-and-sidecars). `tests/unplugin/structural.mjs` normalizes formatting. Matching output can hide a shared bug.

## Input model

- Cover ordinary JS, TS and supported Flow, including mainstream tool output in documented phases and plugin order.
- Check downstream failures with core-js disabled. Compensate for a sibling breaking a runtime binding only on realistic input in a documented configuration.
- Exclude deliberate imitations of generated output and tricks meant to hide a value or binding. Outside the model restore regressions on the same input. A crash or invalid output there alone does not establish a defect.
- Preserve behavior on another pass over unchanged output (`detect-usage/own-output.js`). Treat edited output as source. Generated-looking names alone prove nothing.

## Support contract

For all inputs in the model, finish within resource limits and emit valid code through later transforms. Even where no polyfill is promised, preserve the chosen function, receiver, result, exceptions, writes, evaluation order, counts and short circuits. Account for polyfills, directives and documented exceptions.

- **Required.** Cover every reachable alternative specified by the [subject and host guides](#read-on-demand) for this method, phase, data and configuration. A pre-existing failure is still a defect. A guarantee holds even without a fixture or corpus example. An unexplained snapshot cannot override it.
- **Already working.** Protect other inputs shown to work on the baseline, even without fixtures. Remove special handling when shared logic preserves the behavior. For a clearly unrealistic combination, propose dropping coverage if either runtime cost or implementation size is excessive. Show the savings, exact losses and unaffected ordinary uses.
- **Exceptions.** Apply limits only to the named operation, method and host. Keep independent child uses eligible. Document single spellings at the deciding code and in fixtures. Only the maintainer can approve specific losses. An existing deviation from source behavior on a clearly unrealistic combination can stand if fixing it would be disproportionately complex. This never excuses a regression or a failure on ordinary uses of the same mechanism.
- **Host parity.** Fix differences in behavior or polyfill selection between hosts, even on artificial inputs or when only imports differ. Reopen previously dismissed cases when confirmed. Neither a source behavior exception nor a passing ordinary variant excuses a host mismatch. See [structural differences](../core-js-unplugin/AGENTS.md#differences-from-babel).
- **Deferred.** Keep coverage unchanged pending a decision.

For a new combination, check the values reaching the use after shadowing and writes, the operation and its guarantee in this method. Within analysis limits, parentheses, transparent casts, extra aliases and nesting alone do not change coverage. Preserve timing and identity.

- Judge the whole combination, including output from supported tools. A working input does not guarantee its neighbors. Cover doubtful extensions only through existing logic at negligible cost.
- For doubtful cases, show a real use, documented producer or matching failure on supported input. Consult the maintainer on alternatives and cost before extending support.

## Changing the transpiler

- Reuse existing walks. Add a walk over the AST or collected data only as a last resort and only with the maintainer's explicit prior approval. Show where reuse fails on supported input and estimate the cost. Reviewer agreement cannot replace that approval.
- Fix build failures, regressions, changed behavior and lost polyfills before optimizing imports, regardless of severity.
- Substantially reduce the implementation across the three packages and have the maintainer assess the reduction. To confirm stability, require passing checks and a completed broad review on the same revision. Investigate every potential blocker in builds, resources, behavior and coverage.
- Fix blockers first. Stabilization is complete only when every confirmed finding in the current transpiler queue has been fixed and verified, regardless of severity. Check each observation separately, including unnumbered entries and findings added during stabilization.
- Fix one wrong decision across all consumers. First name the assumption to drop and the expected result per method for the failure and a working neighbor. Separate unrelated failures.

### Growth during stabilization

- Until the revision is stable, allow zero net new implementation lines by default. Count each decision with its consumers across all three packages from the start of stabilization. Unrelated deletions earn no credit. Preserve readability and coverage.
- Stop before exceeding the limit. Compare accepted work with and without the last addition on the same inputs. A full rollback cannot justify it. Only the maintainer can raise the limit or reset the start.
- Before adding a state layer, render form or hot-path cost, show where the simpler solution fails on supported input and estimate the cost.
- If a fix needs another such addition to handle its own consequences, stop. Compare removal and narrowing before trying a different approach. If a different approach also fails, take the requirement back to the maintainer.

### Incomplete evidence

- Bound work and generated facts. Test the limit and fallback. Never hide internal errors or stack overflow behind a blanket catch.
- Fall back conservatively within documented limits. A lost path or exhausted budget cannot exclude writes or receiver families or justify unconditional substitution in pure.
- Before reducing precision, verify behavior and required polyfills in each consumer. Trade complex analysis for a broader import or runtime check only in exceptional cases after measuring both alternatives. Obtain maintainer approval for any degradation on working inputs.

## Injection methods

- `entry-global` expands side-effect entries for the targets. Keep static entries in source order among user imports and core-js modules in dependency order.
- `usage-global` installs all applicable families and syntax dependencies. Narrow only on evidence.
- `usage-pure` supplies `@core-js/pure` values without patching globals. Use a proven replacement, a suitable helper or an identity check. Keep required globals like `Symbol` available even when declining a rewrite.

## Statics and globals: realistic spellings only

Follow instance data flow and supported static and realm aliases without an arbitrary one-hop cutoff. In pure choose one constructor import per name per file. Detection and write tracking must agree on which reads the build covers on every target.

## Accepted semantic boundaries

- Typecheck the source. Output need not typecheck. Keep wrappers on replaced values. A removed read can take its wrapper with it.
- Exclude `with` and direct `eval` from binding and value analysis. Keep reads they could change.
- Library callbacks and the composite-depth limit can hide writes from pure substitution or field inference. Both analyses see only the parameter's own default.

## Canon owners and dialect rules

- Resolve names by scope and structure. Use `helpers/ast-patterns.js` for wrappers.
- Before adding a function or branch, run `npm run canon -- find` with several descriptions and `show` the candidates. Reuse or extend them, or record why each fails. At handoff justify every `canon -- delta` addition and `canon -- sets` hit (`scripts/canon/AGENTS.md`).
- Disable directives suppress injection but keep mutation observation. A disabled member write keeps the native constructor for all reads and captures in the file. Preserve directive scope through printing (`helpers/source-scan.js`).

## Read on demand

For planning, fixes, tests and review, read only the guides for the affected decisions and consumers.

- [Injection](agents/injection-and-rendering.md) - API data, options, entry loads, imports, syntax dependencies
- [Rendering](agents/injection-and-rendering.md#rewriting-claims) and [instance calls](agents/injection-and-rendering.md#instance-calls-guards-and-asset-urls) - optional chains, iterators, asset URLs
- [Statics](agents/statics-and-selections.md) - constructors, inheritance, selections, patches, escapes
- [Realm access](agents/global-proxies.md) - `globalThis`, `self`, `window`
- [Value flow](agents/scope-and-values.md) - scopes, wrappers, aliases, fields, initialization, module format
- [Patterns and calls](agents/destructuring-and-callers.md) - defaults, rest, residuals, parameters, caller and write analysis
- [Receiver types](agents/receiver-types.md) - instance families, narrowing, TS, Flow
- [Cost](agents/walks-and-caches.md) - traversal limits and caches
- [Babel](../core-js-babel-plugin/AGENTS.md#host-contracts) - dialects, helpers, plugin order
- [Bundlers](../core-js-unplugin/AGENTS.md#host-contracts) - loaders, phases, components, module graphs, rebuilds

## Validation

- Replay failures and working neighbors on baseline and candidate under identical conditions. Compare equivalent spellings and actual lowered code, accounting for bindings, timing, effects and type erasure. Record the last working revision for late regressions.
- With working natives compare execution against source. Remove the target feature and check coverage per method. Put intentional differences in fixtures and e2e assertions. Exclude them from native-equality checks.
- Measure imports, output size, time and memory separately. Keep justified precision. Unnecessary imports, guards, temporaries and wrappers are regressions. Identify and measure unavoidable costs per affected input.
- Reject new failures, regressions and weakened checks even if other inputs improve.
- For provider behavior changes run `npm run test-polyfill-provider`, bare `npm run test-transpiler-differential` and `npm run test-e2e-usage-pure`. Filters omit checks. See [provider tests](../../tests/polyfill-provider/AGENTS.md).
- Provider code changes require the full `npm run test-transpiling` at handoff. Follow the [final gates](../../tests/agents/transpiler-gates.md) and [fixture rules](../../tests/transpiler-fixtures/AGENTS.md).
