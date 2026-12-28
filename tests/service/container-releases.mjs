import { deepStrictEqual, notStrictEqual, strictEqual } from 'node:assert/strict';
import { syncBuiltinESMExports } from 'node:module';
import { mock } from 'node:test';
import { setTimeout } from 'node:timers/promises';
import createRuntime from '../../packages/core-js-service/service.js';
import fastify from 'fastify';
import createLifecycle from '../../packages/core-js-service-container/lifecycle.js';
import { loadManifest } from '../../packages/core-js-service-container/manifest.js';
import createReleases from '../../packages/core-js-service-container/releases.js';
import createServer from '../../packages/core-js-service-container/server.js';

const { lstat, mkdir, mkdtemp, readdir, readFile, rename, rm, stat, symlink, writeFile } = fs.promises;
const { join } = path;
const { tmpdir } = os;

const EMPTY_MANIFEST = JSON.stringify({ modules: [] });

function controlledReleases(options) {
  let nextPoll;
  const registry = createReleases({
    ...options,
    schedule(poll) {
      nextPoll = poll;
      return () => { nextPoll = undefined; };
    },
  });
  return {
    ...registry,
    get canScan() { return nextPoll !== undefined; },
    scan() {
      const poll = nextPoll;
      nextPoll = undefined;
      return poll();
    },
  };
}

const directory = await mkdtemp(path.resolve(tmpdir(), 'core-js-releases-'));
const releases = join(directory, 'manifests');
let now = 110000;
const started = [];
const incidents = [];
const registry = controlledReleases({
  directory: releases,
  retentionSeconds: 60,
  now: () => now,
  createLifecycle(path, release) {
    return { prepareBaseline: () => true, start() { started.push(release); } };
  },
  log(code, error) { incidents.push([code, error]); },
});

async function until(check) {
  const signal = AbortSignal.timeout(5000);
  while (!check()) await setTimeout(20, undefined, { signal });
}

async function checkBaselinePriority(path) {
  const manifests = JSON.stringify({ modules: ['es.array.at', 'es.object.group-by'] });
  const pauses = [Promise.withResolvers(), Promise.withResolvers()];
  const warmingBuckets = [];
  const failures = [];
  const catalog = createReleases({
    directory: path,
    retentionSeconds: 60,
    createLifecycle(manifest, release) {
      return createLifecycle({
        load: () => loadManifest(manifest),
        createService(scope) {
          const { service, bundles } = createRuntime({ scope, route: '/', delivery: 'fixed', targets: ['chrome 92', 'ie 11'] });
          const { has } = bundles;
          bundles.has = async id => {
            if (id !== service.plan.baseline.bundleId && !warmingBuckets.includes(release)) {
              warmingBuckets.push(release);
              await pauses[warmingBuckets.length - 1]?.promise;
            }
            return has(id);
          };
          return service;
        },
        log: (...args) => failures.push(args),
      });
    },
    log: (...args) => failures.push(args),
  });
  const app = createServer({ fastify: fastify({ logger: false }), releases: catalog });
  try {
    await mkdir(path);
    await writeFile(join(path, 'first.json'), manifests);
    await writeFile(join(path, 'second.json'), manifests);
    await catalog.start();
    await until(() => warmingBuckets.length > 0);
    for (const release of ['first', 'second']) {
      deepStrictEqual(catalog.get(release).status(), { state: 'ready', baselineReady: true, fullyWarmed: false }, `container-releases-5 #1: ${ release } has a baseline before the first full warm-up completes`);
      strictEqual((await app.inject({ url: `/polyfills/${ release }.js` })).statusCode, 200, `container-releases-5 #2: ${ release } serves its baseline`);
    }

    await writeFile(join(path, 'third.json'), manifests);
    await until(() => catalog.get('third'));
    strictEqual(warmingBuckets.length, 1, 'container-releases-5 #3: only one release warms buckets at a time');
    pauses[0].resolve();
    await until(() => warmingBuckets.length > 1);
    deepStrictEqual(warmingBuckets.slice(0, 2).toSorted(), ['first', 'second'], 'container-releases-5 #13: both earlier releases warm their buckets before the new arrival');
    strictEqual(catalog.get('third').status().baselineReady, true, 'container-releases-5 #4: a new baseline takes priority over the next full warm-up');
    pauses[1].resolve();
    await until(() => ['first', 'second', 'third'].every(release => catalog.get(release).status().fullyWarmed));
    strictEqual(warmingBuckets.length, 3, 'container-releases-5 #5: every release completes full warm-up');
    deepStrictEqual(failures, [], 'container-releases-5 #6: prioritizing baselines does not fail warm-up');
  } finally {
    catalog.stop();
    for (const pause of pauses) pause.resolve();
    await app.close();
  }
}

async function checkBaselineRetries(path) {
  const reads = [];
  const failures = [Promise.withResolvers(), Promise.withResolvers()];
  const retry = Promise.withResolvers();
  const catalog = controlledReleases({
    directory: path,
    retentionSeconds: 60,
    createLifecycle(manifest, release) {
      return createLifecycle({
        retryManifestRead: true,
        async load() {
          const attempt = reads.length;
          reads.push(release);
          if (release === 'healthy') return loadManifest(manifest);
          await (failures[attempt] ?? retry).promise;
          throw Object.assign(new Error('manifest read timed out'), { code: 'EIO', syscall: 'read' });
        },
        createService: () => ({
          start: () => ({ ready: Promise.resolve(), warmed: Promise.resolve({ failed: [] }) }),
        }),
        log() { /* expected manifest read errors */ },
      });
    },
    log() { /* no directory failures expected */ },
  });
  try {
    await mkdir(path);
    await writeFile(join(path, 'first.json'), EMPTY_MANIFEST);
    await writeFile(join(path, 'second.json'), EMPTY_MANIFEST);
    await catalog.start();
    await until(() => reads.length === 1);
    await writeFile(join(path, 'healthy.json'), EMPTY_MANIFEST);
    await catalog.scan();
    failures[0].resolve();
    await until(() => reads.length === 2);
    await catalog.scan();
    failures[1].resolve();
    await until(() => reads.length >= 3);
    strictEqual(reads[2], 'healthy', 'container-releases-5 #7: a new scan cannot move failed reads ahead of pending baselines');
    await until(() => catalog.get('healthy').status().fullyWarmed);
  } finally {
    catalog.stop();
    for (const failure of failures) failure.resolve();
    retry.resolve();
  }
}

