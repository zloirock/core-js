import { Worker } from 'node:worker_threads';

const WORKER = new URL('./global-leg-worker.mjs', import.meta.url);
const SHARED_WORKER = new URL('./stripped-worker.mjs', import.meta.url);
const EVALUATION_TIMEOUT = 30000;

// The exit and error listeners settle the evaluation even when termination rejects.
function terminateWorker(worker) {
  // eslint-disable-next-line promise/prefer-await-to-then, no-empty-function -- termination is requested from synchronous timeout and close paths
  worker.terminate().catch(() => {});
}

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
function spawn(file, { timeout = EVALUATION_TIMEOUT, ...options }) {
  return new Promise(resolve => {
    const worker = new Worker(WORKER, { workerData: { file, ...options }, execArgv: [] });
    let result = null;
    let terminating = false;
    let failed = false;
    function terminate() {
      terminating = true;
      terminateWorker(worker);
    }
    let guard = setTimeout(() => {
      result = 'WORKER-CRASH|timed out before result';
      terminate();
    }, timeout);
    guard.unref();
    worker.once('message', key => {
      if (terminating) return;
      clearTimeout(guard);
      result = key;
      // grace window: a snippet that left a live handle (a timer, an open port) keeps the
      // thread alive past its natural wind-down - fall back to forcible teardown then.
      // A forced exit can retain this result; any earlier exception still takes precedence.
      guard = setTimeout(terminate, 2000);
      guard.unref();
    });
    worker.once('error', error => {
      failed = true;
      result = `WORKER-CRASH|${ String(error?.message ?? error) }`;
      clearTimeout(guard);
      terminate();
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

let hostModules;

// The internal modules behind the lazy host globals of a worker realm - what a full strip loads -
// or null on a host that does not list its modules. One worker per process finds them
export function lazyHostModules() {
  return hostModules ??= (async () => {
    const { result } = await spawn(undefined, {});
    return result && !result.startsWith('WORKER-CRASH|') ? result.split('\n') : null;
  })();
}

// A strip first loads every lazy host global, while the natives their loaders need are still in
// place, and that is half of a small evaluation. So the first attempt leaves them unloaded, and
// its worker reports a module that reached one afterwards. That one, like any attempt that
// crashed, runs again the full way, and only this second result counts
async function launch(file, options) {
  const lazy = options.strip === false ? null : await lazyHostModules();
  if (lazy) {
    const attempt = await spawn(file, { ...options, lazyHost: lazy });
    if (!attempt.result.startsWith('WORKER-CRASH|')) return attempt;
  }
  return spawn(file, options);
}

export async function runInWorker(file, options = {}) {
  const { result } = await (wrapper ? wrapper(file, options, launch) : launch(file, options));
  return result;
}

// A shard reuses one full and one stripped module realm. Keep the deadline in the
// caller so even a blocked event loop or a stalled module loader can be discarded.
export function createSharedRealm(strip) {
  const pending = new Map();
  let nextId = 0;
  let worker;
  function detach(thread, reason) {
    if (thread !== worker) return;
    worker = null;
    for (const settle of pending.values()) settle(`WORKER-CRASH|${ String(reason) }`);
  }
  function run(file, { nativeAlias = false, timeout = EVALUATION_TIMEOUT } = {}) {
    if (!worker) {
      const stripUrl = new URL('./strip-builtins.mjs', import.meta.url);
      const thread = new Worker(SHARED_WORKER, { execArgv: strip ? ['--import', stripUrl.href] : [] });
      worker = thread;
      thread.on('message', ({ id, key }) => pending.get(id)?.(key));
      thread.on('error', error => detach(thread, error?.message ?? error));
      thread.once('exit', code => detach(thread, `exit code ${ code } before result`));
    }
    const thread = worker;
    const id = nextId++;
    return new Promise(resolve => {
      const guard = setTimeout(() => {
        detach(thread, 'timed out before result');
        terminateWorker(thread);
      }, timeout);
      thread.ref();
      pending.set(id, key => {
        clearTimeout(guard);
        pending.delete(id);
        if (!pending.size) thread.unref();
        resolve(key);
      });
      // eslint-disable-next-line unicorn/require-post-message-target-origin -- Worker uses a transfer list
      thread.postMessage({ id, file, nativeAlias });
    });
  }
  function close() {
    if (!worker) return;
    const thread = worker;
    const busy = pending.size > 0;
    detach(thread, 'realm closed');
    if (busy) {
      terminateWorker(thread);
    } else {
      // eslint-disable-next-line unicorn/require-post-message-target-origin -- Worker uses a transfer list
      thread.postMessage(null);
      const guard = setTimeout(() => terminateWorker(thread), 2000);
      guard.unref();
      thread.once('exit', () => clearTimeout(guard));
    }
  }
  return { run, close };
}
