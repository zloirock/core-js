// orchestrator for babel-plugin unit-test suites (parallel to tests/unplugin/unit.mjs).
// each suite file is a self-running module: imports its dependencies, drives the tests
// on import, calls `finish()` to print the per-suite summary and throws on failure.
// failures surface as load-time errors here, then `test-babel-plugin-unit` exits non-zero
import { fileURLToPath } from 'node:url';
import {
  FIXTURE_SHARD,
  defaultShardCount,
  emitShardSummary,
  runShards,
  shardSlice,
} from './fixture-shards.mjs';
import { mergeScenarioSources, scenarioOrigin, scenarioSources, suiteTscIntents } from '../polyfill-provider/harness.mjs';

const SUITES = [
  './babel-compat.mjs',
  './type-declaration-imports.mjs',
  './destructure-groups.mjs',
  './destructure-plan-runtime.mjs',
  './object-destructuring-order.mjs',
  './computed-pattern-keys-runtime.mjs',
  './parameter-boundaries-runtime.mjs',
  './destructure-capture-ownership-runtime.mjs',
  './nullable-capture-sources-runtime.mjs',
  './realm-guard-sources-runtime.mjs',
  './realm-probe-effects-runtime.mjs',
  './realm-collapse-delete-runtime.mjs',
  './guarded-keys-runtime.mjs',
  './iterator-receivers-runtime.mjs',
  './selected-static-guards-runtime.mjs',
  './optional-wrapper-runtime.mjs',
  './initializer-effects-runtime.mjs',
  './residual-extraction-order-runtime.mjs',
  './nested-mirror-runtime.mjs',
  './private-destructure-bindings.mjs',
  './kept-store-seals.mjs',
  './iife-synth-receivers.mjs',
  './binding-read-runtime.mjs',
  './class-static-runtime.mjs',
  './unit-os.mjs',
  './fixture-output-normalization.mjs',
  './estree-to-babel.mjs',
  './spanless-co-transform.mjs',
  './removed-write-co-transform.mjs',
  './scope-lifecycle.mjs',
  './import-injector.mjs',
  './catch-extractor-mode.mjs',
  './fresh-path-memo.mjs',
  './discarded-call-types.mjs',
  './deferred-probe-sources.mjs',
  './guarded-values.mjs',
  './optional-continuation-runtime.mjs',
  './realm-claim-runtime.mjs',
  './pure-import-runtime.mjs',
  './excluded-residual-runtime.mjs',
  './excluded-kept-store-runtime.mjs',
  './realm-selection-directives.mjs',
  './opt-out-receivers-runtime.mjs',
  './residual-source-order-runtime.mjs',
  './loop-receiver-runtime.mjs',
  './module-goals-runtime.mjs',
  './anchor-activation-runtime.mjs',
  './mutation-gate-superset.mjs',
  './transform-idempotence.mjs',
  './transform-idempotence-pure.mjs',
  './own-output-runtime.mjs',
  './own-output-guards-runtime.mjs',
  './phase-rewrite-runtime.mjs',
  './census-static-runtime.mjs',
  './callee-source-facts-runtime.mjs',
  './selection-dag-runtime.mjs',
  './mutated-receiver-reads-runtime.mjs',
  './primitive-lookup-helpers.mjs',
  './read-write-order-runtime.mjs',
  './realm-constructor-runtime.mjs',
  './scoped-hosts-runtime.mjs',
  './consumed-member-comments.mjs',
  './owned-comment-complexity.mjs',
  './post-sweep-introduced-global.mjs',
  './late-paren-compensation-gate.mjs',
  './optional-new-lowering.mjs',
  './parser-dialect-equivalence.mjs',
  './bodyless-array-capture.mjs',
  './native-wrapper-preparation.mjs',
  './flow-class-members.mjs',
  './ambient-binding-runtime.mjs',
  './statement-order-independence.mjs',
  './prepass-collection.mjs',
  './per-file-teardown.mjs',
  './overlapping-files.mjs',
  './diagnostics.mjs',
  './late-cjs-diagnostic.mjs',
  './entry-directive-promotion.mjs',
  './entry-getter-prefix.mjs',
  './injection-spelling-domain.mjs',
  './static-flow-runtime.mjs',
  './deferred-receiver-runtime.mjs',
  './prior-output-ownership-runtime.mjs',
  './sibling-claims.mjs',
  './realm-probe-runtime.mjs',
  './destructure-default-claims-runtime.mjs',
  './standalone-imports.mjs',
];

// suites independent of BABEL_REQUIRE_FROM; the default pass already covers them
const DEFAULT_ONLY_SUITES = [
  './realm-memo-test.mjs',
  './fixture-options-test.mjs',
  './proxy-global-invariant.mjs',
];

// Heaviest suites listed first so `shardSlice` spreads worker and transform load evenly.
const HEAVY = [
  './class-static-runtime.mjs',
  './census-static-runtime.mjs',
  './realm-collapse-delete-runtime.mjs',
  './realm-guard-sources-runtime.mjs',
  './selected-static-guards-runtime.mjs',
  './iterator-receivers-runtime.mjs',
  './loop-receiver-runtime.mjs',
  './realm-constructor-runtime.mjs',
  './destructure-plan-runtime.mjs',
  './computed-pattern-keys-runtime.mjs',
  './phase-rewrite-runtime.mjs',
  './proxy-global-invariant.mjs',
  './babel-compat.mjs',
  './optional-new-lowering.mjs',
  './object-destructuring-order.mjs',
  './realm-probe-effects-runtime.mjs',
];

