import { MinifyOptions } from '@core-js/builder/config.js';
import { transform as swcTransform } from '@swc/core';
import { buildCell } from './bundle.mjs';
import { groupByLibraryAndMethod } from './cells.mjs';
import { checkResultProblem, errorReason } from './diagnostics.mjs';
import { librariesMatching, libraries } from './libraries.mjs';
import * as manifest from './manifest.mjs';
import { ARTIFACTS } from './paths.mjs';
import { writeCell } from './page.mjs';
import { preflight } from './preflight.mjs';
import { rawChecks } from './raw-exercise.mjs';
import * as snapshots from './snapshots.mjs';
import { strippedFails, strippedLeg } from './stripped-realm.mjs';
import { FIXTURE_SHARD, emitShardSummary, runShards, shardSlice } from '../babel-plugin/fixture-shards.mjs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';

const { mkdir } = fs;
const { cyan, green, red, yellow } = chalk;
const gzipAsync = promisify(gzip);

const IS_SHARD = Boolean(FIXTURE_SHARD);

process.on('unhandledRejection', reason => {
  throw new Error(`unhandled rejection - ${ errorReason(reason) }`, { cause: reason });
});

const injectionsByGroup = new Map();
const labelsByExercise = new Map();

async function readRawLabels(exercise) {
  const checks = await rawChecks(exercise);
  const failed = checks.find(check => !check.pass);
  if (failed) throw new Error(`raw exercise failed - ${ failed.failure }`);
  return checks.map(check => check.label);
}

function rawLabels(exercise) {
  if (!labelsByExercise.has(exercise)) labelsByExercise.set(exercise, readRawLabels(exercise));
  return labelsByExercise.get(exercise);
}

// The reference injection is the one that the babel-plugin phase produced
function getReferenceInjection(cell) {
  const injected = injectionsByGroup.get(cell.group);
  if (injected) return injected;
  throw new Error(injectionsByGroup.has(cell.group)
    ? `the babel-plugin cell of ${ cell.group } failed, so there is nothing to diff this phase against`
    : `no babel-plugin reference for ${ cell.group } - cell ordering is wrong`);
}

