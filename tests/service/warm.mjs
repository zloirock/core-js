import { deepStrictEqual, ok, rejects, strictEqual, throws } from 'node:assert/strict';
import { syncBuiltinESMExports } from 'node:module';
import { mock } from 'node:test';
import createWarm, { concurrencyFor } from '../../packages/core-js-service/internals/application/warm.js';
import createRuntime from '../../packages/core-js-service/service.js';

const { availableParallelism } = os;

const plan = {
  baseline: { bundleId: 'baseline', modules: ['es.a', 'es.b'], targets: null },
  byEngine: new Map(),
  buckets: [
    { bundleId: 'baseline', modules: ['es.a', 'es.b'], targets: null, share: 0 },
    { bundleId: 'rare', modules: ['es.a'], targets: { ie: '11' }, share: 0.3 },
    { bundleId: 'busy', modules: [], targets: { chrome: '143' }, share: 80 },
    { bundleId: 'middling', modules: ['es.b'], targets: { safari: '15' }, share: 0.5 },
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
deepStrictEqual(built, ['busy', 'middling', 'rare'], 'warm-2 #1');
deepStrictEqual(failed, [], 'warm-1 #12');
deepStrictEqual((await queued.warm.buckets()).built, [], 'warm-2: reuse completed buckets');
strictEqual(queued.order.length, 4, 'warm-2: reuse does not invoke the builder');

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
strictEqual(concurrencyFor(4), 2, 'warm-3: two workers on four CPUs');
strictEqual(concurrencyFor(5), 2, 'warm-3: round down on five CPUs');
const automatic = Math.max(1, Math.floor(availableParallelism() / 2));

const byDefault = fake({ concurrency: null });

await byDefault.warm.baseline();

const drained = await byDefault.warm.buckets();

deepStrictEqual(drained.built.toSorted(), ['busy', 'middling', 'rare'], 'warm-3 #6');
strictEqual(byDefault.peak(), Math.min(automatic, drained.built.length), 'warm-3 #7');

for (const [concurrency, maxParallelBuilds, expected] of [[1, 2, 1], [3, 1, 1], [3, 2, 2], [3, 3, 3], [3, Number.MAX_SAFE_INTEGER, 3]]) {
  const limited = fake({ concurrency, maxParallelBuilds });
  await limited.warm.buckets();
  strictEqual(limited.peak(), expected, 'warm-3: a limit can only reduce parallelism');
  deepStrictEqual(limited.store.keys().toArray().toSorted(), ['busy', 'middling', 'rare'], 'warm-3: finish the whole queue');
}

// Only builds already in flight can finish after the first bucket starts publishing.
for (const [cores, maxParallelBuilds, expected] of [[4, 1, 1], [2, 100, 1], [4, undefined, 2]]) {
  let available = cores === 4 ? 2 : 4;
  const cpu = mock.method(os.default, 'availableParallelism', () => available);
  syncBuiltinESMExports();
  try {
    const runtime = createRuntime({ scope: ['es.array.at', 'es.object.group-by'], targets: { chrome: '80' }, maxParallelBuilds });
    const stop = new AbortController();
    const { put } = runtime.bundles;
    const result = await runtime.service.start({
      signal: stop.signal,
      beforeBuckets() {
        available = cores;
        runtime.bundles.put = (id, bundle) => {
          stop.abort();
          return put(id, bundle);
        };
      },
    }).warmed;
    deepStrictEqual(result.failed, [], 'warm-3: finish the claimed builds');
    strictEqual(result.built.length, expected, `warm-3: ${ cores } cores with limit ${ maxParallelBuilds }`);
    for (const id of result.built) ok(await runtime.bundles.has(id), 'warm-3: publish every claimed bundle');
  } finally {
    cpu.mock.restore();
    syncBuiltinESMExports();
  }
}

const invalid = createRuntime({ scope: [] });
let attempts = 0;
invalid.bundles.has = () => {
  attempts++;
  return true;
};
throws(() => invalid.service.start({ get signal() { throw new Error('invalid signal'); } }), /invalid signal/, 'warm-1: reject invalid options before building');
strictEqual(attempts, 0, 'warm-1: no background work after an option error');
await invalid.service.start().warmed;
strictEqual(attempts, 1, 'warm-1: a valid start still works');

const reentrant = createRuntime({ scope: [] }).service;
let nested;
const hooks = [];
const outer = reentrant.start({
  get signal() {
    nested = reentrant.start({ beforeBuckets() { hooks.push('nested'); } });
  },
  beforeBuckets() { hooks.push('outer'); },
});
strictEqual(outer, nested, 'warm-1: a nested start shares the same warm-up');
await outer.warmed;
deepStrictEqual(hooks, ['nested'], 'warm-1: only the call that started warm-up supplies the hook');

const interrupted = createRuntime({ scope: [] }).service;
let active;
throws(() => interrupted.start({
  get beforeBuckets() {
    active = interrupted.start();
    throw new Error('invalid hook');
  },
}), /invalid hook/, 'warm-1: report an option error immediately');
strictEqual(interrupted.start(), active, 'warm-1: an option error does not undo a nested start');
await active.ready;
await active.warmed;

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