async function checkBaselineRecovery(path) {
  const active = Promise.withResolvers();
  const later = Promise.withResolvers();
  const buckets = [];
  let reads = 0;
  const catalog = controlledReleases({
    directory: path,
    retentionSeconds: 60,
    createLifecycle(manifest, release) {
      return createLifecycle({
        retryManifestRead: true,
        load() {
          if (release === 'recovering' && ++reads === 1) {
            throw Object.assign(new Error('manifest temporarily unreadable'), { code: 'EIO', syscall: 'read' });
          }
          return loadManifest(manifest);
        },
        createService: () => ({
          start({ beforeBuckets }) {
            const warmed = (async () => {
              await beforeBuckets();
              buckets.push(release);
              if (release === 'active') await active.promise;
              else if (release === 'later') await later.promise;
              return { failed: [] };
            })();
            return { ready: Promise.resolve(), warmed };
          },
        }),
        log() { /* expected manifest read error */ },
      });
    },
    log() { /* no directory failures expected */ },
  });
  try {
    await mkdir(path);
    await writeFile(join(path, 'recovering.json'), EMPTY_MANIFEST);
    await writeFile(join(path, 'active.json'), EMPTY_MANIFEST);
    await catalog.start();
    await until(() => buckets.includes('active'));
    await writeFile(join(path, 'later.json'), EMPTY_MANIFEST);
    await catalog.scan();
    active.resolve();
    await until(() => buckets.includes('later'));
    strictEqual(catalog.get('recovering').status().baselineReady, true, 'container-releases-5 #8: a recovered manifest can serve while more releases warm up');
    strictEqual(reads, 2, 'container-releases-5 #9: the recovered manifest was read once more');
  } finally {
    catalog.stop();
    active.resolve();
    later.resolve();
  }
}

async function withBatch(path, run) {
  const order = [];
  const baselines = [];
  const first = Promise.withResolvers();
  const second = Promise.withResolvers();
  const catalog = controlledReleases({
    directory: path,
    retentionSeconds: 60,
    createLifecycle(manifest, release) {
      return {
        async prepareBaseline() {
          const result = baselines.shift();
          order.push(`baseline:${ release }`);
          if (result === false) return false;
          await result;
          return true;
        },
        start() { order.push(`buckets:${ release }`); },
      };
    },
    log() { /* expected directory outage */ },
  });
  try {
    await mkdir(path);
    await run({ catalog, baselines, order, first, second });
  } finally {
    catalog.stop();
    first.resolve();
    second.resolve();
  }
}

async function withDeferredBatch(path, run) {
  await withBatch(path, async ({ catalog, baselines, order, first, second }) => {
    // Directory order varies. Fail the first read and pause the last baseline in the batch.
    baselines.push(false, first.promise);
    await writeFile(join(path, 'a.json'), EMPTY_MANIFEST);
    await writeFile(join(path, 'b.json'), EMPTY_MANIFEST);
    await catalog.start();
    await until(() => order.length === 2);
    const retry = order[0] === 'baseline:a' ? 'a' : 'b';
    const prepared = retry === 'a' ? 'b' : 'a';
    await run({ catalog, baselines, order, first, second, prepared, retry });
  });
}

async function checkBaselineBatch(path) {
  await withBatch(path, async ({ catalog, baselines, order, first, second }) => {
    baselines.push(first.promise, second.promise);
    await writeFile(join(path, 'first.json'), EMPTY_MANIFEST);
    await catalog.start();
    await until(() => order.length === 1);
    await writeFile(join(path, 'second.json'), EMPTY_MANIFEST);
    await catalog.scan();
    first.resolve();
    await until(() => order.length >= 2);
    strictEqual(order[1], 'buckets:first', 'container-releases-5 #10: a new arrival cannot extend the current batch');
    second.resolve();
    await until(() => order.length >= 4);
    deepStrictEqual(order.slice(2), ['baseline:second', 'buckets:second'], 'container-releases-5 #11: an arrival during baseline preparation goes in the next batch');
  });
}

async function checkPausedBatch(path) {
  await withDeferredBatch(path, async ({ catalog, baselines, order, first, second, prepared, retry }) => {
    baselines.push(second.promise);
    await writeFile(join(path, 'later.json'), EMPTY_MANIFEST);
    await catalog.scan();
    await rename(path, `${ path }-hidden`);
    await catalog.scan();
    strictEqual(catalog.status().state, 'error', 'container-releases-2: the scan failed during preparation');
    first.resolve();
    await rename(`${ path }-hidden`, path);
    await catalog.scan();
    await until(() => order.length >= 3);
    strictEqual(order[2], `buckets:${ prepared }`, 'container-releases-5: resume the prepared release before new arrivals');
    second.resolve();
    await until(() => order.length >= 5);
    deepStrictEqual(order.slice(3), ['baseline:later', 'buckets:later'], 'container-releases-5: finish the waiting release before retrying');
    await catalog.scan();
    await until(() => order.includes(`buckets:${ retry }`));
    deepStrictEqual(order.slice(5), [`baseline:${ retry }`, `buckets:${ retry }`], 'container-releases-5: resume failed reads on a later scan');
  });
}