async function runCell(cell) {
  // Shards buffer stdout; print active builds to inherited stderr for live progress.
  console.error(`Building ${ cell.label }${ FIXTURE_SHARD ? ` [shard ${ FIXTURE_SHARD }]` : '' }`);
  let snapshotState = 'not run';
  try {
    const expected = await rawLabels(cell.lib.exercise);
    const startedAt = process.hrtime.bigint();
    const { code, injected, origins } = await buildCell(cell);
    const buildMs = Number(process.hrtime.bigint() - startedAt) / 1e6;

    if (cell.isReference) injectionsByGroup.set(cell.group, injected);
    const delta = cell.isReference ? null : snapshots.deltaLines(getReferenceInjection(cell), injected);
    snapshotState = 'error';
    snapshotState = await getSnapshotState(cell, injected, delta, origins);

    const checks = await preflight(code, cell.label);
    const problem = checkResultProblem(checks, expected);
    if (problem) throw new Error(`pre-flight - ${ problem }`);
    const failingChecks = checks.filter(check => !check.pass);

    // Missing Babel helper polyfills can make `pre` throw. Its returned checks still gate.
    const stripped = cell.method === 'usage-pure' ? await strippedLeg(code, cell.label, expected) : null;
    const strippedFailed = strippedFails(stripped, cell.phase);

    const rawKb = kb(Buffer.byteLength(code));
    const wire = await wireSize(code, cell.label);
    await writeCell(cell, code, checks, expected);

    // a baseline that is not green reddens its cell, so it may not be prefixed `ok`
    const verdict = manifest.runtimeVerdict(snapshotState, Boolean(failingChecks.length) || strippedFailed);
    const ok = verdict.runtime === 'passed';
    if (failingChecks.length || strippedFailed) tally.failed.add(cell.label);
    const snapshotNote = snapshotState === 'skipped' ? '' : snapshotState === 'providers agree'
      ? `, ${ cyan(snapshotState) }` : `, snapshot ${ cyan(snapshotState) }`;
    echo((ok ? green : red)(`${ ok ? 'ok' : 'FAIL' } ${ cyan(cell.label) }: `
      + `${ cyan(`${ checks.length - failingChecks.length }/${ checks.length }`) } preflight, `
      + `${ cyan(injected.length) } injections${ delta ? ` (delta vs reference ${ cyan(delta.length) })` : '' }`
      + `${ snapshotNote }`
      + `${ stripped?.ok ? `, stripped realm ${ cyan(`${ stripped.count }/${ stripped.count }`) }` : '' } `
      + `(${ cyan(rawKb) }kb raw${ wire.gzKb === null ? '' : ` -> ${ cyan(wire.minKb) }kb min -> ${ cyan(wire.gzKb) }kb gzip` }`
      + `, built in ${ cyan(buildMs.toFixed(0)) }ms)`));
    for (const check of failingChecks) echo(red(`    FAIL ${ check.failure }`));
    if (stripped && !stripped.ok) {
      const what = `stripped realm: ${ stripped.reason }`;
      echo(strippedFailed ? red(`    FAIL ${ what }`) : yellow(`    pre diagnostic ${ what } - not gating`));
      for (const line of stripped.bad ?? []) echo(red(`        ${ line }`));
    }
    return {
      ...cellIdentity(cell),
      ...verdict,
      rawKb,
      minKb: wire.minKb,
      gzKb: wire.gzKb,
      buildMs: +buildMs.toFixed(0),
      injections: injected.length,
      deltaFromReference: delta ? delta.length : null,
      checks: checks.length,
      preflightFailing: failingChecks.length,
      strippedRealm: stripped === null ? 'not run' : stripped.ok ? 'passed' : strippedFailed ? 'failed' : 'diagnostic-failed',
    };
  } catch (error) { // A cell that throws is a row too: the run does not stop, and the reason travels into the file.
    tally.failed.add(cell.label);
    // `null` only if nothing was recorded: a set that was built stays valid to diff against
    if (cell.isReference && !injectionsByGroup.has(cell.group)) injectionsByGroup.set(cell.group, null);
    const reason = errorReason(error);
    echo(red(`FAIL ${ cyan(cell.label) }: ${ reason }`));
    return { ...cellIdentity(cell), ...manifest.runtimeVerdict(snapshotState, true), error: reason };
  }
}

async function getSnapshotState(cell, injected, delta, origins) {
  if (cell.snapshot) {
    const state = await snapshots.compare(cell, cell.isReference ? injected : delta, origins);
    if (!manifest.snapshotPassed(state)) tally.redSnapshots.push(state);
    return state;
  }
  if (cell.isReference) return 'skipped';
  if (delta.length) throw new Error(`entry-global disagrees between providers (${ delta.length }): ${ delta.slice(0, 6).join(' ') }`);
  return 'providers agree';
}

function cellIdentity(cell) {
  return { lib: cell.lib.name, provider: cell.provider, method: cell.method, phase: cell.phase, label: cell.label };
}

function kb(bytes) {
  return +(bytes / 1024).toFixed(1);
}

// Minified by the settings `@core-js/builder` publishes
async function wireSize(code, label) {
  try {
    const minified = Buffer.from((await swcTransform(code, MinifyOptions)).code);
    return { minKb: kb(minified.length), gzKb: kb((await gzipAsync(minified)).length) };
  } catch (error) {
    echo(yellow(`    could not measure the wire size of ${ cyan(label) } - ${ errorReason(error) }`));
    return { minKb: null, gzKb: null };
  }
}

