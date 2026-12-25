import { deepStrictEqual, ok, rejects, strictEqual } from 'node:assert/strict';
import createWarm, { CONCURRENCY, concurrencyFor } from '../../packages/core-js-service/internals/application/warm.js';
import createRuntime from '../../packages/core-js-service/service.js';

const { availableParallelism } = os;

const plan = {
  baseline: { bundleId: 'baseline', modules: ['es.a', 'es.b'], targets: null },
  byEngine: new Map(),
  buckets: [
    { bundleId: 'rare', modules: ['es.a'], targets: { ie: '11' }, share: 0.5 },
    { bundleId: 'busy', modules: [], targets: { chrome: '143' }, share: 80 },
    { bundleId: 'middling', modules: ['es.b'], targets: { safari: '15' }, share: 12 },
    // the same bundle two buckets over: one build, not two
    { bundleId: 'busy', modules: [], targets: { edge: '143' }, share: 3 },
  ],
};

function fake({ fails = [], concurrency = 1, maxParallelBuilds } = {}) {
  const store = new Map();
  const order = [];
  const reported = [];
  let inFlight = 0;
  let peak = 0;

  const warm = createWarm(plan, {
    maxParallelBuilds,
    ...concurrency === null ? null : { concurrency },
    warn(condition, message) { reported.push([condition, message]); return true; },
    bundles: {
      async has(bundleId) { return store.has(bundleId); },
      async put(bundleId, bundle) { store.set(bundleId, bundle); },
    },
    async build({ modules, targets }) {
      inFlight++;
      peak = Math.max(peak, inFlight);
      await Promise.resolve();
      inFlight--;
      order.push(JSON.stringify(targets));
      if (fails.includes(JSON.stringify(targets))) throw new Error('rolldown said no');
      return `built ${ modules.join(',') }`;
    },
  });

  return { warm, store, order, reported, peak: () => peak };
}

// the baseline is built first and on its own - requests wait for it, and for nothing else. a
// failure here is a startup failure: the baseline is what every unrecognized visitor gets, and what
// every miss falls back to
const first = fake();

strictEqual(await first.warm.baseline(), true, 'warm-1 #1');
deepStrictEqual(first.order, ['null'], 'warm-1 #2');
deepStrictEqual(first.store.get('baseline'), { modules: ['es.a', 'es.b'], script: 'built es.a,es.b' }, 'warm-1 #3');
await rejects(fake({ fails: ['null'] }).warm.baseline(), /rolldown said no/, 'warm-1 #4');

// then by descending share of traffic, and the order matters: most of it sits in a handful of
// buckets
const queued = fake();

await queued.warm.baseline();

const { built, failed } = await queued.warm.buckets();

deepStrictEqual(queued.order, ['null', '{"chrome":"143"}', '{"safari":"15"}', '{"ie":"11"}'], 'warm-1 #11');
// the identifier is the hash of the input, so the second bucket naming the same bundle is already
// there and is not built again. that is what makes locks unnecessary
deepStrictEqual(built, ['busy', 'middling', 'rare'], 'warm-2 #1');
deepStrictEqual(failed, [], 'warm-1 #12');

// one bucket failing does not stop the warm-up: the baseline is there, so those visitors get
// extra weight and a working page. reported per bundle, so a systematic failure is not hidden
// behind the first one
const broken = fake({ fails: ['{"safari":"15"}', '{"ie":"11"}'] });

await broken.warm.baseline();

const outcome = await broken.warm.buckets();

deepStrictEqual(outcome.built, ['busy'], 'warm-1 #13');
deepStrictEqual(outcome.failed.toSorted(), ['middling', 'rare'], 'warm-1 #14');
deepStrictEqual(broken.reported.map(([condition]) => condition), ['warm:failed:middling', 'warm:failed:rare'], 'warm-1 #15');
ok(broken.reported.every(([, message]) => message.includes('rolldown said no')), 'bucket warnings include the builder error');

// as many at a time as it was told, and no more
const parallel = fake({ concurrency: 2 });

await parallel.warm.baseline();
await parallel.warm.buckets();
strictEqual(parallel.peak(), 2, 'warm-3 #9: use both workers and respect the configured limit');

// and told nothing, it takes the machine's own number - half of what the process may use, never
// zero, whatever machine that is. a zero would build nothing and report nothing: `Promise.all` over
// no workers resolves at once, and the warm-up would call the plan done with the store empty
strictEqual(concurrencyFor(1), 1, 'warm-3 #1');
strictEqual(concurrencyFor(2), 1, 'warm-3 #2');
strictEqual(concurrencyFor(3), 1, 'warm-3 #8');
strictEqual(concurrencyFor(8), 4, 'warm-3 #3');
strictEqual(concurrencyFor(64), 32, 'warm-3 #4');
strictEqual(CONCURRENCY, concurrencyFor(availableParallelism()), 'warm-3 #5: half the available CPUs');

const byDefault = fake({ concurrency: null });

await byDefault.warm.baseline();

const drained = await byDefault.warm.buckets();

// as a set: the fixture names one bundle from two buckets, which a real plan cannot do - it keys
// them by that very identifier - and with workers in flight neither sees the other's `put` in time
deepStrictEqual([...new Set(drained.built)].toSorted(), ['busy', 'middling', 'rare'], 'warm-3 #6');
strictEqual(byDefault.peak(), Math.min(CONCURRENCY, plan.buckets.length), 'warm-3 #7');

for (const [concurrency, maxParallelBuilds, expected] of [[1, 2, 1], [3, 1, 1], [3, 2, 2], [3, 3, 3], [3, Number.MAX_SAFE_INTEGER, 3]]) {
  const limited = fake({ concurrency, maxParallelBuilds });
  await limited.warm.buckets();
  strictEqual(limited.peak(), expected, 'warm-3: a limit can only reduce parallelism');
  deepStrictEqual(limited.store.keys().toArray().toSorted(), ['busy', 'middling', 'rare'], 'warm-3: finish the whole queue');
}

const capped = createRuntime({ scope: ['es.array.at', 'es.object.group-by'], targets: { chrome: '80' }, maxParallelBuilds: 1 });
let pending = 0;
let checked = 0;
capped.bundles.has = async () => {
  strictEqual(++pending, 1, 'warm-3: the service applies the limit to its bucket queue');
  await Promise.resolve();
  pending--;
  checked++;
  return true;
};
deepStrictEqual((await capped.service.start().warmed).failed, [], 'warm-3: no overlapping claims at a limit of one');
ok(checked >= 3, 'warm-3: check the baseline and at least two other buckets');

const stopping = fake();
const controller = new AbortController();
const draining = stopping.warm.buckets(controller.signal);
controller.abort();
deepStrictEqual(await draining, { built: ['busy'], failed: [] }, 'warm-1 #16: finish only the claimed bucket');
deepStrictEqual(stopping.store.keys().toArray(), ['busy'], 'warm-1 #17: publish the in-flight build');

// A failed baseline rejects both promises and stops the warm-up, even while nobody observes them.
const { service, bundles } = createRuntime({ scope: ['es.array.at'], targets: { chrome: '80' } });
const storageError = new Error('fixture storage failed');
bundles.has = async () => { throw storageError; };
let hasHookRun = false;
const unattended = service.start({ beforeBuckets() { hasHookRun = true; } });
await new Promise(resolve => setImmediate(resolve));
for (const promise of [unattended.ready, unattended.warmed]) {
  await rejects(promise, error => error === storageError, 'warm-1 #20');
}
strictEqual(hasHookRun, false, 'warm-1 #21: a failed baseline skips the hook');
