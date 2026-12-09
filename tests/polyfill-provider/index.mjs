// orchestrator: runs every polyfill-provider test file in this directory across worker processes
// via `runShards` and holds every recorded scenario source plus every TS transpiler fixture to
// `tsc`. each file is a self-running module that throws on failure. the list is hand-maintained
// and reconciled against the directory before any shard starts so an orphan or duplicate fails
import { fileURLToPath } from 'node:url';
import {
  FIXTURE_SHARD,
  defaultShardCount,
  emitShardSummary,
  runShards,
  shardSlice,
} from '../babel-plugin/fixture-shards.mjs';
import { mergeScenarioSources, scenarioOrigin, scenarioSources, suiteTscIntents } from './harness.mjs';

const SUITES = [
  './harness-contracts.mjs',
  './render-node-ownership.mjs',
  './unclaimed-flattens.mjs',
  './resolve-node-type.mjs',
  './type-query-dag.mjs',
  './type-call-contracts.mjs',
  './overload-instantiation.mjs',
  './conditional-mapped-types.mjs',
  './awaited-values.mjs',
  './type-declaration-scopes.mjs',
  './receiver-type-precision.mjs',
  './binding-read-positions.mjs',
  './read-write-order.mjs',
  './local-flow-values.mjs',
  './positional-element-types.mjs',
  './flow-class-members.mjs',
  './class-flow-order.mjs',
  './field-union-hints.mjs',
  './prototype-install-receivers.mjs',
  './written-function-calls.mjs',
  './container-navigation-opaque-values.mjs',
  './container-alias-alternatives.mjs',
  './literal-carrier-closure.mjs',
  './container-wrapper-captures.mjs',
  './container-slot-owner-boundaries.mjs',
  './census-alias-writes.mjs',
  './census-import-work.mjs',
  './reassigned-alias-lexical-scopes.mjs',
  './kept-container-slot-values.mjs',
  './guarded-container-receiver-candidates.mjs',
  './guarded-alias-receiver-candidates.mjs',
  './destructure-guarded-tdz.mjs',
  './self-referential-bindings.mjs',
  './guarded-destructure-receiver-patterns.mjs',
  './retained-getter-locals.mjs',
  './retained-return-paths.mjs',
  './selected-realm-receivers.mjs',
  './own-output-captures.mjs',
  './own-output-guards.mjs',
  './proxy-chain-complexity.mjs',
  './alias-chain-depth.mjs',
  './wrapper-chain-depth.mjs',
  './destructure-chain-complexity.mjs',
  './census-never-run-writes.mjs',
  './census-settling-complexity.mjs',
  './self-reading-writes-complexity.mjs',
  './narrowed-settling-complexity.mjs',
  './guard-settling-complexity.mjs',
  './alias-union-complexity.mjs',
  './receiver-union-reentry.mjs',
  './write-ceiling.mjs',
  './written-binding-complexity.mjs',
  './assignment-scan-complexity.mjs',
  './array-index-complexity.mjs',
  './object-property-complexity.mjs',
  './binding-reference-index.mjs',
  './binding-query-cache.mjs',
  './trusted-binding-hint.mjs',
  './binding-node-type.mjs',
  './ambient-bindings.mjs',
  './owner-write-paths.mjs',
  './for-x-head-lookups.mjs',
  './served-reads.mjs',
  './member-context-paths.mjs',
  './ast-input-context.mjs',
  './ast-context-complexity.mjs',
  './destructure-host-shape.mjs',
  './scoped-hosts.mjs',
  './destructure-write-order.mjs',
  './destructure-evaluation.mjs',
  './destructure-default-claims.mjs',
  './destructure-emission-order.mjs',
  './destructure-products.mjs',
  './destructure-default-choice.mjs',
  './destructure-receiver-capture.mjs',
  './key-effects.mjs',
  './method-call.mjs',
  './logical-slot-patch.mjs',
  './receiver-effects.mjs',
  './nested-receiver-base.mjs',
  './nested-extraction-receiver.mjs',
  './assignment-overwrite.mjs',
  './selecting-extraction.mjs',
  './nested-declaration-receiver.mjs',
  './nested-leaf-twin.mjs',
  './initializer-carrier.mjs',
  './prototype-hop-receiver.mjs',
  './array-wrapper-drop.mjs',
  './existing-imports.mjs',
  './pure-import-sources.mjs',
  './synth-wks-keys.mjs',
  './synth-activation.mjs',
  './nested-synth-admission.mjs',
  './destructure-collapse.mjs',
  './literal-spread-effects.mjs',
  './mirror-decline-complexity.mjs',
  './rest-boundary-complexity.mjs',
  './mirror-ctor-passthrough.mjs',
  './fallback-branches.mjs',
  './fallback-synth.mjs',
  './synth-receiver.mjs',
  './parameter-call-sites.mjs',
  './parameter-static-sources.mjs',
  './guard-canon.mjs',
  './guarded-keys.mjs',
  './iterator-receivers.mjs',
  './optional-erasure.mjs',
  './claim-probe.mjs',
  './probe-source-spines.mjs',
  './realm-guard-sources.mjs',
  './realm-probe-effects.mjs',
  './navigation-render.mjs',
  './guarded-value.mjs',
  './wrapper-peels.mjs',
  './detect-syntax.mjs',
  './syntax-set-measurement.mjs',
  './module-format.mjs',
  './entry-loaders.mjs',
  './detect-usage.mjs',
  './helpers.mjs',
  './plugin-options.mjs',
  './resolver.mjs',
  './injector-base.mjs',
  './cross-parser-equivalence.mjs',
  // the one runtime-VALUE row here: a JSX tag hands the component to a renderer, and no other suite
  // carries a JSX dialect to run that through
  './jsx-tag-reference-runtime.mjs',
  // the resolver's per-parse caches, checked by key COMPLETENESS: two hosts per file whose correct
  // answers differ, so a key that lost a dimension collapses both reads onto one helper
  './resolver-cache-keys.mjs',
  // the escape-analysis suites: they lock PROVIDER semantics - which positions reach a value, which
  // bodies can run with a receiver - and read the verdict through both emitters, since the emitted
  // helper family is where that answer becomes observable
  './holder-shape-equivalence.mjs',
  './holder-position-domain.mjs',
  './holder-call-slot-domain.mjs',
  './holder-receiver-body-channels.mjs',
  './mutation-return-channels.mjs',
  // ... and the mutation gate's alias closure cost, counted in global-object probes on namesake alias chains
  './mutation-gate-complexity.mjs',
  './mutation-site-candidates.mjs',
  './opt-out-receivers.mjs',
  // ... and the escape census' alias classes, counted in reads of the selections a chain of them spells
  './alias-class-complexity.mjs',
  // the escape STAMP's node identity: the census writes a stamp and the pure claim reads one, and a
  // spelling only one half knows is a silently dropped widening, not a failure
  './escaped-ctor-stamp.mjs',
  './census-static-reads.mjs',
  './census-source-facts.mjs',
  // ... and the walk's caching layer, whose contract is not the answer but TERMINATION and a key that
  // keeps two different reads apart - both of which become answers on a cyclic alias graph
  './escape-walk-memo-domain.mjs',
  // ... and what the two flavors OWE once a stamp stands: the entry alphabets differ, so the answer
  // is read off compat rather than off each other - a static both flavors drop agrees with itself
  './flavor-entry-coverage.mjs',
  './guard-preparation.mjs',
  './optional-query-reuse.mjs',
  './selection-dag.mjs',
  './pattern-pairing.mjs',
  './canon-guard-answers.mjs',
  './optional-seals.mjs',
  './static-fallback-receiver.mjs',
  './guard-tail.mjs',
  './kept-proxy-values.mjs',
  './outer-collapse.mjs',
  './inner-collapse.mjs',
  './declined-navigation.mjs',
  './resolved-static-claims.mjs',
  './residual-anchors.mjs',
  './proxy-navigation.mjs',
  './optional-split.mjs',
  './root-delete-collapse.mjs',
  './dispatch-receivers.mjs',
  './discarded-init.mjs',
  './reaching-write-origins.mjs',
];

