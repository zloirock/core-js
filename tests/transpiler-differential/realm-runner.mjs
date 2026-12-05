import { Worker } from 'node:worker_threads';

const WORKER = new URL('./global-leg-worker.mjs', import.meta.url);

let wrapper = null;

// One consumer may route its runs through a wrapper: `wrapper(file, options, launch)` resolves to
// what `launch` resolves to. Everyone else keeps a live evaluation per call
export function wrapRealmRuns(next) {
  wrapper = next;
}

// run an already-written module file in a fresh stripped worker realm; `result` is its runtimeKey.
// a worker-level crash (strip canary, loader failure) or a silent exit yields a sentinel that
// can never equal a native reference, so it surfaces as a loud failure instead of a skip.
// `natural` is true only for a result the worker posted before ending on its own
function launch(file, options) {
  return new Promise(resolve => {
    const worker = new Worker(WORKER, { workerData: { file, ...options }, execArgv: [] });
    let result = null;
    let guard;
    let terminating = false;
    let failed = false;
    worker.once('message', key => {
      result ??= key;
      // grace window: a snippet that left a live handle (a timer, an open port) keeps the
      // thread alive past its natural wind-down - fall back to forcible teardown then.
      // A forced exit can retain this result; any earlier exception still takes precedence.
      guard = setTimeout(() => {
        terminating = true;
        // eslint-disable-next-line promise/prefer-await-to-then, no-empty-function -- fire-and-forget fallback teardown
        worker.terminate().catch(() => {});
      }, 2000);
      guard.unref();
    });
    worker.once('error', error => {
      failed = true;
      result = `WORKER-CRASH|${ error?.message ?? error }`;
      // Shut down on an uncaught error even if the worker has already posted a result.
      // eslint-disable-next-line promise/prefer-await-to-then, promise/no-promise-in-callback, no-empty-function -- fire-and-forget teardown of a dead worker
      worker.terminate().catch(() => {});
    });
    // resolve on EXIT, not on message: the worker closes its own port after posting and the
    // thread ends NATURALLY - no `terminate()` on the happy path, and no overlap between one
    // worker's teardown and the next one's spawn (both belong to the forcible-disposal race
    // class behind the Windows ACCESS_VIOLATION crashes at this spawn volume)
    worker.once('exit', code => {
      clearTimeout(guard);
      if (code && !(terminating && code === 1) && !result?.startsWith('WORKER-CRASH|')) {
        resolve({ result: `WORKER-CRASH|exit code ${ code }`, natural: false });
      } else resolve({ result: result ?? 'WORKER-CRASH|exited without result', natural: result !== null && !failed && !terminating && !code });
    });
  });
}

export async function runInWorker(file, options = {}) {
  const { result } = await (wrapper ? wrapper(file, options, launch) : launch(file, options));
  return result;
}
