// orchestrator for babel-plugin unit-test suites (parallel to tests/unplugin/unit.mjs).
// each suite file is a self-running module: imports its dependencies, drives the tests
// on import, calls `finish()` to print the per-suite summary and throws on failure.
// failures surface as load-time errors here, then `test-babel-plugin-unit` exits non-zero
import { realmMemo } from './realm-memo-session.mjs';
import './babel-compat.mjs';
import './type-declaration-imports.mjs';
import './destructure-groups.mjs';
import './destructure-plan-runtime.mjs';
import './object-destructuring-order.mjs';
import './computed-pattern-keys-runtime.mjs';
import './parameter-boundaries-runtime.mjs';
import './destructure-capture-ownership-runtime.mjs';
import './nullable-capture-sources-runtime.mjs';
import './realm-guard-sources-runtime.mjs';
import './realm-probe-effects-runtime.mjs';
import './realm-collapse-delete-runtime.mjs';
import './guarded-keys-runtime.mjs';
import './iterator-receivers-runtime.mjs';
import './selected-static-guards-runtime.mjs';
import './optional-wrapper-runtime.mjs';
import './initializer-effects-runtime.mjs';
import './residual-extraction-order-runtime.mjs';
import './nested-mirror-runtime.mjs';
import './private-destructure-bindings.mjs';
import './kept-store-seals.mjs';
import './iife-synth-receivers.mjs';
import './binding-read-runtime.mjs';
import './class-static-runtime.mjs';
import './unit-os.mjs';
import './fixture-output-normalization.mjs';
import './estree-to-babel.mjs';
import './spanless-co-transform.mjs';
import './removed-write-co-transform.mjs';
import './scope-lifecycle.mjs';
import './import-injector.mjs';
import './catch-extractor-mode.mjs';
import './fresh-path-memo.mjs';
import './discarded-call-types.mjs';
import './deferred-probe-sources.mjs';
import './guarded-values.mjs';
import './optional-continuation-runtime.mjs';
import './realm-claim-runtime.mjs';
import './pure-import-runtime.mjs';
import './excluded-residual-runtime.mjs';
import './excluded-kept-store-runtime.mjs';
import './realm-selection-directives.mjs';
import './opt-out-receivers-runtime.mjs';
import './residual-source-order-runtime.mjs';
import './loop-receiver-runtime.mjs';
import './module-goals-runtime.mjs';
import './anchor-activation-runtime.mjs';
import './mutation-gate-superset.mjs';
import './transform-idempotence.mjs';
import './transform-idempotence-pure.mjs';
import './own-output-runtime.mjs';
import './own-output-guards-runtime.mjs';
import './phase-rewrite-runtime.mjs';
import './census-static-runtime.mjs';
import './callee-source-facts-runtime.mjs';
import './selection-dag-runtime.mjs';
import './mutated-receiver-reads-runtime.mjs';
import './primitive-lookup-helpers.mjs';
import './read-write-order-runtime.mjs';
import './realm-constructor-runtime.mjs';
import './scoped-hosts-runtime.mjs';
import './consumed-member-comments.mjs';
import './owned-comment-complexity.mjs';
import './post-sweep-introduced-global.mjs';
import './late-paren-compensation-gate.mjs';
import './optional-new-lowering.mjs';
import './parser-dialect-equivalence.mjs';
import './bodyless-array-capture.mjs';
import './native-wrapper-preparation.mjs';
import './flow-class-members.mjs';
import './ambient-binding-runtime.mjs';
import './statement-order-independence.mjs';
import './prepass-collection.mjs';
import './per-file-teardown.mjs';
import './overlapping-files.mjs';
// synchronous, and ahead of the suite below on purpose: both capture the debug report off
// `console.log`, and that one awaits inside its capture - a sibling evaluating during that await
// would print into its capture and lose every line, so this one finishes first
import './diagnostics.mjs';
import './late-cjs-diagnostic.mjs';
import './entry-directive-promotion.mjs';
import './entry-getter-prefix.mjs';
import './injection-spelling-domain.mjs';
import './static-flow-runtime.mjs';
import './deferred-receiver-runtime.mjs';
import './prior-output-ownership-runtime.mjs';
import './sibling-claims.mjs';
import './realm-probe-runtime.mjs';
import './destructure-default-claims-runtime.mjs';
import './standalone-imports.mjs';

// suites independent of BABEL_REQUIRE_FROM; the default pass already covers them
if (!process.env.BABEL_REQUIRE_FROM) {
  await import('./realm-memo-test.mjs');
  await import('./fixture-options-test.mjs');
  await import('./proxy-global-invariant.mjs');
}

if (realmMemo) echo(`realm memo: ${ realmMemo.reused } reused, ${ realmMemo.evaluated } evaluated, ${ realmMemo.live } always live`);