async function checkWithdrawnBatch(path) {
  await withDeferredBatch(path, async ({ catalog, order, first, prepared, retry }) => {
    await rename(path, `${ path }-hidden`);
    await catalog.scan();
    strictEqual(catalog.status().state, 'error', 'container-releases-2: the directory is unavailable before withdrawal');
    first.resolve();
    await rename(`${ path }-hidden`, path);
    await rm(join(path, `${ prepared }.json`));
    await catalog.scan();
    await catalog.scan();
    await until(() => order.includes(`buckets:${ retry }`));
    deepStrictEqual(order, [`baseline:${ retry }`, `baseline:${ prepared }`, `baseline:${ retry }`, `buckets:${ retry }`], 'container-releases-5: retry after the only prepared release is withdrawn');
  });
}

async function checkRecoveryWithoutBuckets(path) {
  const firstRead = Promise.withResolvers();
  const blockedRead = Promise.withResolvers();
  const reads = [];
  let attempts = 0;
  const catalog = controlledReleases({
    directory: path,
    retentionSeconds: 60,
    createLifecycle(manifest, release) {
      return {
        async prepareBaseline() {
          reads.push(release);
          if (release === 'recovering' && ++attempts === 1) {
            await firstRead.promise;
            return false;
          }
          if (release === 'blocked') {
            await blockedRead.promise;
            return false;
          }
          return true;
        },
        start() { /* successful baselines can finish */ },
      };
    },
    log() { /* no directory failures expected */ },
  });
  try {
    await mkdir(path);
    await writeFile(join(path, 'recovering.json'), EMPTY_MANIFEST);
    await catalog.start();
    await until(() => reads.length === 1);
    await writeFile(join(path, 'blocked.json'), EMPTY_MANIFEST);
    await catalog.scan();
    firstRead.resolve();
    await until(() => reads.length === 2);
    await writeFile(join(path, 'later.json'), EMPTY_MANIFEST);
    await catalog.scan();
    blockedRead.resolve();
    await until(() => reads.length >= 3);
    strictEqual(reads[2], 'recovering', 'container-releases-5 #12: retry even when no release has buckets ready');
  } finally {
    catalog.stop();
    firstRead.resolve();
    blockedRead.resolve();
  }
}

async function checkEntryFailures(folder) {
  const catalog = controlledReleases({
    directory: folder,
    retentionSeconds: 60,
    createLifecycle: () => createLifecycle({
      load: () => [],
      createService: () => ({ start: () => ({ ready: true, warmed: { failed: [] } }) }),
    }),
    log() { /* checked through status */ },
  });
  const first = join(folder, 'first.json');
  const second = join(folder, 'second.json');
  const hidden = `${ folder }.hidden`;
  await mkdir(folder);
  await writeFile(first, EMPTY_MANIFEST);
  await catalog.start();
  const active = catalog.get('first');
  let mode = 'unrelated';
  const listing = mock.method(fs.promises, 'readdir', async (path, options) => {
    const names = await readdir(path, options);
    if (path === folder && options?.withFileTypes) await lstat(join(folder, 'vanished.tmp'));
    return names;
  });
  const metadata = mock.method(fs.promises, 'lstat', async path => {
    if (path === first && mode === 'replacing') {
      mode = 'replaced';
      throw Object.assign(new Error('mount update'), { code: 'ENOENT' });
    }
    if (path === first && mode === 'lost mount') await rename(folder, hidden);
    if (path === first && mode === 'replaced with file') {
      await rename(folder, hidden);
      await writeFile(folder, '');
    }
    if (path === first && mode === 'withdrawn') await rm(first);
    if (path === first && mode === 'blocked' || path === join(folder, 'ignored.tmp')) {
      throw Object.assign(new Error('unreadable'), { code: 'EACCES' });
    }
    return lstat(path);
  });
  syncBuiltinESMExports();
  try {
    await writeFile(join(folder, 'ignored.tmp'), '');
    await catalog.scan();
    strictEqual(catalog.status().state, 'ready', 'container-releases-2: unrelated files cannot break a scan');
    mode = 'blocked';
    await writeFile(second, EMPTY_MANIFEST);
    await catalog.scan();
    strictEqual(catalog.status().state, 'error', 'container-releases-2: report a failed metadata read');
    strictEqual(catalog.get('first'), active, 'container-releases-2: preserve the active registration');
    await until(() => catalog.get('second')?.status().fullyWarmed);
    mode = 'unrelated';
    await catalog.scan();
    strictEqual(catalog.status().state, 'ready', 'container-releases-2: recover from the metadata failure');
    mode = 'lost mount';
    await catalog.scan();
    strictEqual(catalog.get('first'), active, 'container-releases-2: keep registrations when the folder disappears');
    deepStrictEqual(catalog.status(), { state: 'error', errorCode: 'releases_unavailable' }, 'container-releases-2: report the missing directory');
    await rename(hidden, folder);
    mode = 'unrelated';
    await catalog.scan();
    strictEqual(catalog.status().state, 'ready', 'container-releases-2: recover the mounted directory');
    mode = 'replaced with file';
    await catalog.scan();
    strictEqual(catalog.get('first'), active, 'container-releases-2: a file cannot replace the mounted directory');
    deepStrictEqual(catalog.status(), { state: 'error', errorCode: 'releases_unavailable' }, 'container-releases-2: report the replaced directory');
    await rm(folder);
    await rename(hidden, folder);
    mode = 'replacing';
    await catalog.scan();
    strictEqual(catalog.get('first'), active, 'container-releases-2: preserve a registration across a mount update');
    mode = 'withdrawn';
    await catalog.scan();
    strictEqual(catalog.get('first'), undefined, 'container-releases-2: withdraw a vanished entry');
    strictEqual(catalog.status().state, 'ready', 'container-releases-2: resume independent releases');
  } finally {
    listing.mock.restore();
    metadata.mock.restore();
    syncBuiltinESMExports();
    catalog.stop();
  }
}

