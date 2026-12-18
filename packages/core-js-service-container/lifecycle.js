import { aborted } from 'node:util';
import report from './report.js';

async function observe(promise) {
  try {
    return { result: await promise };
  } catch (error) {
    return { error };
  }
}

export default function createLifecycle({ load, createService, log, retryManifestRead = false, signal }) {
  let prepared;
  let started;
  let serveScript;
  let fullyWarmed = false;
  let errorCode;

  function fail(code, detail) {
    errorCode = code;
    report(() => log(code, detail), `service container ${ code }`, detail);
  }

  // Resolve with the bucket controls on success, false to retry the manifest
  // on a later scan, or undefined on terminal failure or if shutdown prevents service.start().
  function prepareBaseline() {
    prepared ??= (async () => {
      const result = await prepare();
      if (result === false) prepared = undefined;
      return result;
    })();
    return prepared;
  }

  async function prepare() {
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
    } catch (error) {
      fail('plan_failed', error);
      return;
    }

    if (signal?.aborted) return;

    let warmOutcome;
    const buckets = Promise.withResolvers();
    try {
      const { ready, warmed } = service.start({
        signal,
        // A withdrawn release may never reach its bucket phase. Keep the shutdown listener weak.
        beforeBuckets: () => signal ? Promise.race([buckets.promise, aborted(signal, buckets.resolve)]) : buckets.promise,
      });
      // Warm-up can reject before the baseline settles.
      warmOutcome = observe(warmed);
      await ready;
    } catch (error) {
      fail('baseline_build_failed', error);
      return;
    }

    serveScript = (...args) => service.serveScript(...args);
    return { startBuckets: buckets.resolve, warmOutcome };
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
    } else if (!signal?.aborted) {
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
