// Transpiler-differential harness: run the same source through BOTH plugins (usage-pure), then compare
// only what actually matters - the injected import-set (strict) and runtime behaviour (native ==
// babel == unplugin). Body structure and comments are held separately by the fixture comparator;
// both plugins render ASTs, and a sidecar requires its own divergence verdict.
//
// On top of the full-environment three-way, a STRIPPED-realm oracle re-runs each polyfilled output
// in a realm where the leaf builtins are gone (a persistent worker preloaded with strip-builtins.mjs).
// That run must still reproduce the full-env native reference - which catches a MISSED injection (the
// leftover native call now throws instead of being masked by the present builtin) and proves the
// polyfill stands alone. Ordinary Modules reuse a worker per realm; Scripts use a fresh worker per evaluation.
//
// The unplugin rides both oracles as a leg of its own: one detection feeds both plugins, so its
// import set must equal babel's exactly, while the BODY is its own reprint - the thing the fixture
// corpus can only compare structurally. Running it is what turns a wrong rewrite (a dropped effect,
// a receiver read twice, a guard that flipped a branch) from a shape difference into a runtime
// divergence.
import { transformAsync } from '@babel/core';
import { fileURLToPath } from 'node:url';
import { parseSync } from 'oxc-parser';
import tsStrip from '@babel/plugin-transform-typescript';
import decoratorsPlugin from '@babel/plugin-proposal-decorators';
import classPropsPlugin from '@babel/plugin-transform-class-properties';
import classStaticBlockPlugin from '@babel/plugin-transform-class-static-block';
import { createSharedRealm, runInWorker } from './realm-runner.mjs';
import { cached } from './cache-store.mjs';
import { importSet } from './import-sources.mjs';

export { importSet } from './import-sources.mjs';

const { outputFile } = fs;
const { dirname, join } = path;

// wall-time per phase, summed over this shard's sequential snippets - the coordinator aggregates
// the per-shard buckets into the run's phase table, which is what optimization decisions read.
// `ts strip` runs INSIDE the eval phases (writeModule) - it is reported as their subset, not a peer
export const phaseNs = {};
function mark(phase, t0) {
  phaseNs[phase] = (phaseNs[phase] ?? 0n) + (process.hrtime.bigint() - t0);
}

// single-emitter edit-loop mode (DIFF_EMITTER, set by the coordinator): the skipped emitter is
// neither transformed nor evaluated, and the import-parity oracle is OFF - the coordinator
// labels such a run as not a full verification. exported so the usage-global leg follows the
// same gating instead of re-parsing the env
export const EMITTER = process.env.DIFF_EMITTER ?? 'both';
export const WANT_BABEL = EMITTER !== 'unplugin';
export const WANT_UNPLUGIN = EMITTER !== 'babel';

const babelPlugin = WANT_BABEL ? (await import('../../packages/core-js-babel-plugin/index.js')).default : null;
const printProgram = WANT_UNPLUGIN ? (await import('../../packages/core-js-unplugin/internals/print.js')).printProgram : null;
const createPlugin = WANT_UNPLUGIN ? (await import('../../packages/core-js-unplugin/internals/plugin.js')).default : null;

const HERE = dirname(fileURLToPath(import.meta.url));
// the coordinator scopes each run to its own tmp subdirectory (DIFF_TMP) so concurrent runs
// never race each other's files; a bare shard run (no coordinator) falls back to the shared root
const TMP = process.env.DIFF_TMP ?? join(HERE, 'tmp');
// `decorators-legacy` is harmless for non-decorator TS, so one parser config covers all TS snippets
const TS_PARSER = { plugins: ['typescript', 'decorators-legacy'] };
// strip TS to runnable JS; legacy decorators + class properties make decorated classes executable.
// babel@8 replaced the `legacy: true` shorthand with a required `version: 'legacy' | '2023-11'`.
// the class-features plugin THROWS on a `static {}` block unless the static-block plugin stands
// beside it, and that throw lands as a native SyntaxError - which every deep leg then abstains on
// (`native-throw`) while the row still passes, so a whole deferral host would be unwritable in TS
// with nothing red to show for it
const STRIP_PLUGINS = [[decoratorsPlugin, { version: 'legacy' }], classPropsPlugin, classStaticBlockPlugin, tsStrip];