async function checkExpiredCleanup(folder) {
  const manifest = join(folder, 'old.json');
  const marker = join(folder, 'old.retired.100');
  let clock = 102000;
  const catalog = controlledReleases({
    directory: folder,
    retentionSeconds: 5,
    now: () => clock,
    createLifecycle: () => ({ prepareBaseline() { /* no builds */ } }),
  });
  await mkdir(folder);
  await writeFile(manifest, EMPTY_MANIFEST);
  await writeFile(marker, '');
  await catalog.start();
  notStrictEqual(catalog.get('old'), undefined, 'container-releases-3: still within retention');
  clock = 106000;
  strictEqual(catalog.get('old'), undefined, 'container-releases-3: expired before cleanup');

  const listing = mock.method(fs.promises, 'readdir', async path => (await readdir(path)).sort());
  const metadata = mock.method(fs.promises, 'lstat', async path => {
    if (path === marker) {
      await rm(manifest);
      await rm(marker);
    }
    return lstat(path);
  });
  syncBuiltinESMExports();
  try {
    await catalog.scan();
    strictEqual(catalog.get('old'), undefined, 'container-releases-3: concurrent cleanup cannot restore an expired release');
  } finally {
    metadata.mock.restore();
    listing.mock.restore();
    syncBuiltinESMExports();
    catalog.stop();
  }
}

async function checkUnreadableRollback(folder) {
  const manifest = join(folder, 'old.json');
  const marker = join(folder, 'old.retired.100');
  let clock = 102000;
  const catalog = controlledReleases({
    directory: folder,
    retentionSeconds: 5,
    now: () => clock,
    log() { /* expected read failure */ },
    createLifecycle: () => ({ prepareBaseline() { /* no builds */ } }),
  });
  await mkdir(folder);
  await writeFile(manifest, EMPTY_MANIFEST);
  await writeFile(marker, '');
  await catalog.start();
  const metadata = mock.method(fs.promises, 'lstat', file => {
    if (file === manifest) throw Object.assign(new Error('unavailable'), { code: 'EACCES' });
    return lstat(file);
  });
  syncBuiltinESMExports();
  try {
    await catalog.scan();
    await rm(marker);
    await catalog.scan();
    notStrictEqual(catalog.get('old'), undefined, 'container-releases-3: keep serving until expiry');
    clock = 106000;
    await catalog.scan();
    strictEqual(catalog.get('old'), undefined, 'container-releases-3: an unreadable manifest cannot confirm a rollback');
  } finally {
    metadata.mock.restore();
    syncBuiltinESMExports();
  }
  await catalog.scan();
  notStrictEqual(catalog.get('old'), undefined, 'container-releases-3: confirm the rollback once readable');
  catalog.stop();
}

async function checkLinkedParent(folder) {
  const actual = join(folder, 'build', 'releases');
  await mkdir(actual, { recursive: true });
  await mkdir(join(folder, 'build', 'current'));
  await symlink('build/current', join(folder, 'current'));
  await mkdir(join(folder, 'releases'));
  await writeFile(join(folder, 'releases', 'old.json'), EMPTY_MANIFEST);
  await writeFile(join(folder, 'releases', 'live.json'), JSON.stringify({ modules: ['es.array.at'] }));
  await writeFile(join(actual, 'live.json'), EMPTY_MANIFEST);
  await writeFile(join(actual, 'old.json'), EMPTY_MANIFEST);
  await writeFile(join(actual, 'old.retired.0'), '');
  const catalog = controlledReleases({
    directory: `${ folder }/current/../releases`,
    retentionSeconds: 60,
    createLifecycle: file => ({ file, prepareBaseline() { /* no builds */ } }),
  });
  try {
    await catalog.start();
    strictEqual(catalog.get('old'), undefined, 'container-releases-3: read the marker in the listed directory');
    deepStrictEqual(await loadManifest(catalog.get('live').file), [], 'container-releases-2: load from the same directory');
  } finally {
    catalog.stop();
  }
}

async function checkStopDuringScan(folder) {
  const catalog = controlledReleases({ directory: folder, retentionSeconds: 60 });
  await mkdir(folder);
  await writeFile(join(folder, 'first.json'), EMPTY_MANIFEST);
  await writeFile(join(folder, 'second.json'), EMPTY_MANIFEST);
  let stopped = false;
  const afterStop = [];
  const metadata = mock.method(fs.promises, 'lstat', async path => {
    if (stopped) afterStop.push(path);
    catalog.stop();
    stopped = true;
    return lstat(path);
  });
  syncBuiltinESMExports();
  try {
    await catalog.start();
    strictEqual(stopped, true, 'container-releases-2: stop during metadata lookup');
    deepStrictEqual(afterStop, [], 'container-releases-2: do not start more reads after shutdown');
  } finally {
    metadata.mock.restore();
    syncBuiltinESMExports();
    catalog.stop();
  }
}

