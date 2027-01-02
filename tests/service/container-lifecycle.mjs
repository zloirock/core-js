import { deepStrictEqual, doesNotReject, strictEqual } from 'node:assert/strict';
import createRuntime from '../../packages/core-js-service/service.js';
import { PLANNER_CLOSED } from '../../packages/core-js-service-container/release-planner.js';
import createLifecycle from '../../packages/core-js-service-container/lifecycle.js';

function deferred() {
  return Promise.withResolvers();
}

async function settled() {
  await new Promise(resolve => setImmediate(resolve));
}

function fixture({ load = () => ['es.array.at'], createService, signal } = {}) {
  const ready = deferred();
  const warmed = deferred();
  const calls = [];
  const logs = [];
  const service = {
    start() { calls.push('start'); return { ready: ready.promise, warmed: warmed.promise }; },
    serveScript(...args) { calls.push(['serve', ...args]); return 'script'; },
  };
  const lifecycle = createLifecycle({
    signal,
    load() { calls.push('load'); return load(); },
    createService(scope) { calls.push(['create', scope]); return createService ? createService(scope) : service; },
    log(...args) { logs.push(args); },
  });
  return { lifecycle, ready, warmed, calls, logs, service };
}

const read = Object.assign(new Error('read'), { syscall: 'read' });
const close = Object.assign(new Error('close'), { syscall: 'close' });
for (const [errors, retry] of [[[read, close], true], [[], false], [[read, new SyntaxError()], false]]) {
  let attempts = 0;
  const lifecycle = createLifecycle({
    retryManifestRead: true,
    load() {
      if (!attempts++) throw new AggregateError(errors);
      return [];
    },
    createService: () => ({ start: () => ({ ready: true, warmed: { failed: [] } }) }),
    log() { /* checked through status */ },
  });
  await lifecycle.start();
  strictEqual(lifecycle.status().errorCode, retry ? 'manifest_unavailable' : 'manifest_invalid', 'container-lifecycle-3: distinguish read errors from invalid input');
  await lifecycle.start();
  strictEqual(lifecycle.status().fullyWarmed, retry, 'container-lifecycle-3: retry only a group of filesystem errors');
  strictEqual(attempts, retry ? 2 : 1, 'container-lifecycle-1: retry only a temporary read failure');
}

const stopped = fixture({ signal: AbortSignal.abort() });
await stopped.lifecycle.start();
deepStrictEqual(stopped.calls, [], 'container-process-2: do not load a manifest after shutdown');
deepStrictEqual(stopped.logs, [], 'container-lifecycle-4: no incident before preparation');

for (const stage of ['load', 'createService']) {
  for (const outcome of ['cancelled', 'failed', 'completed']) {
    const controller = new AbortController();
    const pending = deferred();
    const run = fixture({ signal: controller.signal, [stage]: () => pending.promise });
    const started = run.lifecycle.start();
    await settled();
    controller.abort();
    if (outcome === 'cancelled') pending.reject(stage === 'load' ? controller.signal.reason : PLANNER_CLOSED);
    else if (outcome === 'failed') pending.reject(new Error(stage));
    else if (stage === 'load') pending.resolve([]);
    else {
      const reading = deferred();
      const discovery = deferred();
      function readCache() {
        reading.resolve();
        return discovery.promise;
      }

      pending.resolve({
        ...run.service,
        plan: { baseline: { bundleId: 'baseline' } },
        bundles: {
          generation: 'current',
          encodings: ['identity'],
          async has() { await readCache(); return false; },
          get: readCache,
          modules: readCache,
        },
      });
      await Promise.race([reading.promise, started]);
      await settled();
      const state = await Promise.race([started, Promise.resolve('pending')]);
      discovery.resolve(null);
      strictEqual(state, 'pending', 'container-process-2: shutdown waits for cache discovery');
    }
    await started;
    const expected = stage === 'load' ? ['load'] : ['load', ['create', ['es.array.at']]];
    deepStrictEqual(run.calls, expected, `container-process-2: stop during ${ stage }`);
    if (outcome === 'failed') {
      const code = stage === 'load' ? 'manifest_invalid' : 'plan_failed';
      strictEqual(run.lifecycle.status().errorCode, code, 'container-lifecycle-3: shutdown preserves an unrelated failure');
      deepStrictEqual(run.logs.map(([name]) => name), [code], 'container-lifecycle-4: report the failure once');
      continue;
    }
    strictEqual(run.lifecycle.status().state, 'started', 'container-lifecycle-3: cancellation is not a preparation failure');
    deepStrictEqual(run.logs, [], 'container-lifecycle-4: no incident on cancellation');
  }
}