function inputFile(ts, sourceType) {
  if (sourceType === 'script') return ts ? 'input.cts' : 'input.cjs';
  return ts ? 'input.ts' : 'input.mjs';
}

export async function transformBabel(src, options, ts = false, sourceType = 'module') {
  const out = await transformAsync(src, {
    plugins: [[babelPlugin, options]],
    filename: inputFile(ts, sourceType),
    sourceType: sourceType === 'script' ? 'commonjs' : sourceType,
    parserOpts: ts ? TS_PARSER : undefined,
    configFile: false,
    babelrc: false,
  });
  return out.code;
}

// one plugin instance per options object, the way a bundler holds one across its files: building
// it is the larger part of a small transform. the shard's two option sets are module constants;
// a caller that makes its options anew for every call gets a plugin of its own, as before
const unplugins = new WeakMap();
export function transformUnplugin(src, options, ts = false, sourceType = 'module') {
  let plugin = unplugins.get(options);
  if (!plugin) unplugins.set(options, plugin = createPlugin(options));
  return plugin.transform(src, inputFile(ts, sourceType))?.code ?? src;
}

// the AST-engine print-through leg: the esrap printer alone over the SOURCE, no mutations.
// the corpus then EXECUTES what the roundtrip gate can only structurally compare - a paren
// the printer failed to re-derive is a runtime divergence here. returns null when oxc
// cannot parse the snippet (the leg abstains; the emitters' own transform is the verdict there)
export function printThroughAst(src, ts = false, sourceType = 'module') {
  if (!printProgram) return null;
  const file = inputFile(ts, sourceType);
  let parsed;
  try {
    // eslint-disable-next-line node/no-sync -- oxc-parser only provides sync API
    parsed = parseSync(file, src, { sourceType: sourceType === 'script' ? 'commonjs' : sourceType });
  } catch {
    return null;
  }
  if (parsed.errors?.some(error => error.severity === 'Error')) return null;
  // OXC's CommonJS wrapper is a sloppy Script for the printer's statement lookahead.
  if (sourceType === 'script') parsed.program.sourceType = 'script';
  return printProgram({ program: parsed.program, comments: parsed.comments, source: src, id: file }).code;
}

// run the active emitters over one source, capturing a transform crash as a message instead of
// propagating - a throwing transform is itself a verdict, not a harness failure. `timed` feeds
// the per-emitter phase buckets; the usage-global leg omits it, staying inside its own aggregate
export async function transformBoth({ src, options, ts = false, timed = false, sourceType = 'module' }) {
  let babelOut;
  let unpluginOut;
  let babelError = null;
  let unpluginError = null;
  let t0 = process.hrtime.bigint();
  if (WANT_BABEL) {
    try {
      babelOut = await transformBabel(src, options, ts, sourceType);
    } catch (error) {
      babelError = error?.message ?? String(error);
    }
  }
  if (timed) mark('transform babel', t0);
  t0 = process.hrtime.bigint();
  if (WANT_UNPLUGIN) {
    try {
      unpluginOut = transformUnplugin(src, options, ts, sourceType);
    } catch (error) {
      unpluginError = error?.message ?? String(error);
    }
  }
  if (timed) mark('transform unplugin', t0);
  return { babelOut, unpluginOut, babelError, unpluginError };
}

// strip TS syntax so a TS plugin-output becomes runnable; only TS nodes are removed, the injected
// polyfill imports / rewrites are untouched
async function stripTypeScript(code, sourceType) {
  const t0 = process.hrtime.bigint();
  const out = await transformAsync(code, {
    plugins: STRIP_PLUGINS,
    parserOpts: TS_PARSER,
    filename: inputFile(true, sourceType),
    sourceType: sourceType === 'script' ? 'commonjs' : sourceType,
    configFile: false,
    babelrc: false,
  });
  mark('ts strip (inside evals)', t0);
  return out.code;
}