const FIXTURES_GATE = './tsc-validity.mjs?mode=fixtures';
// Heaviest units placed up front so `shardSlice` spreads them across 2, 3, and 4 shards.
// `holder-position-domain.mjs` imports constants from executable `holder-shape-equivalence.mjs`,
// so both travel as one unit to avoid executing `holder-shape-equivalence.mjs` twice.
const HEAVY = [
  './written-binding-complexity.mjs',
  FIXTURES_GATE,
  ['./holder-shape-equivalence.mjs', './holder-position-domain.mjs'],
  './alias-chain-depth.mjs',
  './entry-loaders.mjs',
  './wrapper-chain-depth.mjs',
  './escaped-ctor-stamp.mjs',
  './flavor-entry-coverage.mjs',
  './mutation-return-channels.mjs',
  './alias-union-complexity.mjs',
  './census-static-reads.mjs',
  './holder-call-slot-domain.mjs',
  './mutation-site-candidates.mjs',
  './resolve-node-type.mjs',
  './assignment-scan-complexity.mjs',
  './holder-receiver-body-channels.mjs',
];

const suiteOrder = new Map(SUITES.map((suite, index) => [suite, index]));
if (suiteOrder.size !== SUITES.length) throw new Error('polyfill-provider: duplicate entry in SUITES');
const heavySuites = new Set();
for (const entry of HEAVY) {
  for (const suite of Array.isArray(entry) ? entry : [entry]) {
    if (suite !== FIXTURES_GATE && !suiteOrder.has(suite)) throw new Error(`polyfill-provider: unknown HEAVY entry ${ suite }`);
    if (heavySuites.has(suite)) throw new Error(`polyfill-provider: duplicate HEAVY entry ${ suite }`);
    heavySuites.add(suite);
  }
}
const schedule = [...HEAVY, ...SUITES.filter(suite => !heavySuites.has(suite))];