async function checkEarlyWithdrawal(folder, phase) {
  const reading = Promise.withResolvers();
  const release = Promise.withResolvers();
  const gate = Promise.withResolvers();
  const entered = Promise.withResolvers();
  const calls = [];
  const catalog = controlledReleases({
    directory: folder,
    retentionSeconds: 60,
    createLifecycle: () => createLifecycle({
      signal: new AbortController().signal,
      async load() {
        if (phase === 'load') {
          entered.resolve();
          await gate.promise;
        }
        return [];
      },
      async createService() {
        calls.push('plan');
        entered.resolve();
        await gate.promise;
        const { service } = createRuntime({ scope: [], directory: folder });
        return {
          ...service,
          start() {
            calls.push('build');
            return service.start();
          },
        };
      },
    }),
  });
  const manifest = join(folder, 'old.json');
  const listing = mock.method(fs.promises, 'readdir', async path => {
    if (path === join(folder, 'core-js-service')) {
      reading.resolve();
      await release.promise;
    }
    return readdir(path);
  });
  syncBuiltinESMExports();
  try {
    await mkdir(folder);
    await writeFile(manifest, EMPTY_MANIFEST);
    await catalog.start();
    await entered.promise;
    await rm(manifest);
    await catalog.scan();
    if (phase === 'plan') {
      await writeFile(manifest, EMPTY_MANIFEST);
      await catalog.scan();
    }
    gate.resolve();
    if (phase === 'plan') await reading.promise;
    await new Promise(resolve => setImmediate(resolve));
    const callsBeforeHandoff = calls.slice();
    if (phase === 'plan') {
      release.resolve();
      await until(() => catalog.get('old').status().fullyWarmed);
    }
    deepStrictEqual(callsBeforeHandoff, phase === 'load' ? [] : ['plan'], 'container-releases-5: stop preparing a withdrawn release');
    if (phase === 'plan') {
      deepStrictEqual(calls, ['plan', 'plan', 'build'], 'container-releases-5: only the replacement builds after cache handoff');
    }
  } finally {
    gate.resolve();
    release.resolve();
    listing.mock.restore();
    syncBuiltinESMExports();
    catalog.stop();
  }
}

async function checkOutage(path) {
  let reported = 0;
  const catalog = controlledReleases({
    directory: path,
    retentionSeconds: 60,
    createLifecycle: () => ({ prepareBaseline() { /* no warm-up needed */ } }),
    log() {
      reported++;
      throw new Error('fixture logging failed');
    },
  });
  try {
    await catalog.start();
    deepStrictEqual(catalog.status(), { state: 'error', errorCode: 'releases_unavailable' }, 'container-releases-2 #11: failed logging cannot hide a directory error');
    await mkdir(path);
    await writeFile(join(path, 'active.json'), EMPTY_MANIFEST);
    await catalog.scan();
    const lifecycle = catalog.get('active');
    notStrictEqual(lifecycle, undefined, 'container-releases-2 #36: scans continue after failed logging');
    await rename(path, `${ path }.hidden`);
    await catalog.scan();
    await catalog.scan();
    strictEqual(catalog.get('active'), lifecycle, 'container-releases-2 #37: a failed directory scan preserves registrations');
    strictEqual(reported, 2, 'container-releases-2 #38: report each outage once');
  } finally {
    catalog.stop();
  }
}

async function checkInterruptedBatch(path, interruption, held) {
  const gate = Promise.withResolvers();
  const target = join(path, 'manifest');
  const steps = [];
  let clock = 100000;
  const catalog = controlledReleases({
    directory: path,
    retentionSeconds: 60,
    now: () => clock,
    createLifecycle() {
      return {
        async prepareBaseline() {
          if (steps.push('baseline') === held) await gate.promise;
          return true;
        },
        start() { steps.push('buckets'); },
      };
    },
    log() { /* expected directory and target errors */ },
  });
  async function forEachRelease(action) {
    for (const release of ['one', 'three', 'two']) await action(join(path, release));
  }
  try {
    await mkdir(path);
    await writeFile(target, EMPTY_MANIFEST);
    await forEachRelease(file => process.platform === 'win32' ? writeFile(`${ file }.json`, EMPTY_MANIFEST) : symlink('manifest', `${ file }.json`));
    await catalog.start();
    await until(() => steps.length === held);
    const interruptions = {
      withdrawal: () => forEachRelease(file => rm(`${ file }.json`)),
      expiry: () => forEachRelease(file => writeFile(`${ file }.retired.100`, '')),
      'lost targets': () => rename(target, `${ target }.hidden`),
      outage: () => rename(path, `${ path }.hidden`),
      shutdown: () => catalog.stop(),
    };
    await interruptions[interruption]();
    if (interruption !== 'shutdown') await catalog.scan();
    clock = 160000;
    gate.resolve();
    await new Promise(resolve => setImmediate(resolve));
    deepStrictEqual(steps, Array(held).fill('baseline'), `container-releases-5 #15: ${ interruption } during baseline ${ held }`);
  } finally {
    catalog.stop();
    gate.resolve();
  }
}