let counter = 0;
// write a module (TS stripped to runnable JS) to a fresh temp file - no dynamic-import cache
// reuse. the filename carries the PID: parallel shard processes share `tmp/`, and a bare
// per-process counter would collide (shard A's `m0.mjs` overwriting shard B's mid-import ->
// cross-contaminated results). The usage-global leg evaluates these files in fresh workers.
export async function writeModule(code, ts = false, sourceType = 'module') {
  const file = join(TMP, `m${ process.pid }_${ counter++ }.${ sourceType === 'script' ? 'cjs' : 'mjs' }`);
  // fs-extra's outputFile creates the directory chain itself, so the tree needs no separate mkdir
  await outputFile(file, ts ? await stripTypeScript(code, sourceType) : code);
  return file;
}
// Raw-source arming is shared by both stripped legs and cached separately from their outputs.
// Never reject: the global leg overlaps this worker with its transforms. The caller reports
// a worker sentinel as a harness failure, not evidence that the source needs a polyfill.
export async function armingEval(code, ts, sourceType, missing) {
  const t0 = process.hrtime.bigint();
  let key;
  try {
    key = await cached({
      type: 'arming',
      code,
      evaluate: async () => runInWorker(await writeModule(code, ts, sourceType), { sourceType, missing, observeExports: true }),
    });
  } catch (error) {
    key = `WORKER-CRASH|arming: ${ error?.message ?? error }`;
  }
  mark('arming eval', t0);
  return key;
}

// a module file written ON DEMAND: the cache answers most evaluations, and an answered one needs no
// file at all. memoized, because a stripped MISS behind a full-env HIT still needs the same file -
// and both legs must run the identical bytes, not two writes of them
function lazyModule(code, ts, sourceType) {
  let promise = null;
  return () => promise ??= writeModule(code, ts, sourceType);
}
function workerResult(key) {
  if (key.startsWith('WORKER-CRASH|') || key.startsWith('stripped-worker-died:')) throw new Error(key);
  return key;
}

const fullRealm = createSharedRealm(false);
const strippedRealm = createSharedRealm(true);

// Use a fresh realm for Scripts and namespace-sensitive Modules so previous imports
// cannot install a static on their ponyfill constructor.
async function evalInRealm(file, sourceType = 'module', nativeAlias = false, isolated = false) {
  const name = await file();
  const key = isolated || sourceType === 'script'
    ? await runInWorker(name, { sourceType, strip: false, nativeAlias, observeExports: true })
    : await fullRealm.run(name, { nativeAlias });
  return workerResult(key);
}

function evalStripped(file, sourceType = 'module', isolated = false, missing = null) {
  if (isolated || missing?.length || sourceType === 'script') return runInWorker(file, { sourceType, nativeAlias: false, missing, observeExports: true });
  return strippedRealm.run(file);
}

export function closeStrippedWorker() {
  fullRealm.close();
  strippedRealm.close();
}

export function setEqual(a, b) {
  return a.size === b.size && [...a].every(x => b.has(x));
}