if (FIXTURE_SHARD) {
  const items = shardSlice(schedule);
  const runFixturesGate = items.includes(FIXTURES_GATE);
  // Run each shard's suites in canonical `SUITES` order so recorded scenario order stays deterministic.
  const slice = items
    .filter(item => item !== FIXTURES_GATE)
    .flat()
    .sort((a, b) => suiteOrder.get(a) - suiteOrder.get(b));
  const sources = [];
  let passed = 0;
  for (const suite of slice) {
    const start = scenarioSources.length;
    await import(suite);
    passed++;
    const order = suiteOrder.get(suite);
    for (let i = start; i < scenarioSources.length; i++) {
      const row = scenarioSources[i];
      const origin = row.site ? scenarioOrigin(row) : { suite: row.suite, where: row.where ?? null };
      sources.push({ order, seq: i - start, code: row.code, dialect: row.dialect, label: row.label, suite: origin.suite, where: origin.where });
    }
  }
  const fixturesErrors = [];
  if (runFixturesGate) {
    try {
      await import(FIXTURES_GATE);
      passed++;
    } catch (error) {
      if (!process.connected) throw error;
      console.error(error);
      fixturesErrors.push(error?.message ?? String(error));
    }
  }
  emitShardSummary({ passed, sources, intents: suiteTscIntents.entries().toArray(), fixturesErrors });
} else {
  const HELPERS = new Set(['index.mjs', 'harness.mjs', 'debug-report.mjs']);
  const here = path.dirname(fileURLToPath(import.meta.url));
  const listed = new Set([...SUITES, './tsc-validity.mjs']);
  const orphans = (await fs.readdir(here))
    .filter(file => file.endsWith('.mjs') && !HELPERS.has(file) && !listed.has(`./${ file }`));
  if (orphans.length) throw new Error(`polyfill-provider: ${ orphans.join(', ') } imported by nothing`);

  const { cyan, green } = chalk;
  const shards = defaultShardCount(schedule.length, 1);
  if (shards > 1) {
    echo(green(`polyfill-provider: ${ cyan(SUITES.length) } suites in ${ cyan(shards) } shard(s)`));
    const totals = await runShards({ script: fileURLToPath(import.meta.url), shards });
    const failures = [...totals.fixturesErrors ?? []];
    for (const [suite, reason] of totals.intents ?? []) suiteTscIntents.set(suite, reason);
    for (const row of mergeScenarioSources(totals.sources ?? [])) scenarioSources.push(row);
    // Run scenario tsc checks even if the fixture gate failed so one run reports both corpora.
    try {
      await import('./tsc-validity.mjs?mode=scenarios');
    } catch (error) {
      failures.push(error?.stack ?? String(error));
    }
    const accounted = (totals.passed ?? 0) + (totals.fixturesErrors?.length ?? 0);
    if (accounted !== SUITES.length + 1) {
      failures.push(`polyfill-provider: expected ${ SUITES.length + 1 } shard items, got ${ accounted }`);
    }
    if (failures.length) throw new Error(failures.join('\n\n'));
  } else {
    for (const suite of SUITES) await import(suite);
    await import('./tsc-validity.mjs');
  }

  echo(`\n${ green('all polyfill-provider suites passed') }`);
}