const retryLogs = [];
let readFailure = read;
const retrying = createLifecycle({
  retryManifestRead: true,
  load() { throw readFailure; },
  log(code, error) { retryLogs.push([code, error]); },
});
await retrying.start();
await retrying.start();
readFailure = Object.assign(new Error('read'), { syscall: 'read', code: 'EACCES' });
await retrying.start();
await retrying.start();
deepStrictEqual(retryLogs, [['manifest_unavailable', read], ['manifest_unavailable', readFailure]], 'container-lifecycle-4: log each new read failure once');

const loading = deferred();
const pending = fixture({ load: () => loading.promise });
pending.lifecycle.start();
deepStrictEqual(pending.lifecycle.status(), { state: 'started', baselineReady: false, fullyWarmed: false }, 'container-lifecycle-1 #6');
loading.resolve(['es.promise.all']);
await settled();
deepStrictEqual(pending.calls, ['load', ['create', ['es.promise.all']], 'start'], 'container-lifecycle-1 #7');
pending.ready.resolve();
pending.warmed.resolve({ built: [], failed: [] });
await settled();

const planning = deferred();
const asynchronous = fixture({ createService: () => planning.promise });
asynchronous.lifecycle.start();
await settled();
deepStrictEqual(
  asynchronous.lifecycle.status(),
  { state: 'started', baselineReady: false, fullyWarmed: false },
  'container-lifecycle-1 #8: a pending plan has not started the baseline',
);
deepStrictEqual(asynchronous.calls, ['load', ['create', ['es.array.at']]], 'container-lifecycle-1 #9');
planning.resolve(asynchronous.service);
await settled();
strictEqual(asynchronous.calls.at(-1), 'start', 'container-lifecycle-1 #10: a resolved plan starts the baseline');
asynchronous.ready.resolve();
asynchronous.warmed.resolve({ failed: [] });
await settled();
strictEqual(asynchronous.lifecycle.status().fullyWarmed, true, 'container-lifecycle-1 #11');

for (const source of ['shutdown', 'shutdown with withdrawal signal', 'withdrawal']) {
  const shutdown = new AbortController();
  const removal = new AbortController();
  let hasResumed = false;
  let receivedSignal;
  const paused = createLifecycle({
    signal: shutdown.signal,
    load: () => [],
    createService: () => ({
      start({ beforeBuckets, signal }) {
        receivedSignal = signal;
        async function warm() {
          await beforeBuckets();
          hasResumed = true;
          return { failed: [] };
        }
        return { ready: Promise.resolve(), warmed: warm() };
      },
    }),
  });
  await paused.prepareBaseline(source === 'shutdown' ? undefined : removal.signal);
  const rule = source === 'withdrawal' ? 'container-releases-5' : 'container-process-2';
  strictEqual(receivedSignal.aborted, false, `${ rule }: the queue is active before ${ source }`);
  if (source === 'withdrawal') removal.abort();
  else shutdown.abort();
  strictEqual(receivedSignal.aborted, true, `${ rule }: forward ${ source } to the bucket queue`);
  await settled();
  strictEqual(hasResumed, true, `${ rule }: ${ source } releases the parked warm-up`);
  await paused.start();
  deepStrictEqual(paused.status(), { state: 'ready', baselineReady: true, fullyWarmed: false }, `container-lifecycle-1 #12: ${ source } keeps the baseline available`);
}

