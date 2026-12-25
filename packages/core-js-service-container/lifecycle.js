import { aborted } from 'node:util';
import report from './report.js';

async function observe(promise) {
  try {
    return { result: await promise };
  } catch (error) {
    return { error };
  }
}

export default function createLifecycle({ load, createService, log, retryManifestRead = false, signal: shutdownSignal }) {
  let prepared;
  let started;
  let serveScript;
  let fullyWarmed = false;
  let errorCode;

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
    const signal = shutdownSignal && withdrawalSignal
      ? AbortSignal.any([shutdownSignal, withdrawalSignal])
      : shutdownSignal ?? withdrawalSignal;
    let modules;
    try {
      modules = await load();
    } catch (error) {
      if (retryManifestRead && typeof error?.syscall === 'string') {
        if (errorCode !== 'manifest_unavailable') fail('manifest_unavailable', error);
        return false;
      }
      fail('manifest_invalid', error);
      return;
    }

    if (signal?.aborted) return;
    errorCode = undefined;

    let service;
    try {
      service = await createService(modules);
      if (signal?.aborted) {
        // Construction already started reading the cache. Finish before handing it to a replacement.
        await service.bundles.has(service.plan.baseline.bundleId);
        return;
      }
    } catch (error) {
      fail('plan_failed', error);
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
      fail('bundle_build_failed', outcome.result.failed);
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
