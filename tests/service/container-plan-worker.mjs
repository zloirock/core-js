import { deepStrictEqual, notStrictEqual, ok, rejects, strictEqual } from 'node:assert/strict';
import createService from '@core-js/service';
import { createServiceWithPlanner } from '@core-js/service/container';
import createReleasePlanner, { PLANNER_CLOSED } from '../../packages/core-js-service-container/release-planner.js';

function within(promise) {
  const timeout = new Promise((resolve, reject) => {
    AbortSignal.timeout(10000).addEventListener('abort',
      () => reject(new Error('release planner test timed out')), { once: true });
  });
  return Promise.race([promise, timeout]);
}

const planner = createReleasePlanner();
try {
  for (const scope of [['es.array.at'], ['es.array.at', 'es.object.group-by']]) {
    const options = { scope, targets: { chrome: '90', ie: '11', node: '22' }, ignoreBrowserslistConfig: true };
    const synchronousWarnings = [];
    const workerWarnings = [];
    const synchronous = createService({ ...options, warn: warning => synchronousWarnings.push(warning) });
    const versioned = await within(createServiceWithPlanner({
      ...options, warn: warning => workerWarnings.push(warning),
    }, planner.plan));
    deepStrictEqual(versioned.plan, synchronous.plan, 'container-plan-worker-1 #1: identical identities and engine index');
    ok(synchronousWarnings.length, 'container-plan-worker-1 #2: fixture produces a planning warning');
    deepStrictEqual(workerWarnings, synchronousWarnings, 'container-plan-worker-1 #3: preserve planning warnings');
  }
} finally {
  await planner.close();
}

const faultEntry = new URL(`data:text/javascript,${ encodeURIComponent(`
  import { parentPort, threadId } from 'node:worker_threads';
  parentPort.on('message', command => {
    if (command === 'crash') throw new Error('planning worker crashed');
    if (command === 'exit') process.exit(0);
    if (command === 'reject') parentPort.postMessage({ error: new Error('plan rejected'), warnings: [] });
    else if (command !== 'wait') parentPort.postMessage({ plan: threadId, warnings: [] });
  });
`) }`);
const faulty = createReleasePlanner(faultEntry);
function warn() { /* the fault fixture emits no warnings */ }
try {
  const first = await within(faulty.plan('read', warn));
  strictEqual(await within(faulty.plan('read', warn)), first, 'container-plan-worker-1 #4: reuse the worker');
  await rejects(within(faulty.plan('reject', warn)), /plan rejected/, 'container-plan-worker-2 #1');
  strictEqual(await within(faulty.plan('read', warn)), first, 'container-plan-worker-2 #2: a rejected plan leaves the worker usable');
  await rejects(within(faulty.plan('crash', warn)), /planning worker crashed/, 'container-plan-worker-2 #3');
  const replacement = await within(faulty.plan('read', warn));
  notStrictEqual(replacement, first, 'container-plan-worker-2 #4: replace a crashed worker');
  await rejects(within(faulty.plan('exit', warn)), /exited with code 0/, 'container-plan-worker-2 #5');
  notStrictEqual(await within(faulty.plan('read', warn)), replacement, 'container-plan-worker-2 #6: recover from exit without a reply');
  const cancelled = rejects(within(faulty.plan('wait', warn)), error => error === PLANNER_CLOSED,
    'container-plan-worker-2 #7: shutdown settles the pending plan');
  await faulty.close();
  await cancelled;
  await rejects(within(faulty.plan('read', warn)), error => error === PLANNER_CLOSED,
    'container-plan-worker-2 #8: shutdown prevents a new worker');
} finally {
  await faulty.close();
}