async function checkRegistrationAfterWithdrawal(path, duringBaseline) {
  const gate = Promise.withResolvers();
  const finishWithdrawal = Promise.withResolvers();
  const shutdown = new AbortController();
  const registrations = [];
  const overlaps = [];
  const failures = [];
  const log = failures.push.bind(failures);

  function createPausedService(release) {
    if (registrations.some(entry => entry.release === release && !entry.settled)) overlaps.push(release);
    const first = !registrations.length;
    const entry = { release, cancelled: false, startedBuckets: false, settled: false };
    registrations.push(entry);

    function start({ beforeBuckets, signal }) {
      const ready = duringBaseline && first ? gate.promise : Promise.resolve();
      async function warm() {
        await ready;
        await beforeBuckets();
        if (signal.aborted) {
          entry.cancelled = true;
          await finishWithdrawal.promise;
        } else {
          entry.startedBuckets = true;
          if (first) await gate.promise;
        }
        entry.settled = true;
        return { failed: [] };
      }
      return { ready, warmed: warm() };
    }

    return { start };
  }

  const catalog = controlledReleases({
    directory: path,
    retentionSeconds: 60,
    now: () => 160000,
    log,
    createLifecycle(manifest, release) {
      return createLifecycle({
        signal: shutdown.signal,
        load: () => [],
        createService: () => createPausedService(release),
        log,
      });
    },
  });
  try {
    await mkdir(path);
    await writeFile(join(path, 'first.json'), EMPTY_MANIFEST);
    if (!duringBaseline) await writeFile(join(path, 'second.json'), EMPTY_MANIFEST);
    await catalog.start();
    await until(() => duringBaseline ? registrations.length : registrations[0]?.startedBuckets);
    const withdrawn = registrations.at(-1);
    const { release } = withdrawn;
    const marker = join(path, `${ release }.retired.100`);
    await writeFile(marker, '');
    const withdrawal = catalog.scan();
    await until(() => duringBaseline ? !catalog.get(release) : withdrawn.cancelled);
    strictEqual(catalog.get(release), undefined, 'container-releases-5 #16: the registration expired');
    await rm(marker);
    // Offer the replacement as soon as the registry allows another scan.
    if (catalog.canScan) await catalog.scan();
    gate.resolve();
    await until(() => withdrawn.cancelled && (duringBaseline || registrations[0].settled));
    await new Promise(resolve => setImmediate(resolve));
    finishWithdrawal.resolve();
    await withdrawal;
    if (!catalog.get(release)) {
      await new Promise(resolve => setImmediate(resolve));
      await catalog.scan();
    }
    await until(() => catalog.get(release)?.status().fullyWarmed);
    deepStrictEqual(overlaps, [], 'container-releases-5 #17: release the previous cache owner before starting its replacement');
    strictEqual(withdrawn.startedBuckets, false, 'container-releases-5: the withdrawn registration skipped its buckets');
    strictEqual(withdrawn.settled, true, 'container-releases-5: the withdrawn warm-up settled');
    const replacement = registrations.find(entry => entry.release === release && entry !== withdrawn);
    strictEqual(replacement?.startedBuckets, true, 'container-releases-5: the replacement warmed its buckets');
    deepStrictEqual(failures, [], 'container-releases-5 #18: withdrawal is not a build failure');
  } finally {
    catalog.stop();
    shutdown.abort();
    gate.resolve();
    finishWithdrawal.resolve();
  }
}

async function checkExpiredBucketTurn(path) {
  const batch = Promise.withResolvers();
  const order = [];
  let clock = 100000;
  const catalog = controlledReleases({
    directory: path,
    retentionSeconds: 60,
    now: () => clock,
    createLifecycle(manifest, release) {
      return {
        async prepareBaseline() {
          order.push(['baseline', release]);
          if (order.length === 2) await batch.promise;
          return true;
        },
        start() { order.push(['buckets', release]); },
      };
    },
    log() { /* no directory failures expected */ },
  });
  try {
    await mkdir(path);
    await writeFile(join(path, 'first.json'), EMPTY_MANIFEST);
    await writeFile(join(path, 'second.json'), EMPTY_MANIFEST);
    await catalog.start();
    await until(() => order.length === 2);
    const [[, retiring], [, available]] = order;
    await writeFile(join(path, `${ retiring }.retired.100`), '');
    await writeFile(join(path, 'later.json'), EMPTY_MANIFEST);
    await catalog.scan();
    clock = 160000;
    batch.resolve();
    await until(() => order.length >= 5);
    deepStrictEqual(
      order.slice(2),
      [['buckets', available], ['baseline', 'later'], ['buckets', 'later']],
      'container-releases-5 #14: an expired release leaves the turn to the next prepared release',
    );
  } finally {
    catalog.stop();
    batch.resolve();
  }
}

async function checkQueuedLink() {
  const queue = join(directory, 'queue');
  const target = join(queue, 'queued.target');
  const hidden = join(queue, 'queued.hidden');
  const warmed = Promise.withResolvers();
  const stages = [];
  const queued = controlledReleases({
    directory: queue,
    retentionSeconds: 60,
    createLifecycle(path, release) {
      return {
        prepareBaseline() {
          stages.push(`baseline:${ release }`);
          return true;
        },
        start() {
          stages.push(`buckets:${ release }`);
          if (release === 'warming') return warmed.promise;
        },
      };
    },
    log() { /* expected target errors */ },
  });
  try {
    await mkdir(queue);
    await writeFile(join(queue, 'warming.json'), EMPTY_MANIFEST);
    await queued.start();
    await until(() => stages.includes('buckets:warming'));
    await writeFile(target, EMPTY_MANIFEST);
    await symlink('queued.target', join(queue, 'queued.json'));
    await queued.scan();
    notStrictEqual(queued.get('queued'), undefined, 'container-releases-2 #33: the catalog registers the release before its target disappears');
    await rename(target, hidden);
    await writeFile(join(queue, 'healthy.json'), EMPTY_MANIFEST);
    await queued.scan();
    strictEqual(queued.status().state, 'error', 'container-releases-2 #34: the catalog reports the missing queued target');
    warmed.resolve();
    await until(() => stages.includes('buckets:healthy'));
    const accessible = ['baseline:warming', 'buckets:warming', 'baseline:healthy', 'buckets:healthy'];
    deepStrictEqual(stages, accessible, 'container-releases-2 #22: defer both stages while a target is missing');
    await rename(hidden, target);
    await queued.scan();
    await until(() => stages.includes('buckets:queued'));
    deepStrictEqual(stages, [...accessible, 'baseline:queued', 'buckets:queued'], 'container-releases-2 #23: run both stages once when the target returns');
  } finally {
    queued.stop();
    warmed.resolve();
  }
}

