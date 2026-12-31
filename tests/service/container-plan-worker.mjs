import { deepStrictEqual, notStrictEqual, ok, rejects, strictEqual, throws } from 'node:assert/strict';
import { once } from 'node:events';
import { promisify } from 'node:util';
import { gzip as compress } from 'node:zlib';
import createService from '@core-js/service';
import { createServiceWithPlanner } from '@core-js/service/container';
import createReleasePlanner, { PLANNER_CLOSED } from '../../packages/core-js-service-container/release-planner.js';

const { mkdtemp, rm } = fs.promises;
const { join } = path;
const { tmpdir } = os;

async function within(promise, label = 'plan') {
  // Worker exit can leave no other handle keeping the test process alive.
  let timer;
  const timeout = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`release planner timed out: ${ label }`)), 10000);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

const planner = createReleasePlanner();
const directory = await mkdtemp(join(tmpdir(), 'core-js-service-planner-'));
const launched = once(process, 'worker');
let exited;
try {
  const rejected = { scope: ['not.a.module'], targets: { node: '22' } };
  const expected = [];
  const warnings = [];
  throws(() => createService({ ...rejected, warn: message => expected.push(message) }), TypeError, 'container-plan-worker-1: reject the same invalid plan on the main thread');
  const invalid = createServiceWithPlanner({ ...rejected, warn: message => warnings.push(message) }, planner.plan);
  await rejects(() => within(invalid), { name: 'TypeError', message: /not\.a\.module/ }, 'container-plan-worker-2 #9: the real worker reports a rejected plan');
  ok(expected.length, 'container-plan-worker-1: the rejected plan produces warnings');
  deepStrictEqual(warnings, expected, 'container-plan-worker-1: forward warnings from a rejected plan');
  const [worker] = await within(launched, 'worker launch');
  exited = once(worker, 'exit');
  // Observe a crash immediately, even if a failed plan sends us straight to cleanup.
  Promise.allSettled([exited]);
  // The worker itself warns about targets without a browser.
  for (const [scope, targets] of [
    [['es.array.at'], { node: '22' }],
    [['es.object.group-by'], { chrome: '120', electron: '22', node: '22' }],
    [['es.array.at'], { chrome: '90', ie: '11', node: '22' }],
    [['es.array.at', 'es.object.group-by'], { chrome: '90', ie: '11', node: '22' }],
  ]) {
    const options = { scope, targets, ignoreBrowserslistConfig: true };
    const synchronousWarnings = [];
    const workerWarnings = [];
    const synchronous = createService({ ...options, warn: warning => synchronousWarnings.push(warning) });
    const versioned = await within(createServiceWithPlanner({
      ...options,
      warn: warning => workerWarnings.push(warning),
    }, planner.plan));
    deepStrictEqual(versioned.plan, synchronous.plan, 'container-plan-worker-1 #1: identical identities and engine index');
    ok(synchronousWarnings.length, 'container-plan-worker-1 #2: fixture produces a planning warning');
    deepStrictEqual(workerWarnings, synchronousWarnings, 'container-plan-worker-1 #3: preserve planning warnings');
  }

  notStrictEqual(worker.threadId, -1, 'container-plan-worker-2: the worker stays available after a rejected plan');

  class GzipOptions {
    strategy = 0;
    level = 9;
  }
  const options = { scope: ['es.array.at'], targets: { ie: '11' }, directory };
  const dictionary = Buffer.from([0, 17, 42, 255]).subarray(1, 3);
  for (const gzip of [new GzipOptions(), { dictionary }]) {
    const serviceOptions = { ...options, compression: { gzip } };
    const direct = createService(serviceOptions);
    const first = direct.start();
    strictEqual(await first.ready, true, 'warm-1 #1: build the baseline with these settings');
    await first.warmed;
    const delegated = await within(createServiceWithPlanner({ ...serviceOptions, maxParallelBuilds: 1 }, planner.plan));
    deepStrictEqual(delegated.plan, direct.plan, 'warm-3: the build limit does not affect the plan');
    strictEqual(delegated.plan.generation, direct.plan.generation, 'buckets-4 #13: worker preserves compression settings');
    const second = delegated.start();
    strictEqual(await second.ready, false, 'warm-2: reuse the baseline across planners');
    await second.warmed;
  }

  const settings = { level: 0 };
  const direct = createService({ ...options, compression: { identity: true, gzip: settings } });
  settings.level = 9;
  const id = direct.plan.baseline.bundleId;
  await direct.start().warmed;
  const script = await direct.bundles.get(id, 'identity');
  const gzipBytes = promisify(compress);
  strictEqual(Buffer.compare(await direct.bundles.get(id, 'gzip'), await gzipBytes(script, { level: 0 })), 0, 'configure-4 #12');

  const gzipPrototype = {
    get level() { return settings.level; },
    toJSON() { return { level: this.level }; },
  };
  const delegated = await within(createServiceWithPlanner({
    ...options,
    compression: { identity: true, gzip: Object.create(gzipPrototype) },
  }, planner.plan));
  const plain = createService({ ...options, directory: null, compression: { identity: true, gzip: { level: 9 } } });
  strictEqual(delegated.plan.generation, plain.plan.generation, 'buckets-4 #16: hash inherited compressor options');
  notStrictEqual(delegated.plan.generation, direct.plan.generation, 'buckets-4 #17: changing the level starts a generation');
  await delegated.start().warmed;
  strictEqual(Buffer.compare(await delegated.bundles.get(id, 'gzip'), await gzipBytes(script, { level: 9 })), 0, 'configure-4 #13');
} finally {
  await planner.close();
  try {
    await rm(directory, { recursive: true, force: true });
  } catch (error) {
    console.warn(`could not remove ${ directory }: ${ error.message }`);
  }
}

await within(exited, 'container-plan-worker-2: the worker exits on close');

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
  await rejects(() => within(faulty.plan('reject', warn)), /plan rejected/, 'container-plan-worker-2 #1');
  strictEqual(await within(faulty.plan('read', warn)), first, 'container-plan-worker-2 #2: a rejected plan leaves the worker usable');
  await rejects(() => within(faulty.plan('crash', warn), 'worker crash'), /planning worker crashed/, 'container-plan-worker-2 #3');
  const replacement = await within(faulty.plan('read', warn));
  notStrictEqual(replacement, first, 'container-plan-worker-2 #4: replace a crashed worker');
  await rejects(() => within(faulty.plan('exit', warn), 'worker exit'), /exited with code 0/, 'container-plan-worker-2 #5');
  notStrictEqual(await within(faulty.plan('read', warn)), replacement, 'container-plan-worker-2 #6: recover from exit without a reply');
  const cancelled = rejects(() => within(faulty.plan('wait', warn), 'shutdown'), error => error === PLANNER_CLOSED, 'container-plan-worker-2 #7: shutdown settles pending work');
  await Promise.all([faulty.close(), cancelled]);
  await rejects(() => within(faulty.plan('read', warn)), error => error === PLANNER_CLOSED, 'container-plan-worker-2 #8: shutdown prevents a new worker');
} finally {
  await faulty.close();
}