// run both oracles on one snippet; returns the verdict + raw materials for reporting. a transform
// that THROWS (e.g. an unplugin composition invariant) is itself a bug - captured, not propagated.
// `stripCoverage` / `astCoverage` say, for each deep leg, whether the snippet was CHECKED or the
// NAMED reason it was not: the shard turns them into the run's coverage accounting, and a leg that
// stops deep-checking then shows as a shortfall instead of as a silently smaller number
export async function checkSnippet(src, options, ts = false, stripCheck = false, sourceType = 'module', isolated = false, missing = null) {
  const { babelOut, unpluginOut, babelError, unpluginError } = await transformBoth({ src, options, ts, timed: true, sourceType });
  if (babelError || unpluginError) {
    return { transformCrash: true, babelError, unpluginError, stripCoverage: 'transform-crash', astCoverage: WANT_UNPLUGIN ? 'transform-crash' : 'babel-only' };
  }

  const babelImports = WANT_BABEL ? importSet(babelOut) : new Set();
  const unpluginImports = WANT_UNPLUGIN ? importSet(unpluginOut) : new Set();

  // Node's native reference and its print-through need the browser's non-enumerable
  // self alias. Restore the original descriptor before evaluating either plugin output
  // so a missed pure rewrite remains observable on hosts without self.
  let t0 = process.hrtime.bigint();
  const native = await cached({
    type: 'native',
    code: src,
    evaluate: () => evalInRealm(lazyModule(src, ts, sourceType), sourceType, true, isolated),
  });
  mark('eval native', t0);
  // a native SyntaxError is never an "uninteresting throw" the corpus meant to write: the module the
  // harness materialized is not runnable at all, so every deep leg abstains under `native-throw` and
  // the row passes having compared nothing. it is what a TS shape the strip pipeline cannot lower
  // looks like from here - and that reads exactly like a shape the corpus does not carry
  const nativeMalformed = native === 'ERR|SyntaxError';
  // AST-engine print-through leg: printed source must reproduce the native reference in the
  // full env. runs under the same `self` aliasing as native - it IS native semantics, only
  // re-printed. gated on native producing a value for the same reason the stripped leg is:
  // ERR == ERR would pass vacuously on error-name collapse
  let astPrintMismatch = false;
  let astPrintRun = null;
  let astCoverage = WANT_UNPLUGIN ? 'native-throw' : 'babel-only';
  if (WANT_UNPLUGIN && !native.startsWith('ERR')) {
    t0 = process.hrtime.bigint();
    const astPrinted = printThroughAst(src, ts, sourceType);
    astCoverage = astPrinted === null ? 'unparsable' : 'checked';
    if (astPrinted !== null) {
      astPrintRun = await cached({
        type: 'ast-print',
        code: astPrinted,
        evaluate: () => evalInRealm(lazyModule(astPrinted, ts, sourceType), sourceType, true, isolated),
      });
      astPrintMismatch = astPrintRun !== native;
    }
    mark('ast print-through', t0);
  }
  t0 = process.hrtime.bigint();
  // the two files are shared with the stripped legs below: same bytes, written at most once, and
  // not written at all when both realms answer from the cache
  const babelFile = lazyModule(babelOut, ts, sourceType);
  const unpluginFile = lazyModule(unpluginOut, ts, sourceType);
  const babelRun = WANT_BABEL ? await cached({ type: 'pure-babel', code: babelOut, evaluate: () => evalInRealm(babelFile, sourceType, false, isolated) }) : null;
  const unpluginRun = WANT_UNPLUGIN ? await cached({ type: 'pure-unplugin', code: unpluginOut, evaluate: () => evalInRealm(unpluginFile, sourceType, false, isolated) }) : null;
  mark('eval transformed x2', t0);

  // stripped-realm oracle: gated on the snippet's `strip` flag - the generator's assertion that this
  // shape MUST inject (strip:false shapes that may legitimately not inject - param-default / assignment
  // hosts - never reach here). the polyfilled output must reproduce the full-env native reference with
  // the native builtins gone. deliberately NOT gated on a non-empty import-set: a MISSED injection emits
  // no import, so gating on imports would skip this run for exactly the bug it exists to catch (both
  // plugins miss -> full-env three-way all agree on the present native -> only the stripped realm, where
  // the leftover native call now throws / diverges, can see it). a divergence here is a missed injection
  // or a polyfill that leaned on the native
  let strippedMismatch = false;
  let babelStripped = null;
  let unpluginStripped = null;
  // ALSO gate on native producing a value (not a throw): a vacuous-by-throw snippet makes the strip
  // oracle meaningless - a MISSED injection throws too, and runtimeKey collapses distinct errors to the
  // errorName, so ERR == ERR regardless of whether the polyfill ran. only a value-producing native gives
  // the stripped realm a reference that a leftover (now-throwing) native call would visibly diverge from
  // named in the order the gates above are written: `not-strip-family` first, so the leg's
  // `native-throw` bucket counts the shapes that DO assert an injection and lost the oracle anyway
  let stripCoverage = !stripCheck ? 'not-strip-family' : native.startsWith('ERR') ? 'native-throw' : 'checked';
  let strippedNative = null;
  if (stripCoverage === 'checked') {
    strippedNative = await armingEval(src, ts, sourceType, missing);
    if (strippedNative.startsWith('WORKER-CRASH|')) throw new Error(strippedNative);
    if (strippedNative === native) stripCoverage = 'not-armed';
    // Keep the requested output comparison even when unarmed: it can still expose a bad
    // rewrite, and preserving the shared worker's import order keeps existing cache cells valid.
    t0 = process.hrtime.bigint();
    babelStripped = WANT_BABEL
      ? await cached({ type: 'strip-babel', code: babelOut, evaluate: async () => workerResult(await evalStripped(await babelFile(), sourceType, isolated, missing)) })
      : null;
    unpluginStripped = WANT_UNPLUGIN
      ? await cached({ type: 'strip-unplugin', code: unpluginOut, evaluate: async () => workerResult(await evalStripped(await unpluginFile(), sourceType, isolated, missing)) })
      : null;
    strippedMismatch = (WANT_BABEL && babelStripped !== native) || (WANT_UNPLUGIN && unpluginStripped !== native);
    mark('stripped worker x2', t0);
  }

  return {
    importMismatch: EMITTER === 'both' && !setEqual(babelImports, unpluginImports),
    runtimeMismatch: (WANT_BABEL && native !== babelRun) || (WANT_UNPLUGIN && native !== unpluginRun),
    pluginRuntimeDiverge: EMITTER === 'both' && babelRun !== unpluginRun,
    nativeMalformed,
    strippedMismatch,
    strippedNative,
    astPrintMismatch,
    stripCoverage,
    astCoverage,
    babelImports,
    unpluginImports,
    native,
    babelRun,
    unpluginRun,
    babelStripped,
    unpluginStripped,
    astPrintRun,
  };
}