const withdrawn = fixture();
const withdrawal = new AbortController();
const preparing = withdrawn.lifecycle.prepareBaseline(withdrawal.signal);
withdrawn.ready.resolve();
await preparing;
withdrawal.abort();
withdrawn.warmed.resolve({ failed: [] });
await withdrawn.lifecycle.start();
strictEqual(withdrawn.lifecycle.status().fullyWarmed, false, 'container-lifecycle-1: withdrawal interrupts warm-up');

const normal = fixture();
deepStrictEqual(normal.lifecycle.status(), { state: 'started', baselineReady: false, fullyWarmed: false }, 'container-lifecycle-1 #1');
strictEqual(normal.lifecycle.serveScript, undefined, 'container-lifecycle-2 #1');
strictEqual(normal.lifecycle.start(), normal.lifecycle.start(), 'container-lifecycle-1 #2');
await settled();
deepStrictEqual(normal.calls, ['load', ['create', ['es.array.at']], 'start'], 'container-lifecycle-1 #3');
normal.ready.resolve();
await settled();
deepStrictEqual(normal.lifecycle.status(), { state: 'ready', baselineReady: true, fullyWarmed: false }, 'container-lifecycle-1 #4');
strictEqual(normal.lifecycle.serveScript('request', 'response'), 'script', 'container-lifecycle-2 #2');
deepStrictEqual(normal.calls.at(-1), ['serve', 'request', 'response'], 'container-lifecycle-2 #3');
normal.warmed.resolve({ built: ['one'], failed: [] });
await settled();
deepStrictEqual(normal.lifecycle.status(), { state: 'ready', baselineReady: true, fullyWarmed: true }, 'container-lifecycle-1 #5');
deepStrictEqual(normal.logs, [], 'container-lifecycle-4 #1');

for (const [label, options, code] of [
  ['container-lifecycle-3: unexpected planner closure', { createService() { throw PLANNER_CLOSED; } }, 'plan_failed'],
  ['container-lifecycle-3 #1', { load() { throw new Error('manifest path'); } }, 'manifest_invalid'],
  ['container-lifecycle-3 #2', { load: () => Promise.reject(new Error('invalid JSON')) }, 'manifest_invalid'],
  ['container-lifecycle-3 #3', { createService() { throw new Error('plan'); } }, 'plan_failed'],
  ['container-lifecycle-3 #4', { createService() { return { start() { throw new Error('baseline'); } }; } }, 'baseline_build_failed'],
  ['container-lifecycle-3 #10', { createService: () => Promise.reject(new Error('worker plan')) }, 'plan_failed'],
]) {
  const failure = fixture(options);
  failure.lifecycle.start();
  await settled();
  deepStrictEqual(failure.lifecycle.status(), { state: 'error', baselineReady: false, fullyWarmed: false, errorCode: code }, label);
  strictEqual(failure.lifecycle.serveScript, undefined, 'container-lifecycle-2 #4');
  failure.lifecycle.start();
  await settled();
  strictEqual(failure.calls.filter(call => call === 'load').length, 1, 'container-lifecycle-1: do not reload after a failed start');
  strictEqual(failure.logs.length, 1, 'container-lifecycle-4 #3');
  strictEqual(failure.logs[0][0], code, 'container-lifecycle-4 #4');
}

const baseline = fixture();
baseline.lifecycle.start();
await settled();
const failureReason = new Error('baseline unavailable');
baseline.ready.reject(failureReason);
baseline.warmed.reject(new Error('baseline unavailable'));
await settled();
deepStrictEqual(baseline.lifecycle.status(), { state: 'error', baselineReady: false, fullyWarmed: false, errorCode: 'baseline_build_failed' }, 'container-lifecycle-3 #5');
strictEqual(baseline.logs.length, 1, 'container-lifecycle-4 #5');
strictEqual(baseline.logs[0][1], failureReason, 'container-lifecycle-4: report the original baseline failure');