// Suites that mutate process-global state (`process.env`, `console.log`,
// `Scope.prototype`, `NodePath.prototype`) across `await` run sequentially after
// the shard's concurrent static-import batch finishes.
const SERIAL = new Set(['./unit-os.mjs', './late-cjs-diagnostic.mjs', './sibling-claims.mjs']);

const allKnown = new Set([...SUITES, ...DEFAULT_ONLY_SUITES]);
if (allKnown.size !== SUITES.length + DEFAULT_ONLY_SUITES.length) throw new Error('babel-plugin unit: duplicate entry in SUITES');
for (const suite of HEAVY) {
  if (!allKnown.has(suite)) throw new Error(`babel-plugin unit: unknown HEAVY entry ${ suite }`);
}
if (new Set(HEAVY).size !== HEAVY.length) throw new Error('babel-plugin unit: duplicate HEAVY entry');
for (const suite of SERIAL) {
  if (!allKnown.has(suite)) throw new Error(`babel-plugin unit: unknown SERIAL entry ${ suite }`);
}

const activeSuites = process.env.BABEL_REQUIRE_FROM ? SUITES : [...SUITES, ...DEFAULT_ONLY_SUITES];
const suiteOrder = new Map(activeSuites.map((suite, index) => [suite, index]));

const activeHeavy = HEAVY.filter(suite => suiteOrder.has(suite));
const heavySet = new Set(activeHeavy);
const schedule = [...activeHeavy, ...activeSuites.filter(suite => !heavySet.has(suite))];

// Preserve top-level `await` overlap across runtime suites inside each shard via a static ESM graph,
// keeping the per-process realm memo active before any suite imports.
async function runSuiteSlice(slice) {
  const { realmMemo } = await import('./realm-memo-session.mjs');
  const ordered = [...slice].sort((a, b) => suiteOrder.get(a) - suiteOrder.get(b));
  const concurrent = ordered.filter(suite => !SERIAL.has(suite));
  const serial = ordered.filter(suite => SERIAL.has(suite));
  if (concurrent.length) {
    const imports = concurrent.map(suite => `import ${ JSON.stringify(new URL(suite, import.meta.url).href) };`).join('\n');
    await import(`data:text/javascript,${ encodeURIComponent(imports) }`);
  }
  for (const suite of serial) await import(suite);
  return { passed: slice.length, realmMemo };
}

function sourceOrder({ suite, where }) {
  const file = where?.split(':', 1)[0];
  return suiteOrder.get(`./${ file }`) ?? suiteOrder.get(`./${ suite }.mjs`) ?? Number.MAX_SAFE_INTEGER;
}

function collectScenarioRecords() {
  return scenarioSources.map((row, seq) => {
    const origin = row.site ? scenarioOrigin(row) : { suite: row.suite, where: row.where ?? null };
    return {
      order: sourceOrder(origin),
      seq,
      code: row.code,
      dialect: row.dialect,
      label: row.label,
      suite: origin.suite,
      where: origin.where,
    };
  });
}

async function runTscValidity() {
  const providerDir = path.resolve(import.meta.dirname, '../polyfill-provider');
  if (!await fs.pathExists(path.join(providerDir, 'node_modules/typescript/package.json'))) {
    await $({ cwd: providerDir })`npm ci --no-audit --no-fund --loglevel=error --force`;
  }
  await import('../polyfill-provider/tsc-validity.mjs?mode=scenarios');
}

function logRealmMemo({ reused = 0, evaluated = 0, live = 0 }) {
  echo(`realm memo: ${ reused } reused, ${ evaluated } evaluated, ${ live } always live`);
}

if (FIXTURE_SHARD) {
  const { passed, realmMemo } = await runSuiteSlice(shardSlice(schedule));
  const summary = realmMemo ? { passed, ...realmMemo } : { passed };
  if (!process.env.BABEL_REQUIRE_FROM) {
    summary.sources = collectScenarioRecords();
    summary.intents = suiteTscIntents.entries().toArray();
  }
  emitShardSummary(summary);
} else {
  const HELPERS = new Set([
    'fixture-options.mjs',
    'fixture-output.mjs',
    'fixture-shards.mjs',
    'index.mjs',
    'realm-memo-session.mjs',
    'removed-write-co-transform-source.mjs',
    'unit.mjs',
  ]);
  const here = path.dirname(fileURLToPath(import.meta.url));
  const listed = new Set([...allKnown, './fixture-size.mjs', './package-resolution.mjs']);
  const orphans = (await fs.readdir(here))
    .filter(file => file.endsWith('.mjs') && !HELPERS.has(file) && !listed.has(`./${ file }`));
  if (orphans.length) throw new Error(`babel-plugin unit: ${ orphans.join(', ') } imported by nothing`);

  const { cyan, green } = chalk;
  const shards = defaultShardCount(schedule.length, 1);
  if (shards > 1) {
    echo(green(`babel-plugin unit: ${ cyan(activeSuites.length) } suites in ${ cyan(shards) } shard(s)`));
    const totals = await runShards({ script: fileURLToPath(import.meta.url), shards });
    if (totals.passed !== activeSuites.length) {
      throw new Error(`babel-plugin unit: expected ${ activeSuites.length } suites, got ${ totals.passed }`);
    }
    if (Object.hasOwn(totals, 'evaluated')) logRealmMemo(totals);
    if (!process.env.BABEL_REQUIRE_FROM) {
      for (const [suite, reason] of totals.intents ?? []) suiteTscIntents.set(suite, reason);
      for (const row of mergeScenarioSources(totals.sources ?? [])) scenarioSources.push(row);
      await runTscValidity();
    }
  } else {
    const { realmMemo } = await runSuiteSlice(activeSuites);
    if (realmMemo) logRealmMemo(realmMemo);
    if (!process.env.BABEL_REQUIRE_FROM) await runTscValidity();
  }
}