// interpret a verdict: is it a failure, and (if so) the human-readable detail. lives next to
// checkSnippet so the verdict's shape and its meaning stay in one place - a runner shouldn't decode
// the verdict's internals itself. `detail` is empty when not failed
export function summarizeVerdict(v) {
  if (!(v.transformCrash || v.nativeMalformed || v.importMismatch || v.runtimeMismatch || v.strippedMismatch || v.astPrintMismatch)) {
    return { failed: false, detail: '' };
  }
  const details = [];
  if (v.nativeMalformed) details.push('native leg is not runnable (SyntaxError) - the snippet never reached any oracle');
  if (v.babelError) details.push(`babel threw: ${ v.babelError }`);
  if (v.unpluginError) details.push(`unplugin threw: ${ v.unpluginError }`);
  if (v.importMismatch) {
    details.push(`import-set babel={ ${ [...v.babelImports].join(', ') } } unplugin={ ${ [...v.unpluginImports].join(', ') } }`);
  }
  if (v.runtimeMismatch) {
    const kind = v.pluginRuntimeDiverge ? 'PLUGIN DIVERGENCE' : 'polyfill vs native';
    details.push(`runtime [${ kind }] native=${ v.native } babel=${ v.babelRun } unplugin=${ v.unpluginRun }`);
  }
  if (v.strippedMismatch) {
    details.push(`stripped-realm native=${ v.native } babel=${ v.babelStripped } unplugin=${ v.unpluginStripped }`);
  }
  if (v.astPrintMismatch) {
    details.push(`ast print-through native=${ v.native } printed=${ v.astPrintRun }`);
  }
  return { failed: true, detail: details.join('; ') };
}
