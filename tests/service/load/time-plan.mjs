import { isMainThread, parentPort } from 'node:worker_threads';

// The production planner handles a message synchronously, including posting the plan back.
// The microtask runs after all listeners, without changing the worker or its messages.
if (!isMainThread && process.argv[1].endsWith('/plan-worker.js')) {
  parentPort.on('message', () => {
    const start = performance.now();
    queueMicrotask(() => console.log('load-plan-ms', performance.now() - start));
  });
}