// Rows and counters come back together: `failed` adds up, `rows` and `redSnapshots` are lists each
// shard contributed a slice of and arrive concatenated in shard order.
async function collectShards() {
  const totals = await runShards({
    script: fileURLToPath(import.meta.url),
    shards: shardCount,
    extraEnv: { E2E_LIBS_LIB: libraryFilter ?? '' },
  });
  rows.push(...totals.rows ?? []);
  tally.redSnapshots.push(...totals.redSnapshots ?? []);
  tally.fromShards = totals.failed ?? 0;
}

const [libraryFilter] = IS_SHARD ? [process.env.E2E_LIBS_LIB || undefined] : argv._.map(String);
const libs = librariesMatching(libraryFilter);
const libraryMethodGroups = groupByLibraryAndMethod(libs);
const cells = (IS_SHARD ? shardSlice(libraryMethodGroups) : libraryMethodGroups).flat();

const shardsRequested = Number(process.env.E2E_LIBS_SHARDS) || Math.floor(os.cpus().length / 2);
const shardCount = IS_SHARD ? 1 : Math.min(Math.max(shardsRequested, 1), libraryMethodGroups.length);

// a parent that forks builds nothing itself - its rows come back from the children
const cellsBuiltHere = shardCount > 1 ? [] : cells;

if (!IS_SHARD) await manifest.prepare();

await snapshots.ensureDirectory();

if (!IS_SHARD) {
  echo(green(`runtime tier: ${ cyan(libs.length) } librar${ libs.length === 1 ? 'y' : 'ies' }, `
    + `${ cyan(cells.length) } cell(s)${ libraryFilter ? ` filtered by ${ cyan(libraryFilter) }` : '' }`
    + `${ shardCount > 1 ? ` (${ cyan(shardCount) } shards)` : '' }`));
  if (libraryFilter !== undefined) echo(red(`SCOPED RUN: ${ cyan(libraryFilter) } only - not a full verification`));
}

const rows = [];
const tally = { failed: new Set(), redSnapshots: [], fromShards: 0 };

for (const cell of cellsBuiltHere) rows.push(await runCell(cell));

if (IS_SHARD) {
  emitShardSummary({ passed: rows.length - tally.failed.size, failed: tally.failed.size, redSnapshots: tally.redSnapshots, rows });
} else {
  if (shardCount > 1) await collectShards();
  if (!rows.length) throw new Error('no cells ran - the registry or METHODS is empty');
  const orderedRows = manifest.reconcileRows(cells, rows);

  await mkdir(ARTIFACTS, { recursive: true });
  await manifest.save({ scope: libraryFilter ?? 'all libraries', sharded: shardCount, cells: orderedRows });
  echo(green(`\nartifacts -> ${ cyan(ARTIFACTS) }`));

  // an orphan reddens the run, since no cell can report a baseline nothing produces; one removed under
  // OVERWRITE is counted as written
  const orphaned = await snapshots.orphans(libraries);
  if (orphaned && process.env.OVERWRITE) tally.redSnapshots.push(...Array.from({ length: orphaned }, () => 'updated'));
  const failed = tally.failed.size + tally.fromShards;
  const ok = !failed && !tally.redSnapshots.length && !orphaned;
  const counts = new Map();
  for (const state of tally.redSnapshots) counts.set(state, (counts.get(state) ?? 0) + 1);
  const snapshotMessages = {
    drift: count => `injection snapshot drifted in ${ count } cell(s) - rerun with OVERWRITE=1 if intended`,
    missing: count => `${ count } cell(s) have no snapshot baseline - rerun with OVERWRITE=1 to author them`,
    updated: count => `${ count } baseline(s) written or removed - rerun without OVERWRITE=1 to verify them`,
  };
  for (const [state, count] of counts) {
    echo(red(`\nFAIL ${ snapshotMessages[state]?.(cyan(count)) ?? `${ cyan(count) } cell(s) ended with snapshot state ${ cyan(state) }` }`));
  }
  if (failed) echo(red(`\nFAIL ${ cyan(failed) } cell(s) failed`));
  if (ok) echo(green(`\nruntime tier green - ${ cyan(rows.length) } cell(s)`));
  else process.exitCode = 1;
}