async function checkRetirementOnRestart() {
  const restart = join(directory, 'restart');
  const markerTarget = join(restart, 'marker');
  const markerHidden = join(restart, 'marker.hidden');
  await mkdir(restart);
  await writeFile(join(restart, 'retired.json'), EMPTY_MANIFEST);
  await writeFile(join(restart, 'active.json'), EMPTY_MANIFEST);
  await writeFile(markerTarget, '');
  await symlink('marker', join(restart, 'retired.retired.100'));
  let clock = 159999;
  const options = {
    directory: restart,
    retentionSeconds: 60,
    now: () => clock,
    createLifecycle() { return { prepareBaseline() { /* no warm-up needed */ } }; },
    log() { /* expected target errors */ },
  };
  const previous = controlledReleases(options);
  const beforeDeadline = controlledReleases(options);
  const restarted = controlledReleases(options);
  try {
    await previous.start();
    await rename(markerTarget, markerHidden);
    await beforeDeadline.start();
    notStrictEqual(beforeDeadline.get('retired'), undefined, 'container-releases-3 #17: a missing marker target allows the remaining retention period');
    clock = 160000;
    strictEqual(previous.get('retired'), undefined, 'container-releases-3 #14: retire before restarting');
    strictEqual(beforeDeadline.get('retired'), undefined, 'container-releases-3 #18: honor the deadline while a marker target is unavailable');
    await symlink('marker', markerTarget);
    const loop = controlledReleases(options);
    try {
      await loop.start();
      strictEqual(loop.get('retired'), undefined, 'container-releases-3: a symlink loop cannot reopen an expired release');
    } finally {
      loop.stop();
      await rm(markerTarget);
    }
    await restarted.start();
    strictEqual(restarted.get('retired'), undefined, 'container-releases-3 #15: an expired release stays unavailable on restart');
    deepStrictEqual(restarted.status(), { state: 'error', errorCode: 'releases_unavailable' }, 'container-releases-2 #24: report the unreadable marker');
    notStrictEqual(restarted.get('active'), undefined, 'container-releases-2 #25: publish an unaffected release on restart');
    await rename(markerHidden, markerTarget);
    await restarted.scan();
    strictEqual(restarted.status().state, 'ready', 'container-releases-2 #35: the restored marker clears the catalog error');
    strictEqual(restarted.get('retired'), undefined, 'container-releases-3 #16: confirming the marker preserves expiry');
  } finally {
    previous.stop();
    beforeDeadline.stop();
    restarted.stop();
  }
}

async function checkManifestRetry() {
  const retryDir = join(directory, 'retry');
  const published = join(retryDir, 'retry.json');
  const manifest = join(retryDir, 'manifest');
  const staged = join(retryDir, 'manifest.hidden');
  const errors = [];
  let reads = 0;
  let statusAtPlanning;
  const retrying = controlledReleases({
    directory: retryDir,
    retentionSeconds: 60,
    createLifecycle(path) {
      return createLifecycle({
        async load() {
          if (++reads === 1) await rename(manifest, staged);
          return JSON.parse(await readFile(path));
        },
        createService() {
          statusAtPlanning = retrying.get('retry').status();
          return { start: () => ({ ready: Promise.resolve(), warmed: Promise.resolve({ failed: [] }) }) };
        },
        retryManifestRead: true,
        log: code => errors.push(code),
      });
    },
    log() { /* expected target errors */ },
  });
  try {
    await mkdir(retryDir);
    await writeFile(manifest, '[]');
    await symlink('manifest', published);
    await retrying.start();
    const readLifecycle = retrying.get('retry');
    await until(() => errors.length > 0);
    deepStrictEqual(
      readLifecycle.status(),
      { state: 'error', baselineReady: false, fullyWarmed: false, errorCode: 'manifest_unavailable' },
      'container-releases-2 #26: distinguish a filesystem read failure',
    );
    // A projected volume can publish a different target under the same manifest name.
    await rm(published);
    await symlink('manifest.hidden', published);
    await retrying.scan();
    await until(() => readLifecycle.status().fullyWarmed);
    deepStrictEqual(
      statusAtPlanning,
      { state: 'started', baselineReady: false, fullyWarmed: false },
      'container-lifecycle-1 #14: planning resumes after a successful manifest read',
    );
    deepStrictEqual(
      readLifecycle.status(),
      { state: 'ready', baselineReady: true, fullyWarmed: true },
      'container-releases-2 #27: a later scan retries the manifest read on the same lifecycle',
    );
    strictEqual(reads, 2, 'container-releases-2 #28: only the failed manifest read is retried');
  } finally {
    retrying.stop();
  }
}

