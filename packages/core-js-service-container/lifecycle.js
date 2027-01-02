import { aborted } from 'node:util';
import { PLANNER_CLOSED } from './release-planner.js';
import report from './report.js';

function isCancellation(error, signal) {
  return signal?.aborted && (error === signal.reason || error?.name === 'AbortError' || error === PLANNER_CLOSED);
}

function readFailureKey(error) {
  const errors = error instanceof AggregateError ? error.errors : [error];
  if (!errors.length || errors.some(item => typeof item?.syscall !== 'string')) return;
  return JSON.stringify(errors.map(({ code, syscall, path, message }) => [code, syscall, path, message]));
}

async function observe(promise) {
  try {
    return { result: await promise };
  } catch (error) {
    return { error };
  }
}

export default function createLifecycle({ load, createService, log, retryManifestRead = false, signal: shutdownSignal }) {
  const bucketFailures = [];
  let prepared;
  let started;
  let serveScript;
  let fullyWarmed = false;
  let errorCode;
  let lastReadFailure;

  function fail(code, detail) {
    errorCode = code;
    report(() => log(code, detail), `service container ${ code }`, detail);
  }

  // Only false allows the next scan to retry a manifest read.
  function prepareBaseline(withdrawalSignal) {
    prepared ??= (async () => {
      const result = await prepare(withdrawalSignal);
      if (result === false) prepared = undefined;
      return result;
    })();
    return prepared;
  }

  async function prepare(withdrawalSignal) {
    if (shutdownSignal?.aborted || withdrawalSignal?.aborted) return;
    let modules;
    try {
      modules = await load();
    } catch (error) {
      if (isCancellation(error, shutdownSignal) || isCancellation(error, withdrawalSignal)) return;
      const failure = retryManifestRead ? readFailureKey(error) : undefined;
      if (failure !== undefined) {
        if (failure !== lastReadFailure) fail('manifest_unavailable', error);
        lastReadFailure = failure;
        return false;
      }
      fail('manifest_invalid', error);
      return;
    }

    const signal = shutdownSignal && withdrawalSignal
      ? AbortSignal.any([shutdownSignal, withdrawalSignal])
      : shutdownSignal ?? withdrawalSignal;
    if (signal?.aborted) return;
    lastReadFailure = undefined;
    errorCode = undefined;

    let service;
    try {
      service = await createService(modules, (id, error) => {
        bucketFailures.push(`${ id } (${ error?.message ?? error })`);
      });
      if (signal?.aborted) {
        // Construction already started reading the cache. Finish before handing it to a replacement.
        await service.bundles.has(service.plan.baseline.bundleId);
        return;
      }
    } catch (error) {
      if (!isCancellation(error, signal)) fail('plan_failed', error);
      return;
    }

    let warmOutcome;
    const buckets = Promise.withResolvers();

    function beforeBuckets() {
      if (!signal) return buckets.promise;
      return Promise.race([buckets.promise, aborted(signal, buckets.resolve)]);
    }

    try {
      const { ready, warmed } = service.start({ signal, beforeBuckets });
      // Warm-up can reject before the baseline settles.
      warmOutcome = observe(warmed);
      await ready;
    } catch (error) {
      fail('baseline_build_failed', error);
      return;
    }

    serveScript = (...args) => service.serveScript(...args);
    return { startBuckets: buckets.resolve, warmOutcome, signal };
  }

  async function completeWarmup() {
    const baseline = await prepareBaseline();
    if (baseline === false) started = undefined;
    if (!baseline) return baseline;

    baseline.startBuckets();
    const outcome = await baseline.warmOutcome;
    if ('error' in outcome) {
      fail('bundle_build_failed', outcome.error);
    } else if (outcome.result.failed.length) {
      fail('bundle_build_failed', bucketFailures.length ? bucketFailures : outcome.result.failed);
    } else if (!baseline.signal?.aborted) {
      fullyWarmed = true;
    }
  }

  return {
    status() {
      const baselineReady = serveScript !== undefined;
      return {
        state: errorCode !== undefined ? 'error' : baselineReady ? 'ready' : 'started',
        baselineReady,
        fullyWarmed,
        ...errorCode === undefined ? {} : { errorCode },
      };
    },
    prepareBaseline,
    start() { return started ??= completeWarmup(); },
    get serveScript() {
      return serveScript;
    },
  };
}