const buckets = fixture();
buckets.lifecycle.start();
await settled();
buckets.ready.resolve();
await settled();
buckets.warmed.resolve({ built: ['ok'], failed: ['bad', 'worse'] });
await settled();
deepStrictEqual(buckets.lifecycle.status(), { state: 'error', baselineReady: true, fullyWarmed: false, errorCode: 'bundle_build_failed' }, 'container-lifecycle-3 #6');
strictEqual(buckets.lifecycle.serveScript('request'), 'script', 'container-lifecycle-2 #5');
deepStrictEqual(buckets.logs, [['bundle_build_failed', ['bad', 'worse']]], 'container-lifecycle-4 #6');
buckets.lifecycle.start();
buckets.lifecycle.serveScript('again');
strictEqual(buckets.logs.length, 1, 'container-lifecycle-4 #7');

const incidents = [];
let failedId;
const degraded = createLifecycle({
  load: () => ['es.array.at'],
  createService(scope, onBucketFailure) {
    const { service, bundles } = createRuntime({
      scope,
      targets: { ie: '11', chrome: '100' },
      warn: message => incidents.push(['warning', message]),
    }, { onBucketFailure });
    const { put } = bundles;
    bundles.put = async (id, bundle) => {
      if (id === service.plan.baseline.bundleId) return put(id, bundle);
      failedId = id;
      throw new Error('fixture compression failed');
    };
    return service;
  },
  log(...args) { incidents.push(args); },
});
await degraded.start();
strictEqual(degraded.status().errorCode, 'bundle_build_failed', 'container-lifecycle-3: a bucket failed after readiness');
deepStrictEqual(
  incidents,
  [['bundle_build_failed', [`${ failedId } (fixture compression failed)`]]],
  'container-lifecycle-4: report a bucket once with its ID and cause',
);

const final = fixture();
final.lifecycle.start();
await settled();
final.warmed.reject(new Error('prune failed'));
await settled();
final.ready.resolve();
await settled();
deepStrictEqual(final.lifecycle.status(), { state: 'error', baselineReady: true, fullyWarmed: false, errorCode: 'bundle_build_failed' }, 'container-lifecycle-3 #7');
strictEqual(final.logs[0][1].message, 'prune failed', 'container-lifecycle-4 #8');

const originalStderrWrite = process.stderr.write;
const fallbackLogs = [];
process.stderr.write = function (message) {
  fallbackLogs.push(message);
  return true;
};
try {
  const loggerError = new Error('logging unavailable');
  const failure = createLifecycle({
    load() { throw new Error('manifest path'); },
    createService() { throw new Error('should not create'); },
    log() { throw loggerError; },
  });
  const started = failure.start();
  await doesNotReject(started, 'container-lifecycle-4 #9');
  deepStrictEqual(failure.status(), { state: 'error', baselineReady: false, fullyWarmed: false, errorCode: 'manifest_invalid' }, 'container-lifecycle-3 #8');
  strictEqual(failure.start(), started, 'container-lifecycle-1: repeated starts return the same promise');
  strictEqual(fallbackLogs.length, 1, 'container-lifecycle-4 #11');
  strictEqual(fallbackLogs[0].includes('logging unavailable'), true, 'container-lifecycle-4 #12');
  strictEqual(fallbackLogs[0].includes('manifest_invalid'), true, 'container-lifecycle-4 #13');
  strictEqual(fallbackLogs[0].includes('manifest path'), true, 'container-lifecycle-4 #14');

  process.stderr.write = function () { throw new Error('stderr unavailable'); };
  const noOutput = createLifecycle({
    load() { throw new Error('invalid manifest'); },
    createService() { throw new Error('should not create'); },
    log() { throw loggerError; },
  });
  await doesNotReject(noOutput.start(), 'container-lifecycle-4 #15');
  deepStrictEqual(noOutput.status(), { state: 'error', baselineReady: false, fullyWarmed: false, errorCode: 'manifest_invalid' }, 'container-lifecycle-3 #9');
} finally {
  process.stderr.write = originalStderrWrite;
}