try {
  await checkOutage(join(directory, 'outage'));
  await checkBaselinePriority(join(directory, 'priority'));
  for (const interruption of ['withdrawal', 'expiry', 'outage', 'shutdown', ...process.platform === 'win32' ? [] : ['lost targets']]) {
    for (const held of [1, 3]) await checkInterruptedBatch(join(directory, `${ interruption }-${ held }`), interruption, held);
  }
  await checkBaselineRetries(join(directory, 'priority-retries'));
  await checkBaselineRecovery(join(directory, 'priority-recovery'));
  await checkBaselineBatch(join(directory, 'priority-batch'));
  await checkPausedBatch(join(directory, 'paused-batch'));
  await checkWithdrawnBatch(join(directory, 'withdrawn-batch'));
  await checkRecoveryWithoutBuckets(join(directory, 'priority-no-buckets'));
  await checkExpiredBucketTurn(join(directory, 'priority-expired'));
  await checkEntryFailures(join(directory, 'entry-failures'));
  await checkUnreadableRollback(join(directory, 'unreadable-rollback'));
  await checkExpiredCleanup(join(directory, 'expired-cleanup'));
  if (process.platform !== 'win32') await checkLinkedParent(join(directory, 'linked-parent'));
  await checkStopDuringScan(join(directory, 'stop'));
  for (const phase of ['load', 'plan']) await checkEarlyWithdrawal(join(directory, phase), phase);
  await checkRegistrationAfterWithdrawal(join(directory, 'withdraw-baseline'), true);
  await checkRegistrationAfterWithdrawal(join(directory, 'withdraw-buckets'), false);
  await mkdir(releases);
  await mkdir(join(releases, 'current.retired.0'));
  await mkdir(join(releases, 'directory.json'));
  await writeFile(join(releases, 'current.json'), EMPTY_MANIFEST);
  await writeFile(join(releases, 'previous.json'), EMPTY_MANIFEST);
  await writeFile(join(releases, 'previous.retired.120'), '');
  await writeFile(join(releases, 'expired.json'), EMPTY_MANIFEST);
  await writeFile(join(releases, 'expired.retired.40'), '');
  if (process.platform !== 'win32') {
    await symlink('directory.json', join(releases, 'current.retired.1'), 'dir');
    await symlink('missing', join(releases, 'current.retired.200'));
    await symlink('cycle.json', join(releases, 'cycle.json'));
    await symlink('current.json', join(releases, 'linked.json'));
    await symlink('current.json', join(releases, 'previous.retired.100'));
    await writeFile(join(releases, 'withdrawn.json'), EMPTY_MANIFEST);
    await symlink('current.json', join(releases, 'withdrawn.retired.120'));
  } else {
    await writeFile(join(releases, 'previous.retired.100'), '');
  }
  await registry.start();
  deepStrictEqual(registry.status(), { state: 'ready' }, 'container-releases-2 #16: invalid links do not block a scan');
  strictEqual(registry.get('cycle'), undefined, 'container-releases-2 #17: a link cycle cannot publish a release');
  notStrictEqual(registry.get('current'), undefined, 'container-releases-2 #8: a directory cannot retire a release');
  strictEqual(registry.get('directory'), undefined, 'container-releases-2 #9: directories are not manifests');
  strictEqual(registry.get('expired'), undefined, 'container-releases-3 #6: expired releases are not warmed');

  const expected = process.platform === 'win32' ? ['current', 'previous'] : ['current', 'linked', 'previous', 'withdrawn'];
  await until(() => started.length >= expected.length);
  deepStrictEqual(started.toSorted(), expected, 'container-releases-2 #10');
  const active = registry.get('current');
  const marker = join(releases, 'current.retired.100');
  await writeFile(marker, '');
  await registry.scan();
  await rm(marker);
  await registry.scan();
  now = 159999;
  notStrictEqual(registry.get('previous'), undefined, 'container-releases-3 #7: available until the deadline');
  now = 160000;
  strictEqual(registry.get('current'), active, 'container-releases-3: rollback cancels the previous deadline');
  strictEqual(registry.get('previous'), undefined, 'container-releases-3 #8: first marker fixes the deadline');

  if (process.platform !== 'win32') {
    const linkPath = join(releases, 'linked.json');
    const lifecycle = registry.get('linked');
    const failure = Object.assign(new Error('manifest target unavailable'), { code: 'EIO' });
    const realStat = stat;
    const unreadable = mock.method(fs.promises, 'stat', async (path, ...options) => {
      if (path !== linkPath) return realStat(path, ...options);
      throw failure;
    });
    syncBuiltinESMExports();
    try {
      await writeFile(join(releases, 'independent.json'), EMPTY_MANIFEST);
      await registry.scan();
      notStrictEqual(registry.get('independent'), undefined, 'container-releases-2 #18: unreadable input cannot block an independent release');
      deepStrictEqual(registry.status(), { state: 'error', errorCode: 'releases_unavailable' }, 'container-releases-2 #13: a failed metadata read makes the catalog unavailable');
      strictEqual(registry.get('linked'), lifecycle, 'container-releases-2 #14: keep the active release');
      deepStrictEqual(incidents, [['releases_unavailable', failure]], 'container-releases-2 #15');
    } finally {
      unreadable.mock.restore();
      syncBuiltinESMExports();
    }

    await registry.scan();
    strictEqual(registry.status().state, 'ready', 'container-releases-2 #31: the catalog recovers when metadata is readable');
    await rm(join(releases, 'withdrawn.json'));
    await rename(join(releases, 'current.json'), join(releases, 'current.hidden'));
    await writeFile(join(releases, 'published.json'), EMPTY_MANIFEST);
    await registry.scan();
    notStrictEqual(registry.get('published'), undefined, 'container-releases-2 #20: other releases still load');
    strictEqual(registry.status().state, 'error', 'container-releases-2 #32: a lost symlink target makes the catalog unavailable');
    strictEqual(registry.get('linked'), lifecycle, 'container-releases-2 #19: a listed link lost its target');
    strictEqual(registry.get('previous'), undefined, 'container-releases-3 #12: a lost target cannot undo expiry');
    strictEqual(registry.get('withdrawn'), undefined, 'container-releases-2 #21: a missing manifest withdraws its release even while an existing marker cannot be read');

    await writeFile(join(releases, 'linked.retired.100'), '');
    await registry.scan();
    strictEqual(registry.get('linked'), undefined, 'container-releases-3 #13: a readable retirement marker still applies when the manifest target is unavailable');

    await checkQueuedLink();
    await checkRetirementOnRestart();
    await checkManifestRetry();
  }
} finally {
  registry.stop();
  try {
    await rm(directory, { recursive: true, force: true });
  } catch (error) {
    console.warn(`could not remove ${ directory }: ${ error.message }`);
  }
}

const unavailable = createReleases({
  directory: join(directory, 'never-published'),
  retentionSeconds: 60,
  createLifecycle() { throw new Error('unexpected lifecycle'); },
  log() { throw new Error('fixture logging failed'); },
});
try {
  await unavailable.start();
  deepStrictEqual(unavailable.status(), { state: 'error', errorCode: 'releases_unavailable' }, 'container-releases-2 #11: failed logging cannot hide a directory error');
} finally {
  unavailable.stop();
}
