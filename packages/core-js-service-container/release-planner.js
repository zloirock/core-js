import { Worker } from 'node:worker_threads';

export const PLANNER_CLOSED = new Error('Release planner is closed');

export default function createReleasePlanner(entry = new URL('./plan-worker.js', import.meta.url)) {
  let worker;
  let pending;
  let closed = false;

  function launch() {
    const thread = new Worker(entry);

    function disconnected(error) {
      // A crashed worker can emit exit after its replacement has started.
      if (worker !== thread) return;
      worker = undefined;
      pending?.reject(error);
    }

    thread.on('message', result => {
      if (worker === thread) pending?.resolve(result);
    });
    thread.on('messageerror', error => {
      if (worker === thread) pending?.reject(error);
    });
    thread.on('error', disconnected);
    thread.once('exit', code => disconnected(new Error(`Release planner exited with code ${ code }`)));
    return thread;
  }

  return {
    async plan(config, warn) {
      if (closed) throw PLANNER_CLOSED;
      if (pending) throw new Error('Release planner already has a pending plan');
      worker ??= launch();
      pending = Promise.withResolvers();
      try {
        worker.postMessage(config, []);
        const result = await pending.promise;
        for (const [condition, message] of result.warnings) warn(condition, message);
        if ('error' in result) throw result.error;
        return result.plan;
      } finally {
        pending = undefined;
      }
    },

    async close() {
      closed = true;
      const thread = worker;
      worker = undefined;
      pending?.reject(PLANNER_CLOSED);
      await thread?.terminate();
    },
  };
}
