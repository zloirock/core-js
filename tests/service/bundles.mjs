import { deepStrictEqual, ok, rejects, strictEqual, throws } from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { syncBuiltinESMExports } from 'node:module';
import { mock } from 'node:test';
import timers from 'node:timers/promises';
import { promisify } from 'node:util';
import zlib, { brotliDecompress, gunzip } from 'node:zlib';
import createService from '@core-js/service';
import createContainerService from '@core-js/service/container';
import createWarn from '../../packages/core-js-service/internals/infrastructure/warn.js';
import createRuntime from '../../packages/core-js-service/service.js';
import createBundles from '../../packages/core-js-service/internals/infrastructure/bundles.js';
import { COMPRESSION_DEFAULT } from '../../packages/core-js-service/config.js';
import { cacheEntries, generationFolder, generationName, readOrder, setOrder } from './cache-fixtures.mjs';

const { mkdir, mkdtemp, readdir, readFile, rename, rm, symlink, utimes, writeFile } = fs.promises;
const { join } = path;
const { tmpdir } = os;

const decompress = promisify(gunzip);
const decompressBrotli = promisify(brotliDecompress);
const decoder = new TextDecoder('utf-8', { ignoreBOM: true });
const SCRIPT = '!function () { \'use strict\'; var polyfilled = true; }();\n';
const GENERATION = 'a1b2c3d4e5f60718';
const NEXT = '00112233445566aa';
const THIRD = 'ffeeddccbbaa9988';
const FIRST_NAME = generationName(GENERATION);
const NEXT_NAME = generationName(NEXT);
const THIRD_NAME = generationName(THIRD);
const sample = { modules: [], script: SCRIPT };

function warnings() {
  const reported = [];
  return { reported, warn: (condition, message) => reported.push([condition, message]) };
}

const memoryWarnings = warnings();
const memory = createBundles({ generation: GENERATION, compression: COMPRESSION_DEFAULT, warn: memoryWarnings.warn });

strictEqual(await memory.has('nothing'), false, 'bundles-4 #51');
strictEqual(await memory.get('nothing', 'identity'), null, 'bundles-1 #8');
strictEqual(await memory.modules('nothing'), null, 'bundles-1 #9');

await checkPublication();
await checkStoredBuffers();
await memory.put('abc', { modules: ['es.array.at'], script: SCRIPT });

strictEqual(memory.generation, GENERATION, 'bundles-1: expose the generation without a directory');
await memory.activate();
strictEqual(await memory.complete(), false, 'bundles-4: no disk confirmation in memory');
deepStrictEqual(await memory.prune(), [], 'bundles-4: no disk cleanup in memory');
deepStrictEqual(memoryWarnings.reported, [], 'bundles-2: memory-only storage needs no warning');
strictEqual(await memory.has('abc'), true, 'bundles-4 #52');
const identity = await memory.get('abc', 'identity');
ok(identity instanceof Uint8Array, 'bundles-1 #1');
strictEqual(decoder.decode(identity), SCRIPT, 'bundles-1 #2');
identity.fill(0);
strictEqual(decoder.decode(await memory.get('abc', 'identity')), SCRIPT, 'bundles-5 #22');
deepStrictEqual(await memory.modules('abc'), ['es.array.at'], 'bundles-1 #10');
ok(Object.isFrozen(await memory.modules('abc')), 'bundles-1 #11');

deepStrictEqual(memory.encodings, ['identity', 'gzip'], 'bundles-1 #14');
strictEqual((await decompress(await memory.get('abc', 'gzip'))).toString('utf8'), SCRIPT, 'the gzip representation decodes to the source script');
strictEqual(await memory.get('abc', 'br'), null, 'bundles-1 #12');

const withBrotli = createBundles({ generation: GENERATION, compression: { ...COMPRESSION_DEFAULT, br: {} }, warn: warnings().warn });

const compressedOnly = createBundles({ generation: GENERATION, compression: { gzip: {} }, warn: warnings().warn });

throws(() => compressedOnly.encodings.pop(), TypeError, 'bundles-1 #6');
await compressedOnly.put('abc', { modules: [], script: SCRIPT });

deepStrictEqual(compressedOnly.encodings, ['gzip'], 'bundles-1 #3');
strictEqual(await compressedOnly.get('abc', 'identity'), null, 'bundles-1 #4');
ok(await compressedOnly.get('abc', 'gzip') instanceof Uint8Array, 'bundles-1 #5');

await withBrotli.put('abc', { modules: [], script: SCRIPT });
deepStrictEqual(withBrotli.encodings, ['identity', 'gzip', 'br'], 'bundles-1 #15');
ok(await withBrotli.get('abc', 'br') instanceof Uint8Array, 'bundles-1 #13');

const withInfo = createService({
  scope: ['es.array.at'],
  targets: { ie: '11' },
  compression: { identity: true, gzip: { level: 0, info: true }, br: { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 1 }, info: true } },
});
await withInfo.start().warmed;
strictEqual(withInfo.bundles.generation, withInfo.plan.generation, 'bundles-1: expose the plan generation');
const baselineId = withInfo.plan.baseline.bundleId;
const baselineBytes = await withInfo.bundles.get(baselineId, 'identity');
const gzipBytes = await withInfo.bundles.get(baselineId, 'gzip');
const brotliBytes = await withInfo.bundles.get(baselineId, 'br');
const expectedBrotli = await promisify(zlib.brotliCompress)(baselineBytes, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 1 } });
strictEqual(Buffer.compare(gzipBytes, await promisify(zlib.gzip)(baselineBytes, { level: 0 })), 0, 'configure-4: apply the gzip level');
strictEqual(Buffer.compare(brotliBytes, expectedBrotli), 0, 'configure-4: apply the Brotli quality');
strictEqual(Buffer.compare(await decompress(gzipBytes), baselineBytes), 0, 'bundles-5 #20');
strictEqual(Buffer.compare(await decompressBrotli(brotliBytes), baselineBytes), 0, 'bundles-5 #21');

const directory = await mkdtemp(path.resolve(tmpdir(), 'core-js-service-'));
const generations = join(directory, 'core-js-service');

try {
  await checkRestartAndRetention();
  await checkCacheIsolation();
  if (path.sep === '/') await checkMissingParent();
  await checkInterruptedFiles();
  await checkContainerRollback();
  await checkUnorderedCopies();
  await checkReadDelays();
  await checkPersistentLocks();
  await checkIndependentLocks();
  await checkLinkedGeneration();
  await checkCompressedBundles();
  await checkRetainedEncodings();
  await checkDelayedRetainedEncoding();
  await checkCorruptRepresentations();
  await checkConcurrentWrites();
  await checkConcurrentRecovery();
  await checkDiskFailure();
  await checkActivationFailure();
  await checkActivationRecovery();
  await checkRollbackAfterFailedActivation();
  await checkRemovedEmptyGeneration();
  await checkUnpublishedGenerations();
  await checkDamagedMetadata();
  await checkIncompleteMetadata();
  for (const method of [undefined, 'lstat', 'readdir']) await checkRecreatedRollback(method);
  await checkRecoveredAccess();
  await checkPartialDeployment();
  await checkFailedRollback();
  await checkCompletionFailure();
  await checkCompleteRetention();
  await checkCompletionOnReuse();
  await checkOrderRecovery();
  await checkDiscoveryFailures();
  await checkBundleReads();
  await checkUnnecessaryReads();
  await checkRetainedGzip();
  await checkIncompleteListing();
  await checkUnlistedGeneration();
  await checkActivationReads();
  await checkInaccessibleGeneration();
  for (const group of ['fresh', 'interrupted', 'both']) await checkBlockedRemoval(group);
  await checkVanishingTemporaryFile();
  await checkRetentionOrder();
  await checkClockRollback();
  await checkInvalidOrder();
  await checkDuplicateActivation();
  await checkLostOrderRollback();
  await checkIncompleteWrite();
  await checkTransientFailure();
  await checkCrossDeviceRemoval();
  await checkBusyDirectories();
} finally {
  try {
    await rm(directory, { force: true, recursive: true });
  } catch (error) {
    console.warn(`could not remove ${ directory }: ${ error.message }`);
  }
}

async function checkPublication() {
  const plannedModules = new Map([['abc', sample.modules]]);
  const started = Promise.withResolvers();
  const { gzip } = zlib;
  const delay = mock.method(zlib, 'gzip', (...args) => started.resolve(() => gzip(...args)));
  syncBuiltinESMExports();
  try {
    // The store captures the compressor when its module loads.
    const { default: createStore } = await import('../../packages/core-js-service/internals/infrastructure/bundles.js?paused');
    const cache = createStore({ generation: GENERATION, plannedModules, compression: COMPRESSION_DEFAULT, warn: warnings().warn });
    const publishing = cache.put('abc', sample);
    const resume = await Promise.race([started.promise, publishing]);
    try {
      strictEqual(await cache.get('abc', 'identity'), null, 'bundles-1: identity stays private until compression finishes');
      strictEqual(await cache.has('abc'), false, 'bundles-1: a partial bundle is unavailable');
    } finally {
      resume?.();
      await publishing;
    }
    strictEqual(await cache.has('abc'), true, 'bundles-1: publish after compression');
    strictEqual(decoder.decode(await decompress(await cache.get('abc', 'gzip'))), SCRIPT, 'bundles-1: publish the complete gzip');
  } finally {
    delay.mock.restore();
    syncBuiltinESMExports();
  }

  const failed = createBundles({ generation: GENERATION, plannedModules, compression: { identity: {}, gzip: { maxOutputLength: 1 } }, warn: warnings().warn });
  await rejects(failed.put('abc', sample), { code: 'ERR_BUFFER_TOO_LARGE' }, 'bundles-1: report compression failure');
  strictEqual(await failed.has('abc'), false, 'bundles-1: a failed compression cannot publish a planned bundle');
  strictEqual(await failed.get('abc', 'identity'), null, 'bundles-1: no partial identity after failure');
  strictEqual(await failed.modules('abc'), null, 'bundles-1: no metadata after failure');
}

async function checkStoredBuffers() {
  const chunkSize = 256 * 1024;
  const compression = { identity: {}, gzip: { chunkSize }, br: { chunkSize, info: true } };
  const cache = createBundles({ generation: GENERATION, compression, warn: warnings().warn });
  const buffers = new Set();
  for (let i = 0; i < 8; i++) {
    const id = String(i);
    await cache.put(id, sample);
    const representations = await cache.getRepresentations(id);
    strictEqual(representations.size, 3, 'bundles-1: keep all three representations');
    for (const { bytes } of representations.values()) buffers.add(bytes.buffer);
  }
  const retained = [...buffers].reduce((size, buffer) => size + buffer.byteLength, 0);
  ok(retained < chunkSize, 'bundles-1: small scripts do not retain the compressor output chunks');
}

function store(options = {}) {
  return createBundles({ directory, generation: GENERATION, compression: COMPRESSION_DEFAULT, retain: 1, warn: warnings().warn, ...options });
}

async function checkRestartAndRetention() {
  const initialWarnings = warnings();
  const disk = store({ warn: initialWarnings.warn });
  deepStrictEqual(await disk.prune(), [], 'bundles-4 #71');
  deepStrictEqual(initialWarnings.reported, [], 'bundles-4 #72: nothing to prune before the first write');

  await disk.put('abc', { modules: ['es.array.at'], script: SCRIPT });

  deepStrictEqual(await cacheEntries(generations), [FIRST_NAME], 'bundles-4: create one generation');
  const firstFolder = generationFolder(generations, GENERATION);
  deepStrictEqual((await readdir(firstFolder)).toSorted(), ['abc.js', 'abc.js.gz', 'abc.json'], 'bundles-3 #1');
  const { digests } = JSON.parse(await readFile(join(firstFolder, 'abc.json')));
  strictEqual(digests.identity, createHash('sha256').update(SCRIPT).digest('base64url'), 'bundles-5 #24');

  const restarted = store();

  strictEqual(await restarted.has('abc'), true, 'bundles-4 #53');
  strictEqual(decoder.decode(await restarted.get('abc', 'identity')), SCRIPT, 'bundles-2 #1');
  deepStrictEqual(await restarted.modules('abc'), ['es.array.at'], 'bundles-2 #2');
  for (const encoding of disk.encodings) {
    deepStrictEqual((await restarted.getRepresentations('abc')).get(encoding), (await disk.getRepresentations('abc')).get(encoding), 'bundles-5 #1');
  }
  strictEqual(await restarted.has('missing'), false, 'bundles-4 #54');

  await disk.put('ghi', { modules: [], script: SCRIPT });

  const next = store({ generation: NEXT });

  strictEqual(decoder.decode(await next.get('abc', 'identity')), SCRIPT, 'bundles-4: load a retained script');
  deepStrictEqual(await next.modules('abc'), ['es.array.at'], 'bundles-4 #3');
  strictEqual(await next.has('abc'), false, 'bundles-4 #4');
  strictEqual(await next.getRepresentations('abc', true), null, 'get-bundle-1 #21: a retained copy does not make a planned bundle ready');

  await next.put('abc', { modules: ['es.array.at'], script: SCRIPT });

  strictEqual(await next.has('abc'), true, 'bundles-4 #5');
  const nextFolder = generationFolder(generations, NEXT);
  deepStrictEqual((await readdir(nextFolder)).toSorted(), ['abc.js', 'abc.js.gz', 'abc.json'], 'bundles-4 #6');

  const valid = await readFile(join(nextFolder, 'abc.json'));
  const { digests: validDigests } = JSON.parse(valid);
  for (const metadata of [
    '{',
    '{"written":"by something else"}',
    '{"modules":[{}]}',
    '{"modules":["es.array.at"]}',
    JSON.stringify({ digests: validDigests }),
    JSON.stringify({ modules: [{}], digests: validDigests }),
  ]) {
    await writeFile(join(nextFolder, 'abc.json'), metadata);
    const recovered = store({ generation: NEXT });
    strictEqual(await recovered.has('abc'), false, 'bundles-4 #6a');
    strictEqual(decoder.decode(await recovered.get('abc', 'identity')), SCRIPT, 'bundles-4 #38');
  }
  await writeFile(join(nextFolder, 'abc.json'), valid);
  strictEqual(await store({ generation: NEXT }).has('abc'), true, 'bundles-4 #6b');

  await store({ generation: THIRD }).put('older', sample);
  await setOrder(generations, [NEXT, GENERATION, THIRD]);
  await mkdir(join(generations, 'somebody-elses-directory'));

  deepStrictEqual(await store({ generation: NEXT }).prune(), [THIRD], 'bundles-4 #7');
  deepStrictEqual((await cacheEntries(generations)).toSorted(), [FIRST_NAME, NEXT_NAME, 'somebody-elses-directory'].toSorted(), 'bundles-4 #8');

  const unlimited = store({ generation: NEXT, retain: null });
  deepStrictEqual(await unlimited.prune(), [], 'bundles-4 #9');
  ok(await unlimited.get('ghi', 'identity'), 'bundles-4 #81');

  await setOrder(generations, [NEXT]);
  const alone = store({ generation: NEXT, retain: 0 });

  strictEqual(await alone.get('ghi', 'identity'), null, 'bundles-4 #10');
  deepStrictEqual(await alone.prune(), [GENERATION], 'bundles-4 #11');
  deepStrictEqual((await cacheEntries(generations)).toSorted(), [NEXT_NAME, 'somebody-elses-directory'].toSorted(), 'bundles-4 #42');
  ok(await restarted.getRepresentations('abc', true), 'bundles-2: discover the stored representations after restart');
  strictEqual(decoder.decode(await store({ generation: NEXT }).get('abc', 'identity')), SCRIPT, 'bundles-4 #12');
}

async function checkCacheIsolation() {
  // Unrelated build assets can also live under a 16-digit hash.
  const cache = join(directory, 'cache');
  const assets = join(cache, THIRD);
  await store({ directory: cache }).put('abc', { modules: [], script: SCRIPT });
  const root = join(cache, 'core-js-service');
  const folder = generationFolder(root, GENERATION);

  await mkdir(assets);
  await writeFile(join(assets, 'app.js'), SCRIPT);
  await writeFile(join(assets, 'app.json'), '{}');

  const legacy = join(cache, GENERATION);
  await mkdir(legacy);
  await writeFile(join(legacy, 'vendor.js'), SCRIPT);
  await writeFile(join(legacy, 'vendor.json'), JSON.stringify({ modules: ['es.array.at'] }));
  await writeFile(join(legacy, '.activated'), String(Date.now()));
  const current = store({ directory: cache, generation: NEXT });
  for (const id of ['../../vendor', '..\\..\\vendor']) {
    await rejects(current.put(id, { modules: [], script: SCRIPT }), TypeError, 'bundles-4 #69');
  }
  strictEqual(await store({ directory: cache, retain: null }).modules('vendor'), null, 'bundles-4 #67');
  deepStrictEqual(await current.modules('abc'), [], 'bundles-4 #59');
  deepStrictEqual(await current.prune(), [], 'bundles-4 #60: no cleanup before the first write');
  // An interrupted write can leave scripts without their JSON sidecar.
  await rm(join(folder, 'abc.json'));
  await current.put('abc', { modules: [], script: SCRIPT });
  await current.activate();
  deepStrictEqual(await store({ directory: cache, generation: NEXT, retain: 0 }).prune(), [GENERATION], 'bundles-4 #61');
  strictEqual(await readFile(join(assets, 'app.js'), 'utf8'), SCRIPT, 'bundles-4 #62');
  strictEqual(await readFile(join(assets, 'app.json'), 'utf8'), '{}', 'bundles-4 #63');
  deepStrictEqual((await readdir(legacy)).toSorted(), ['.activated', 'vendor.js', 'vendor.json'], 'bundles-4 #68');

  await rename(legacy, join(root, GENERATION));
  strictEqual(await store({ directory: cache, retain: null }).modules('vendor'), null, 'bundles-4 #70');

  await current.put('abc', { modules: [], script: SCRIPT });
  await current.activate();
  await writeFile(join(generationFolder(root, NEXT), 'notes.txt'), 'discard');
  const last = store({ directory: cache, retain: 0 });
  await last.put('last', sample);
  await last.activate();
  deepStrictEqual(await last.prune(), [NEXT], 'bundles-4 #64');
  deepStrictEqual((await cacheEntries(root)).toSorted(), [GENERATION, FIRST_NAME], 'bundles-4 #65');
  strictEqual(await store({ directory: cache, generation: NEXT }).has('abc'), false, 'bundles-4 #66');
}

async function checkMissingParent() {
  const parent = join(directory, 'missing-parent');
  await mkdir(join(parent, 'cache'), { recursive: true });
  const options = { directory: `${ parent }/dist/../cache`, targets: { ie: '11' }, scope: ['es.array.at'] };
  const initial = createService(options);
  await initial.start().warmed;
  deepStrictEqual(await readdir(parent), ['cache'], 'bundles-2: cold start only writes inside the cache');
  const link = join(directory, 'parent-link');
  await mkdir(join(parent, 'child'));
  await symlink(join(parent, 'child'), link);
  const nextOptions = { ...options, directory: `${ link }/../dist/../cache`, scope: ['es.promise.try'] };
  const next = createService(nextOptions);
  await checkRetainedResponse(initial, next, 'gzip');
  ok(!(await readdir(parent)).includes('dist'), 'bundles-2: reading cached scripts creates no directories');
  await next.start().warmed;
  await checkRetainedResponse(initial, createService(nextOptions), 'gzip');
}

async function checkContainerRollback() {
  const cache = join(directory, 'container-rollback');
  const options = { directory: cache, delivery: 'fixed', targets: { ie: '11' } };
  const first = { ...options, scope: ['es.array.at'] };
  const second = { ...options, scope: ['es.promise.try'] };
  const initial = createContainerService(first);
  await initial.start().warmed;
  const id = initial.plan.baseline.bundleId;
  const root = join(cache, 'core-js-service');
  const folder = generationFolder(root, initial.plan.generation);
  const next = createContainerService(second);
  await next.start().warmed;
  strictEqual(await next.bundles.get(id, 'identity'), null, 'bundles-2: fixed container skips old scripts in memory');
  for (const delivery of ['fixed', 'bundle']) {
    await checkRetainedResponse(initial, createService({ ...second, delivery }), 'gzip');
  }
  const rollback = createContainerService(first);
  const { ready, warmed } = rollback.start();
  strictEqual(await ready, false, 'bundles-2: reuse the rollback baseline from disk');
  await warmed;
  await checkRetainedResponse(initial, rollback, 'gzip');
  await createContainerService(second).start().warmed;
  await writeFile(join(folder, `${ id }.js`), 'damaged');
  const repair = createContainerService(first).start();
  strictEqual(await repair.ready, true, 'bundles-2: rebuild damaged rollback scripts');
  await repair.warmed;
  await createContainerService(second).start().warmed;
  await createContainerService({ ...options, scope: [] }).start().warmed;
  ok(!(await cacheEntries(root)).includes(generationName(initial.plan.generation)), 'bundles-4: prune an expired rollback');
}

async function checkInterruptedFiles() {
  const cache = join(directory, 'interrupted-files');
  const options = { directory: cache, scope: [], targets: { ie: '11' } };
  const initial = createService(options);
  await initial.start().warmed;
  const folder = generationFolder(join(cache, 'core-js-service'), initial.plan.generation);
  const id = initial.plan.baseline.bundleId;
  const temporary = `${ id }.js.gz.${ randomUUID() }.tmp`;
  const active = `${ id }.json.${ randomUUID() }.tmp`;
  const unrelated = `notes.js.${ randomUUID() }.tmp`;
  const root = join(cache, 'core-js-service');
  const otherFolders = [`${ NEXT_NAME }.backup`, `${ randomUUID() }.removing.old`, 'notes.removing'];
  for (const name of otherFolders) await mkdir(join(root, name));
  const otherDirectory = `${ id }.js.${ randomUUID() }.tmp`;
  await writeFile(join(folder, temporary), '');
  await writeFile(join(folder, unrelated), '');
  await mkdir(join(folder, otherDirectory));
  await createService({ ...options, retain: null }).start().warmed;
  ok((await readdir(folder)).includes(temporary), 'bundles-4: disabled cleanup leaves temporary files');
  await createService(options).start({ signal: AbortSignal.abort() }).warmed;
  ok((await readdir(folder)).includes(temporary), 'bundles-4: cancellation skips cleanup');
  await withReadFailure({ method: 'lstat', file: join(folder, temporary), persistent: true }, async () => {
    const messages = [];
    await createService({ ...options, warn: message => messages.push(message) }).start().warmed;
    strictEqual(messages.length, 1, 'bundles-4: warn once about the skipped temporary file');
    ok(messages[0].includes('read failed'), 'bundles-4: report why the temporary file was skipped');
    ok(messages[0].includes('cleanup'), 'bundles-4: identify the cleanup failure even without previous generations');
    ok((await readdir(folder)).includes(temporary), 'bundles-4: keep files of unknown type');
  });
  const next = createService({ ...options, scope: ['es.promise.try'] });
  await next.start({ beforeBuckets: () => writeFile(join(folder, active), '') }).warmed;
  const entries = await readdir(root);
  for (const name of otherFolders) ok(entries.includes(name), `bundles-4: preserve unrelated directory ${ name }`);
  const remaining = await readdir(folder);
  ok(!remaining.includes(temporary), 'bundles-4: remove abandoned writes in retained generations');
  for (const name of [active, unrelated, otherDirectory]) ok(remaining.includes(name), `bundles-4: preserve ${ name }`);
}

async function checkUnorderedCopies() {
  const cache = join(directory, 'unordered-copies');
  const root = join(cache, 'core-js-service');
  const options = { directory: cache, scope: ['es.array.at'], targets: { ie: '11' } };
  const sources = [];
  for (const level of [0, 9]) {
    const instance = createService({ ...options, compression: { gzip: { level } } });
    await instance.start().warmed;
    sources.push(instance);
  }
  await rm(join(root, 'order'));
  const expected = sources.find(source => source.plan.generation === sources.map(item => item.plan.generation).sort()[0]);
  await withBothListingOrders(root, async () => {
    const reader = createService({ ...options, scope: [], retain: null });
    await checkRetainedResponse(expected, reader, 'gzip');
  });
}

async function withBothListingOrders(folder, check) {
  for (const reverse of [false, true]) {
    const listing = mock.method(fs.promises, 'readdir', async (name, ...args) => {
      const files = await readdir(name, ...args);
      if (name !== folder) return files;
      files.sort();
      return reverse ? files.reverse() : files;
    });
    syncBuiltinESMExports();
    try {
      await check();
    } finally {
      listing.mock.restore();
      syncBuiltinESMExports();
    }
  }
}

async function checkReadDelays() {
  const cache = join(directory, 'retry-delay');
  const file = join(cache, 'core-js-service', FIRST_NAME, 'one.js');
  await store({ directory: cache }).put('one', sample);
  for (const code of ['EBUSY', 'EPERM', 'EACCES', 'EMFILE', 'ENFILE', 'EIO']) {
    let delayed = false;
    const timer = mock.method(timers, 'setTimeout', async delay => { delayed = delay > 0; });
    syncBuiltinESMExports();
    try {
      await withReadFailure({ method: 'readFile', file, code }, async () => {
        strictEqual(decoder.decode(await store({ directory: cache }).get('one', 'identity')), SCRIPT, 'bundles-4: a delayed read preserves the script');
        strictEqual(delayed, code !== 'EIO', `bundles-2: delay the retry for locks and descriptor exhaustion (${ code })`);
      });
    } finally {
      timer.mock.restore();
      syncBuiltinESMExports();
    }
  }
}

async function checkPersistentLocks() {
  const cache = join(directory, 'persistent-locks');
  const root = join(cache, 'core-js-service');
  const folder = join(root, FIRST_NAME);
  const ids = Array.from({ length: 24 }, (_, index) => String(index));
  const options = { directory: cache, plannedModules: new Map(ids.map(id => [id, []])), compression: { identity: {} } };
  const seed = store(options);
  for (const id of ids) await seed.put(id, sample);
  ok(await seed.complete(), 'bundles-4: start with a confirmed publication');

  async function checkWaits(reason, run) {
    let waits = 0;
    const timer = mock.method(timers, 'setTimeout', async () => { waits++; });
    syncBuiltinESMExports();
    try {
      await run();
      ok(waits > 0, `bundles-2: allow a short lock to clear (${ reason })`);
      ok(waits < ids.length, `bundles-2: bound waits across bundles (${ reason })`);
    } finally {
      timer.mock.restore();
      syncBuiltinESMExports();
    }
  }

  const denied = Object.assign(new Error('denied'), { code: 'EACCES' });
  const reads = mock.method(fs.promises, 'readFile', async (name, ...args) => {
    if (name.endsWith('.json')) throw denied;
    return readFile(name, ...args);
  });
  try {
    await checkWaits('inaccessible metadata', async () => {
      const unreadable = store(options);
      for (const id of ids) strictEqual(await unreadable.has(id), false, 'bundles-4: skip unreadable metadata');
    });
  } finally {
    reads.mock.restore();
    syncBuiltinESMExports();
  }

  await withReadFailure({ method: 'readdir', file: folder, persistent: true, code: 'EACCES' }, async () => {
    await checkWaits('inaccessible directory', async () => {
      const unreadable = store(options);
      for (const id of ids) await unreadable.put(id, sample);
      ok(await unreadable.has('0'), 'bundles-2: serve rebuilt bundles from memory');
    });
  });

  const current = store(options);
  let locked = true;
  let now = 0;
  const clock = mock.method(performance, 'now', () => now);
  const blocked = mock.method(fs.promises, 'rename', async (source, target) => {
    if (locked && target === join(root, 'order')) throw denied;
    if (locked && target === join(folder, 'later.js')) {
      locked = false;
      throw denied;
    }
    return rename(source, target);
  });
  try {
    await checkWaits('locked order file', async () => {
      await Promise.all(ids.map(id => current.put(id, sample)));
      await current.activate();
    });
    ok(await current.has('0'), 'bundles-2: keep serving from memory');
    locked = false;
    await current.put('recovered', sample);
    now += 2000;
    locked = true;
    await checkWaits('new lock after recovery', () => current.put('later', sample));
  } finally {
    clock.mock.restore();
    blocked.mock.restore();
    syncBuiltinESMExports();
  }
  const restarted = store(options);
  ok(await restarted.has('recovered'), 'bundles-2: resume writing when the lock clears');
  ok(await restarted.has('later'), 'bundles-2: recover from a later short lock');
  deepStrictEqual((await readOrder(root)).confirmed, [GENERATION], 'bundles-4: keep the previous confirmation');
}

async function checkIndependentLocks() {
  const cache = join(directory, 'independent-locks');
  const options = { directory: cache, compression: { gzip: {} } };
  const ids = Array.from({ length: 9 }, (_, index) => String(index));
  const seed = store(options);
  const busy = Object.assign(new Error('locked'), { code: 'EBUSY' });
  let activations = 0;
  const publish = mock.method(fs.promises, 'rename', async (from, to) => {
    await rename(from, to);
    if (path.basename(to) === 'order') activations++;
  });
  syncBuiltinESMExports();
  try {
    await Promise.all(ids.map(id => seed.put(id, sample)));
    strictEqual(activations, 1, 'bundles-4: concurrent writes publish one activation');
  } finally {
    publish.mock.restore();
    syncBuiltinESMExports();
  }

  // Keep the first files locked, then allow the last one to recover during a wait.
  const blocked = new Set();
  let recovering;
  let released = false;
  const timer = mock.method(timers, 'setTimeout', async () => { if (recovering) released = true; });
  const read = mock.method(fs.promises, 'readFile', async name => {
    if (name.endsWith('.js.gz')) {
      if (blocked.size < ids.length - 1) blocked.add(name);
      if (blocked.has(name)) throw busy;
      recovering = path.basename(name, '.js.gz');
      if (!released) throw busy;
    }
    return readFile(name);
  });
  syncBuiltinESMExports();
  try {
    const next = store({ ...options, generation: NEXT, retain: 1 });
    await next.has('0');
    ok(recovering, 'bundles-2: reach the last locked file');
    deepStrictEqual(await next.get(recovering, 'gzip'), await seed.get(recovering, 'gzip'), 'bundles-4: recover a briefly locked script after persistent failures');
  } finally {
    timer.mock.restore();
    read.mock.restore();
    syncBuiltinESMExports();
  }
}

async function checkLinkedGeneration() {
  const cache = join(directory, 'linked');
  const root = join(cache, 'core-js-service');
  const external = join(directory, 'external');
  await store({ directory: external }).put('outside', sample);
  const target = generationFolder(join(external, 'core-js-service'), GENERATION);
  const original = await readOrder(join(external, 'core-js-service'));
  await mkdir(root, { recursive: true });
  await symlink(target, generationFolder(root, GENERATION), 'junction');
  const reader = store({ directory: cache, generation: NEXT });
  strictEqual(await reader.modules('outside'), null, 'bundles-4: skip linked generations');

  const { warn, reported } = warnings();
  const writer = store({ directory: cache, warn });
  await writer.put('inside', sample);
  await writer.activate();
  strictEqual(await writer.has('inside'), true, 'bundles-2: keep the new bundle in memory');
  strictEqual(await writer.complete(), false, 'bundles-4: do not publish through a directory link');
  deepStrictEqual(reported.map(([code]) => code), ['bundles:no-disk', 'bundles:no-activation'], 'bundles-2: report blocked writes');
  deepStrictEqual(await readOrder(join(external, 'core-js-service')), original, 'bundles-4: leave the linked state alone');
  strictEqual((await readdir(target)).includes('inside.json'), false, 'bundles-4: no writes outside the cache');

  await reader.put('old', sample);
  await symlink(target, join(root, NEXT_NAME, 'linked'), 'junction');
  const replacement = store({ directory: cache, generation: THIRD, retain: 0 });
  await replacement.put('new', sample);
  deepStrictEqual(await replacement.prune(), [NEXT], 'bundles-4: remove a generation containing a link');
  strictEqual(await readFile(join(target, 'outside.js'), 'utf8'), SCRIPT, 'bundles-4: leave the target of the link intact');
}

async function checkCompressedBundles() {
  for (const compression of [{ gzip: {} }, { br: {} }, { gzip: {}, br: {} }]) {
    const compressedDirectory = join(directory, Object.keys(compression).join('-'));
    const compressed = store({ directory: compressedDirectory, compression });
    await compressed.put('abc', { modules: [], script: SCRIPT });
    const reloaded = store({ directory: compressedDirectory, compression });
    strictEqual(await reloaded.has('abc'), true, 'bundles-4 #15');
    for (const encoding of compressed.encodings) {
      deepStrictEqual((await reloaded.getRepresentations('abc')).get(encoding), (await compressed.getRepresentations('abc')).get(encoding), 'bundles-5 #2');
    }
  }
}

async function checkRetainedEncodings() {
  // Two retained generations share an ID but use different gzip levels.
  const variants = { directory: join(directory, 'variants'), retain: 2 };
  const first = store({ ...variants, compression: { identity: {}, gzip: { level: 0 } } });
  const source = { modules: ['es.array.at'], script: SCRIPT };
  await first.put('abc', source);
  const second = store({ ...variants, generation: NEXT, compression: { gzip: { level: 9 } } });
  await second.put('abc', source);
  const root = join(variants.directory, 'core-js-service');
  const folder = generationFolder(root, NEXT);

  const { warn: reportRead, reported: readErrors } = warnings();
  const redundant = join(generationFolder(root, GENERATION), 'abc.js.gz');
  const read = mock.method(fs.promises, 'readFile', async (path, ...args) => {
    if (path === redundant) throw Object.assign(new Error('unreadable older copy'), { code: 'EIO' });
    return readFile(path, ...args);
  });
  syncBuiltinESMExports();
  const retained = store({ ...variants, generation: THIRD, warn: reportRead });
  try {
    ok(await retained.get('abc', 'gzip'), 'bundles-4: keep the readable newer encoding');
    deepStrictEqual(readErrors, [], 'bundles-4: an unused older copy cannot mask a later read failure');
  } finally {
    read.mock.restore();
    syncBuiltinESMExports();
  }
  strictEqual(Buffer.compare(await retained.get('abc', 'gzip'), await second.get('abc', 'gzip')), 0, 'bundles-4 #33');
  strictEqual(Buffer.compare(await retained.get('abc', 'identity'), await first.get('abc', 'identity')), 0, 'bundles-4 #34');
  strictEqual(await retained.has('abc'), false, 'bundles-4 #35');
  await writeFile(join(folder, 'abc.js.gz'), 'corrupt');
  const repaired = store({ ...variants, generation: THIRD });
  strictEqual(Buffer.compare(await repaired.get('abc', 'gzip'), await first.get('abc', 'gzip')), 0, 'bundles-5 #23');

  const temporary = `order.${ randomUUID() }.tmp`;
  await writeFile(join(root, temporary), 'partial');
  const interrupted = `${ randomUUID() }.removing`;
  await mkdir(join(root, interrupted));
  const kept = warnings();
  const withinLimit = store({ ...variants, generation: THIRD, warn: kept.warn });
  await withinLimit.put('def', source);
  deepStrictEqual(await withinLimit.prune(), [], 'bundles-4 #43');
  deepStrictEqual(kept.reported, [], 'bundles-4 #44');
  strictEqual((await cacheEntries(root)).includes(interrupted), false, 'bundles-4: cleanup ran within the retention limit');
  await setOrder(root, [THIRD, GENERATION]);
  ok(!(await readdir(root)).includes(temporary), 'bundles-4: clean up interrupted order writes');
  const overLimit = warnings();
  const afterOrderLoss = store({ ...variants, generation: THIRD, retain: 1, warn: overLimit.warn });
  strictEqual(decoder.decode(await afterOrderLoss.get('abc', 'identity')), SCRIPT, 'bundles-4 #39');
  await afterOrderLoss.put('def', source);
  deepStrictEqual(await afterOrderLoss.prune(), [], 'bundles-4 #40');
  deepStrictEqual(overLimit.reported.map(([condition]) => condition), ['bundles:no-order'], 'bundles-4 #45');
  deepStrictEqual((await cacheEntries(root)).toSorted(), [FIRST_NAME, NEXT_NAME, THIRD_NAME].toSorted(), 'bundles-4 #41');
}

async function checkDelayedRetainedEncoding() {
  const cache = join(directory, 'delayed-encoding');
  await store({ directory: cache }).put('oldest', sample);
  const previous = store({ directory: cache, generation: NEXT });
  await previous.put('abc', sample);
  await previous.put('other', sample);
  const options = { directory: cache, generation: THIRD, compression: { gzip: {} }, plannedModules: new Map([['abc', []]]) };
  await store(options).put('abc', sample);

  const folder = join(cache, 'core-js-service', NEXT_NAME);
  await withReadFailure({ method: 'readFile', file: join(folder, 'abc.json'), code: 'EBUSY' }, async () => {
    await withBothListingOrders(folder, async () => {
      const reopened = store(options);
      strictEqual(await reopened.has('abc'), true, 'bundles-4: load the complete gzip-only bundle');
      strictEqual(await reopened.get('abc', 'identity'), null, 'bundles-4: a delayed read cannot add an unconfigured encoding');
      strictEqual(decoder.decode(await reopened.get('other', 'identity')), SCRIPT, 'bundles-4: keep the previous bundle available');
    });
  });
}

async function checkCorruptRepresentations() {
  const checked = { directory: join(directory, 'integrity'), compression: { ...COMPRESSION_DEFAULT, br: {} } };
  const written = store(checked);
  for (const [extension, label] of [['.js', 'bundles-5 #3'], ['.js.gz', 'bundles-5 #4'], ['.js.br', 'bundles-5 #5']]) {
    await written.put('abc', { modules: [], script: SCRIPT });
    const file = join(generationFolder(join(checked.directory, 'core-js-service'), GENERATION), `abc${ extension }`);
    const bytes = await readFile(file);
    bytes[0] ^= 1;
    await writeFile(file, bytes);
    strictEqual(await store(checked).has('abc'), false, label);
    if (extension === '.js') {
      const { warn, reported } = warnings();
      await withReadFailure({ method: 'readFile', file: `${ file }.gz`, persistent: true }, async () => {
        const unplanned = warnings();
        await store({ ...checked, warn: unplanned.warn }).get('abc', 'gzip');
        strictEqual(unplanned.reported[0]?.[0], 'bundles:no-read', 'bundles-5: an unplanned ID can use other encodings');
        const planned = store({ ...checked, plannedModules: new Map([['abc', sample.modules]]), warn });
        strictEqual(await planned.get('abc', 'gzip'), null, 'bundles-5: reject the entire damaged planned bundle');
        strictEqual(await planned.modules('abc'), null, 'bundles-5: reject its metadata too');
      });
      deepStrictEqual(reported, [], 'bundles-5: no read warning for an already rejected bundle');
    }
  }

  await writeFile(join(generationFolder(join(checked.directory, 'core-js-service'), GENERATION), 'abc.json'), 'null');
  strictEqual(await store(checked).modules('abc'), null, 'bundles-5: ignore a null sidecar');

  await written.put('def', { modules: [], script: SCRIPT });
  const identityFile = join(generationFolder(join(checked.directory, 'core-js-service'), GENERATION), 'def.js');
  await rm(identityFile);
  await mkdir(identityFile);
  const partial = store({ ...checked, generation: NEXT });
  strictEqual(await store(checked).has('def'), false, 'bundles-5 #6');
  strictEqual(Buffer.compare(await partial.get('def', 'gzip'), await written.get('def', 'gzip')), 0, 'bundles-5 #7');
}

async function checkConcurrentWrites() {
  const sharedDirectory = join(directory, 'shared');
  const sharedWarn = warnings();
  const shared = { directory: sharedDirectory, warn: sharedWarn.warn };
  const bundle = { modules: ['es.array.at'], script: SCRIPT };
  const parallel = store(shared);
  await Promise.all([parallel.put('abc', bundle), parallel.put('abc', bundle)]);
  deepStrictEqual(sharedWarn.reported, [], 'bundles-3 #2');
  const published = generationFolder(join(sharedDirectory, 'core-js-service'), GENERATION);
  deepStrictEqual((await readdir(published)).toSorted(), ['abc.js', 'abc.js.gz', 'abc.json'], 'bundles-3 #3');
  strictEqual(decoder.decode(await store(shared).get('abc', 'identity')), SCRIPT, 'bundles-3 #4');

  const writer = store(shared);
  await writer.put('abc', bundle);
  await writer.put('def', { modules: [], script: '' });
  for (const reader of [writer, store(shared)]) {
    strictEqual(decoder.decode(await reader.get('abc', 'identity')), SCRIPT, 'bundles-4 #16');
    deepStrictEqual(await reader.modules('abc'), bundle.modules, 'bundles-4 #17');
    ok(Object.isFrozen(await reader.modules('abc')), 'bundles-1: immutable module list after a restart');
    strictEqual((await reader.get('def', 'identity')).length, 0, 'bundles-4 #18');
    deepStrictEqual(await reader.modules('def'), [], 'bundles-4 #49');
  }
}

async function checkConcurrentRecovery() {
  const cache = join(directory, 'concurrent-recovery');
  const { warn, reported } = warnings();
  const disk = store({ directory: cache, warn, compression: { identity: {} } });
  const failed = mock.method(fs.promises, 'writeFile');
  failed.mock.mockImplementationOnce(() => Promise.reject(Object.assign(new Error('full'), { code: 'ENOSPC' })));
  syncBuiltinESMExports();
  try {
    await Promise.all([disk.put('first', sample), disk.put('second', sample)]);
  } finally {
    failed.mock.restore();
    syncBuiltinESMExports();
  }
  deepStrictEqual(reported.map(([condition]) => condition), ['bundles:no-disk'], 'bundles-2: only the first write failed');
  const reopened = store({ directory: cache, compression: { identity: {} } });
  const recovered = await Promise.all(['first', 'second'].map(id => reopened.has(id)));
  deepStrictEqual(recovered.toSorted(), [false, true], 'bundles-2: a failed write does not block the other bundle');
  for (const id of ['first', 'second']) ok(await disk.has(id), 'bundles-2: both bundles remain in memory');
}

async function checkDiskFailure() {
  // A file blocks directory creation even for a privileged user.
  const parentFile = join(directory, 'file');
  await writeFile(parentFile, '');
  const messages = [];
  const blocked = createBundles({
    directory: join(parentFile, 'nested'),
    generation: GENERATION,
    compression: COMPRESSION_DEFAULT,
    warn: createWarn(message => messages.push(message)),
  });

  await blocked.put('def', { modules: [], script: SCRIPT });

  ok(messages[0].includes('in memory'), 'bundles-2 #3');
  strictEqual(decoder.decode(await blocked.get('def', 'identity')), SCRIPT, 'bundles-2 #4');

  await blocked.put('ghi', { modules: [], script: SCRIPT });
  strictEqual(messages.length, 1, 'bundles-2 #5');
  deepStrictEqual(await blocked.prune(), [], 'bundles-4 #13');
  strictEqual(messages.length, 1, 'bundles-4 #14');

  await blocked.activate();
  await rm(parentFile);
  await blocked.put('recovered', { modules: [], script: SCRIPT });
  strictEqual(await store({ directory: join(parentFile, 'nested') }).has('recovered'), true, 'bundles-2: retry persistence after the parent becomes writable');
}

async function checkActivationFailure() {
  const messages = [];
  const activationOptions = {
    directory: join(directory, 'activation'),
    scope: [],
    targets: { ie: '11' },
    warn: message => messages.push(message),
  };
  const initial = createService(activationOptions);
  await initial.start().warmed;
  const root = join(activationOptions.directory, 'core-js-service');
  const folder = generationFolder(root, initial.plan.generation);
  await rm(join(root, 'order'));
  await mkdir(join(root, 'order'));

  const { service: reopened, bundles } = createRuntime(activationOptions);
  const { ready, warmed } = reopened.start();
  strictEqual(await ready, false, 'bundles-4 #29');
  strictEqual(messages.length, 1, 'bundles-4 #30');
  ok(messages[0].includes('activation'), 'bundles-4 #31');
  await warmed;
  await bundles.put('def', { modules: [], script: SCRIPT });
  strictEqual(decoder.decode(await bundles.get('def', 'identity')), SCRIPT, 'bundles-4 #32: writes remain available in memory');
  ok(!(await readdir(folder)).includes('def.json'), 'bundles-4: do not publish while the order is unreadable');
  await rm(join(root, generationName(initial.plan.generation)), { recursive: true });
  await bundles.put('late', { modules: [], script: SCRIPT });
  deepStrictEqual(await readdir(root), ['order'], 'bundles-4 #87');
}

async function checkActivationRecovery() {
  const target = join(directory, 'full-disk');
  const root = join(target, 'core-js-service');
  const bundle = { modules: [], script: SCRIPT };
  const { warn, reported } = warnings();
  const disk = store({ directory: target, warn });

  // Opening the file succeeds, but the disk runs out of space before the first byte.
  const full = mock.method(fs.promises, 'writeFile', async (file, bytes, options) => {
    await writeFile(file, '', options);
    throw Object.assign(new Error('full'), { code: 'ENOSPC' });
  });
  syncBuiltinESMExports();
  try {
    await disk.put('baseline', bundle);
    await disk.activate();
    await disk.put('first', bundle);
    deepStrictEqual(await readdir(join(root, FIRST_NAME)), [], 'bundles-4 #88: no empty activation marker');
    deepStrictEqual(await readdir(root), [FIRST_NAME], 'bundles-3: a failed order write leaves no temporary file');
  } finally {
    full.mock.restore();
    syncBuiltinESMExports();
  }

  reported.length = 0;
  await disk.put('second', bundle);
  deepStrictEqual(reported, [], 'bundles-4 #89: publication recovers when space is available');
  const folder = generationFolder(root, GENERATION);
  strictEqual((await readOrder(root)).active[0], GENERATION, 'bundles-4 #90');
  deepStrictEqual((await readdir(folder)).filter(file => file.endsWith('.tmp')), [], 'bundles-3: recovery leaves no temporary files');
  const reopened = store({ directory: target });
  strictEqual(await reopened.has('second'), true, 'bundles-2 #7');
  strictEqual(decoder.decode(await reopened.get('second', 'identity')), SCRIPT, 'bundles-2: recovered script survives restart');
  strictEqual(decoder.decode(await decompress(await reopened.get('second', 'gzip'))), SCRIPT, 'bundles-2: recovered gzip survives restart');
}

async function checkRollbackAfterFailedActivation() {
  const cache = join(directory, 'retry-rollback');
  const root = join(cache, 'core-js-service');
  const messages = [];
  const options = { directory: cache, targets: { chrome: '80' }, retain: 1, warn: message => messages.push(message) };
  const first = { ...options, scope: ['es.array.at', 'es.object.group-by'] };
  const initial = createService(first);
  await initial.start().warmed;
  const second = createService({ ...options, scope: ['es.array.at'] });
  await second.start().warmed;

  const { generation, baseline, buckets } = initial.plan;
  const bucket = buckets.find(entry => entry.bundleId !== baseline.bundleId && entry.modules.length);
  await rm(join(generationFolder(root, generation), `${ bucket.bundleId }.js`));
  let full = true;
  const blocked = mock.method(fs.promises, 'rename', async (source, target) => {
    if (full && target === join(root, 'order')) throw Object.assign(new Error('full'), { code: 'ENOSPC' });
    await rename(source, target);
  });
  syncBuiltinESMExports();
  try {
    const { failed } = await createService(first).start({ beforeBuckets() { full = false; } }).warmed;
    deepStrictEqual(failed, [], 'bundles-4: rebuild the missing bucket after disk space returns');
  } finally {
    blocked.mock.restore();
    syncBuiltinESMExports();
  }
  strictEqual(messages.length, 1, 'bundles-4: report the failed rollback activation');
  strictEqual((await readOrder(root)).confirmed[0], second.plan.generation, 'bundles-4: do not confirm after a failed write');

  const next = { ...options, scope: ['es.iterator.concat'] };
  await createService(next).start().warmed;
  await checkRetainedResponse(initial, createService(next), 'gzip');
}

async function checkRemovedEmptyGeneration() {
  const cache = join(directory, 'removed-empty');
  const root = join(cache, 'core-js-service');
  const parent = join(root, FIRST_NAME);
  await mkdir(parent, { recursive: true });

  const disk = store({ directory: cache });
  strictEqual(await disk.has('first'), false, 'bundles-4 #164: discovery saw an empty generation');
  await rm(parent, { recursive: true });
  await disk.put('first', { modules: [], script: SCRIPT });
  deepStrictEqual(await cacheEntries(root), [], 'bundles-4 #165: a late write must not recreate the directory');
  strictEqual(await disk.has('first'), true, 'bundles-2 #9: the bundle is still available in memory');

  await mkdir(parent);
  const recovered = store({ directory: cache, compression: { identity: {}, gzip: {}, br: {} } });
  const published = new Set();
  const move = mock.method(fs.promises, 'rename', async (source, target) => {
    if (path.dirname(source) !== path.dirname(target)) throw Object.assign(new Error('cross-device rename'), { code: 'EXDEV' });
    await rename(source, target);
    published.add(path.basename(target));
  });
  syncBuiltinESMExports();
  try {
    await recovered.put('first', sample);
  } finally {
    move.mock.restore();
    syncBuiltinESMExports();
  }
  deepStrictEqual(published, new Set(['order', 'first.js', 'first.js.gz', 'first.js.br', 'first.json']), 'bundles-3: publish each file in its destination directory');
  deepStrictEqual((await readOrder(root)).active, [GENERATION], 'bundles-4: first write activates an existing empty directory');
  strictEqual(decoder.decode(await store({ directory: cache }).get('first', 'identity')), SCRIPT, 'bundles-4: reuse the first write');
}

async function checkDamagedMetadata() {
  const options = { directory: join(directory, 'damaged-metadata'), targets: { ie: '11' }, retain: 1 };
  const root = join(options.directory, 'core-js-service');
  const first = createService({ ...options, scope: ['es.array.at'] });
  await first.start().warmed;
  const second = createService({ ...options, scope: ['es.array.at'], compression: { gzip: { level: 0 } } });
  await second.start().warmed;
  const id = first.plan.baseline.bundleId;
  strictEqual(second.plan.baseline.bundleId, id, 'bundles-4: both generations serve the same URL');
  const folder = generationFolder(root, second.plan.generation);
  const file = join(folder, `${ id }.json`);
  const metadata = JSON.parse(await readFile(file));
  await writeFile(file, JSON.stringify({ ...metadata, modules: ['es.math.log1p'] }));
  const reopened = createService({ ...options, scope: ['es.array.at'], compression: { gzip: { level: 0 } } });
  ok(await reopened.bundles.has(id), 'bundles-4: valid bytes are reusable');
  deepStrictEqual(await reopened.bundles.modules(id), second.plan.baseline.modules, 'bundles-1: the plan owns the module list');
  ok(Object.isFrozen(await reopened.bundles.modules(id)), 'bundles-1: the reconstructed module list is immutable');
  await writeFile(file, JSON.stringify(metadata));
  const next = { ...options, scope: ['es.promise.try'] };
  const messages = [];
  await withReadFailure({ method: 'readFile', file, persistent: true }, async () => {
    const reader = createService({ ...next, warn: message => messages.push(message) });
    await checkRetainedResponse(first, reader, 'gzip');
    await reader.start().warmed;
  });
  ok(messages.length, 'bundles-4: report the failed metadata read');
  await checkRetainedResponse(second, createService(next), 'gzip');
  await writeFile(join(folder, 'bad.json'), '');
  await withBothListingOrders(folder, () => checkRetainedResponse(second, createService(next), 'gzip'));
  await writeFile(file, '{');
  await checkRetainedResponse(first, createService(next), 'gzip');
  for (const digest of ['', '!'.repeat(43), `${ metadata.digests.gzip.slice(0, -1) }B`]) {
    await writeFile(file, JSON.stringify({ ...metadata, digests: { gzip: digest } }));
    await checkRetainedResponse(first, createService(next), 'gzip');
  }
  const single = createContainerService({ ...next, delivery: 'fixed' });
  strictEqual(await single.bundles.get(id, 'gzip'), null, 'bundles-4: keep old scripts on disk only');
  await single.start().warmed;
  await checkRetainedResponse(first, createService(next), 'gzip');
  ok(!(await cacheEntries(root)).includes(generationName(second.plan.generation)), 'bundles-4: remove the unusable generation');
}

async function checkIncompleteMetadata() {
  const cache = join(directory, 'partial-metadata');
  const root = join(cache, 'core-js-service');
  const folder = join(root, NEXT_NAME);
  const previous = store({ directory: cache, generation: NEXT });
  await previous.put('one', sample);
  await previous.put('two', sample);
  await withBothListingOrders(folder, async () => {
    await store({ directory: cache }).put('older', sample);
    await setOrder(root, [NEXT, GENERATION], [NEXT, GENERATION]);
    await withReadFailure({ method: 'readFile', file: join(folder, 'two.json'), persistent: true }, async () => {
      const current = store({ directory: cache, generation: THIRD });
      await current.put('new', sample);
      strictEqual(decoder.decode(await current.get('one', 'identity')), SCRIPT, 'bundles-4: one readable entry establishes publication');
      deepStrictEqual(await current.prune(), [GENERATION], 'bundles-4: cleanup is independent of metadata read order');
    });
  });
}

async function checkRecreatedRollback(method) {
  const options = { directory: join(directory, `recreated-${ method }`), targets: { ie: '11', chrome: '80' }, retain: 1 };
  const root = join(options.directory, 'core-js-service');
  const previous = createService({ ...options, scope: ['es.object.has-own'] });
  await previous.start().warmed;
  const rollback = { ...options, scope: ['es.array.at'] };
  const id = createService({ ...rollback, directory: null }).plan.generation;
  // The old confirmation survived pruning. A restart then stopped just after mkdir.
  await setOrder(root, [id, previous.plan.generation], [id, previous.plan.generation]);
  const folder = generationFolder(root, id);
  await mkdir(folder);
  let restarted;
  if (method) {
    const messages = [];
    await withReadFailure({ method, file: folder, persistent: true }, async () => {
      restarted = createService({ ...rollback, warn: message => messages.push(message) });
      await restarted.bundles.has(restarted.plan.baseline.bundleId);
    });
    strictEqual(messages.length, 1, 'bundles-2: report the failed scan');
  } else restarted = createService(rollback);
  const controller = new AbortController();
  await restarted.start({ beforeBuckets: () => controller.abort(), signal: controller.signal }).warmed;
  const next = { ...options, scope: ['es.promise.try'] };
  await createService(next).start().warmed;
  await checkRetainedResponse(previous, createService(next), 'identity');
}

async function checkRecoveredAccess() {
  for (const retain of [0, 1]) {
    const cache = join(directory, `recovered-access-${ retain }`);
    const root = join(cache, 'core-js-service');
    for (const generation of [GENERATION, NEXT, THIRD]) await store({ directory: cache, generation }).put('one', sample);
    const { warn, reported } = warnings();
    let current;
    await withReadFailure({ method: 'lstat', file: join(root, THIRD_NAME), persistent: true }, async () => {
      current = store({ directory: cache, generation: THIRD, retain, warn });
      await current.has('one');
    });
    await current.put('one', sample);
    await current.prune();
    deepStrictEqual((await cacheEntries(root)).sort(), (retain ? [NEXT_NAME, THIRD_NAME] : [THIRD_NAME]).sort(), 'bundles-4: cleanup resumes after restoring access');
    deepStrictEqual(reported.map(([code]) => code), ['bundles:no-read'], 'bundles-2: report only the failed read');
  }
}

async function checkUnpublishedGenerations() {
  const bundle = { modules: [], script: SCRIPT };
  for (const retain of [0, 1, null]) {
    const options = { directory: join(directory, `unpublished-${ retain }`), retain };
    const root = join(options.directory, 'core-js-service');
    const previous = store({ ...options, generation: NEXT });
    await previous.put('previous', bundle);
    await previous.activate();

    // A failed retry can leave an empty directory newer than the last successful deployment.
    const empty = join(root, FIRST_NAME);
    await mkdir(empty);
    await setOrder(root, [GENERATION, NEXT]);
    await writeFile(join(empty, 'pending.js'), SCRIPT);
    await store(options).prune();
    ok((await cacheEntries(root)).includes(NEXT_NAME), `bundles-4 #91: retain ${ retain }`);

    const current = store({ ...options, generation: THIRD });
    deepStrictEqual(await current.modules('previous'), retain === 0 ? null : [], `bundles-4 #92: retain ${ retain }`);
    await current.put('current', bundle);
    await current.activate();
    await current.prune();
    strictEqual((await cacheEntries(root)).includes(NEXT_NAME), retain !== 0, `bundles-4 #93: retain ${ retain }`);

    const restarted = store({ ...options, generation: THIRD });
    deepStrictEqual(await restarted.modules('previous'), retain === 0 ? null : [], `bundles-4 #94: retain ${ retain }`);
    await restarted.prune();
    strictEqual((await cacheEntries(root)).includes(FIRST_NAME), retain === null, `bundles-4 #95: retain ${ retain }`);
  }

  const cache = join(directory, 'unpublished-order');
  const root = join(cache, 'core-js-service');
  const empty = generationName('3333333333333333');
  const latest = '2222222222222222';
  for (const generation of [GENERATION, NEXT]) {
    await store({ directory: cache, generation }).put(generation, bundle);
  }
  await mkdir(join(root, empty));
  await setOrder(root, ['3333333333333333', NEXT, GENERATION]);
  const current = store({ directory: cache, generation: THIRD });
  deepStrictEqual(await current.modules(NEXT), [], 'bundles-4 #99');
  strictEqual(await current.modules(GENERATION), null, 'bundles-4 #100');
  await current.put('current', bundle);
  await current.activate();
  deepStrictEqual((await current.prune()).toSorted(), ['3333333333333333', GENERATION], 'bundles-4 #101');
  deepStrictEqual((await cacheEntries(root)).toSorted(), [NEXT_NAME, THIRD_NAME].toSorted(), 'bundles-4 #102');

  const next = store({ directory: cache, generation: latest });
  await next.put('latest', bundle);
  await next.activate();
  deepStrictEqual(await next.prune(), [NEXT], 'bundles-4 #103');
  deepStrictEqual((await cacheEntries(root)).toSorted(), [THIRD_NAME, generationName(latest)].toSorted(), 'bundles-4: expired incomplete generation');
}

async function checkPartialDeployment() {
  const cache = join(directory, 'partial');
  const options = { directory: cache, targets: { ie: '11', chrome: '100' } };
  const previous = createService({ ...options, scope: ['es.string.replace-all'] });
  await previous.start().warmed;
  const oldId = previous.plan.baseline.bundleId;
  const messages = [];
  const partial = createService({ ...options, scope: ['es.array.at', 'es.object.group-by'], warn: message => messages.push(message) });
  const root = join(cache, 'core-js-service');
  const baseline = partial.plan.baseline.bundleId;
  const bucket = partial.plan.buckets.find(item => item.bundleId !== baseline).bundleId;
  const failure = mock.method(fs.promises, 'rename', async (source, target) => {
    if (path.basename(target) === `${ bucket }.json`) throw Object.assign(new Error('full'), { code: 'ENOSPC' });
    return rename(source, target);
  });
  syncBuiltinESMExports();
  try {
    deepStrictEqual((await partial.start().warmed).failed, [], 'bundles-2 #10: builds succeed in memory');
  } finally {
    failure.mock.restore();
    syncBuiltinESMExports();
  }
  strictEqual(messages.length, 1, 'bundles-2 #11');
  strictEqual(await partial.bundles.has(bucket), true, 'bundles-2 #12');
  strictEqual((await readOrder(root)).confirmed.includes(partial.plan.generation), false, 'bundles-4 #104');
  const next = { ...options, scope: ['es.promise.any'] };
  for (const step of ['deploy', 'restart']) {
    const current = createService(next);
    await current.start().warmed;
    for (const id of [oldId, baseline]) {
      ok(await current.bundles.get(id, 'gzip'), `bundles-4 #105: ${ step } retains ${ id }`);
    }
    strictEqual(await current.bundles.get(bucket, 'identity'), null, `bundles-4 #106: ${ step } skips missing metadata`);
  }
  const repair = createService({ ...options, scope: partial.config.scope });
  const { ready, warmed } = repair.start();
  strictEqual(await ready, false, 'bundles-4 #107: reuse the partial baseline');
  deepStrictEqual((await warmed).built, [bucket], 'bundles-4 #108');
  ok((await readOrder(root)).confirmed.includes(partial.plan.generation), 'bundles-4 #109');
  strictEqual((await cacheEntries(root)).includes(generationName(previous.plan.generation)), false, 'bundles-4 #110');
}

async function checkFailedRollback() {
  const cache = join(directory, 'failed-rollback');
  const root = join(cache, 'core-js-service');
  const options = { directory: cache, targets: { ie: '11' } };
  const rollback = { ...options, scope: ['es.promise.any'] };
  const original = createService(rollback);
  await original.start().warmed;
  const folder = generationFolder(root, original.plan.generation);

  const previous = createService({ ...options, scope: ['es.array.at'] });
  await previous.start().warmed;

  const file = join(folder, `${ original.plan.baseline.bundleId }.js.gz`);
  await rm(file);
  const messages = [];
  const failure = mock.method(fs.promises, 'rename', async (source, target) => {
    if (target === file) throw Object.assign(new Error('full'), { code: 'ENOSPC' });
    return rename(source, target);
  });
  syncBuiltinESMExports();
  try {
    const retry = createService({ ...rollback, warn: message => messages.push(message) });
    deepStrictEqual((await retry.start().warmed).failed, [], 'bundles-2: the rollback warmed in memory');
  } finally {
    failure.mock.restore();
    syncBuiltinESMExports();
  }
  strictEqual(messages.length, 1, 'bundles-2: the rollback reported the failed write');
  const { active, confirmed } = await readOrder(root);
  strictEqual(active[0], original.plan.generation, 'bundles-4: record the attempted rollback');
  deepStrictEqual(confirmed, [previous.plan.generation, original.plan.generation], 'bundles-4: preserve the previous confirmation');
  const current = createService({ ...options, scope: ['es.string.replace-all'] });
  await current.start().warmed;
  const restarted = createService({ ...options, scope: current.config.scope });
  ok(await restarted.bundles.get(previous.plan.baseline.bundleId, 'gzip'), 'bundles-4: the last successful plan survived cleanup');
}

async function checkCompletionFailure() {
  for (const block of ['full', 'activation', 'bundle']) {
    const cache = join(directory, `blocked-${ block }`);
    const messages = [];
    const options = { directory: cache, retain: 0, scope: [], targets: { ie: '11' }, warn: message => messages.push(message) };
    await store({ directory: cache }).put('old', sample);
    const root = join(cache, 'core-js-service');
    const service = createService(options);
    const failure = mock.method(fs.promises, 'rename', async (source, target) => {
      const writingOrder = target === join(root, 'order');
      const confirming = writingOrder && JSON.parse(await readFile(source)).confirmed.includes(service.plan.generation);
      const blocked = block === 'bundle' ? target.endsWith('.js') : writingOrder && (confirming ? block === 'full' : block === 'activation');
      if (blocked) throw Object.assign(new Error('full'), { code: 'ENOSPC' });
      return rename(source, target);
    });
    syncBuiltinESMExports();
    try {
      deepStrictEqual((await service.start().warmed).failed, [], `bundles-4 #111: ${ block }`);
      strictEqual(messages.length, block === 'activation' ? 2 : 1, `bundles-4 #112: ${ block }`);
      ok((await cacheEntries(root)).includes(FIRST_NAME), `bundles-4 #113: ${ block } failure prevents pruning`);
      if (block === 'bundle') {
        const files = await readdir(generationFolder(root, service.plan.generation));
        ok(!files.includes(`${ service.plan.baseline.bundleId }.json`), 'bundles-3: a failed script write cannot publish metadata');
      }
    } finally {
      failure.mock.restore();
      syncBuiltinESMExports();
    }
    const { ready, warmed } = createService(options).start();
    strictEqual(await ready, block !== 'full', `bundles-4 #114: ${ block }`);
    await warmed;
    deepStrictEqual(await cacheEntries(root), [generationName(service.plan.generation)], `bundles-4 #115: ${ block }`);
    strictEqual((await readOrder(root)).confirmed[0], service.plan.generation, `bundles-4 #116: ${ block }`);
  }
}

async function checkCompleteRetention() {
  const cache = join(directory, 'two-previous');
  const root = join(cache, 'core-js-service');
  const names = Array.from({ length: 7 }, (_, index) => String(index).padStart(16, '0'));
  for (const [index, name] of names.entries()) {
    const disk = store({ directory: cache, generation: name, retain: 0 });
    await disk.put(name, { modules: [], script: SCRIPT });
    if (index < 3 || index === 6) await disk.complete();
  }
  // Two most recent partial generations and two earlier complete ones, each counted once.
  const current = store({ directory: cache, generation: names[6], retain: 2 });
  const kept = [names[1], names[2], names[4], names[5], names[6]];
  for (const name of names) strictEqual(Boolean(await current.modules(name)), kept.includes(name), `bundles-4 #117: ${ name }`);
  deepStrictEqual((await current.prune()).toSorted(), [names[0], names[3]], 'bundles-4 #118');
  deepStrictEqual((await cacheEntries(root)).toSorted(), kept.map(generationName), 'bundles-4 #119');
}

async function checkCompletionOnReuse() {
  const options = {
    directory: join(directory, 'reuse'),
    scope: ['es.array.at'],
    targets: { ie: '11', chrome: '110' },
    retain: null,
    compression: { identity: true, gzip: true, br: true },
  };
  const initial = createService(options);
  const root = join(options.directory, 'core-js-service');
  await initial.start().warmed;
  const folder = generationFolder(root, initial.plan.generation);
  ok((await readOrder(root)).confirmed.includes(initial.plan.generation), 'bundles-4 #120: unlimited retention also records completion');
  await setOrder(root, [initial.plan.generation]);
  const old = store(options);
  await old.put('old', { modules: [], script: SCRIPT });

  const cancelled = new AbortController();
  const reused = createService({ ...options, retain: 0 }).start({
    signal: cancelled.signal,
    beforeBuckets: () => cancelled.abort(),
  });
  strictEqual(await reused.ready, false, 'bundles-4 #127: all planned bundles are on disk');
  await reused.warmed;
  deepStrictEqual((await readOrder(root)).confirmed, [], 'bundles-4 #128: cancelled before publication');
  ok((await cacheEntries(root)).includes(FIRST_NAME), 'bundles-4 #129');

  const checking = new AbortController();
  let verifying = false;
  const listing = mock.method(fs.promises, 'readdir', async (name, ...args) => {
    if (verifying && name === folder) checking.abort();
    return readdir(name, ...args);
  });
  syncBuiltinESMExports();
  try {
    await createService({ ...options, retain: 0 }).start({
      signal: checking.signal,
      beforeBuckets() { verifying = true; },
    }).warmed;
    ok(checking.signal.aborted, 'bundles-4: cancelled during verification');
    deepStrictEqual((await readOrder(root)).confirmed, [], 'bundles-4: cancellation during verification skips confirmation');
    ok((await cacheEntries(root)).includes(FIRST_NAME), 'bundles-4: no cleanup on cancellation during verification');
  } finally {
    listing.mock.restore();
    syncBuiltinESMExports();
  }

  const controller = new AbortController();
  const { service, bundles } = createRuntime({ ...options, retain: 0 });
  const { complete } = bundles;
  bundles.complete = async () => {
    const published = await complete();
    controller.abort();
    return published;
  };
  const { ready, warmed } = service.start({ signal: controller.signal });
  strictEqual(await ready, false, 'bundles-4 #121');
  await warmed;
  ok((await readOrder(root)).confirmed.includes(initial.plan.generation), 'bundles-4 #122');
  ok((await cacheEntries(root)).includes(FIRST_NAME), 'bundles-4 #123');

  const previous = store({ directory: options.directory, retain: null });
  await previous.activate();
  ok(await previous.complete(), 'bundles-4: confirm a different generation before rollback');
  const confirmed = [GENERATION, initial.plan.generation];
  deepStrictEqual((await readOrder(root)).confirmed, confirmed, 'bundles-4: rollback starts with two confirmations');
  const baseline = initial.plan.baseline.bundleId;
  const bucket = initial.plan.buckets.find(entry => entry.bundleId !== baseline);
  ok(bucket, 'bundles-4: verify a separate bucket as well as the baseline');
  for (const id of [baseline, bucket.bundleId]) {
    for (const extension of ['.js', '.js.gz', '.js.br', '.json']) {
      const file = join(folder, id + extension);
      const saved = await readFile(file);
      const messages = [];
      const interrupted = createService({ ...options, retain: 0, warn: message => messages.push(message) });
      await interrupted.start({ beforeBuckets: () => rm(file) }).warmed;
      strictEqual(messages.length, 1, `bundles-4: report missing ${ extension } on reuse`);
      deepStrictEqual((await readOrder(root)).confirmed, confirmed, 'bundles-4: failed verification keeps the previous confirmation');
      ok((await cacheEntries(root)).includes(FIRST_NAME), 'bundles-4: failed verification prevents pruning');
      await writeFile(file, saved);
    }
  }

  await writeFile(join(folder, `${ initial.plan.baseline.bundleId }.js`), 'damaged');
  const repair = createService(options).start();
  strictEqual(await repair.ready, true, 'bundles-4 #124');
  await repair.warmed;
}

async function checkDiscoveryFailures() {
  const cache = join(directory, 'discovery-failures');
  const root = join(cache, 'core-js-service');
  const oldest = '1122334455667788';

  for (const [method, blocked, retain] of [
    ['lstat', join(root, 'order'), 0],
    ['lstat', join(root, 'order'), 1],
    ['readFile', join(root, 'order'), 0],
    ['readFile', join(root, 'order'), 1],
    ['readdir', root, 0],
  ]) {
    await store({ directory: cache, generation: oldest }).put('old', sample);
    await store({ directory: cache }).put('one', sample);
    await store({ directory: cache, generation: NEXT }).put('two', sample);
    await store({ directory: cache, generation: THIRD }).put('three', sample);
    await setOrder(root, [NEXT, GENERATION, oldest, THIRD], [NEXT]);
    const order = await readFile(join(root, 'order'));

    await withReadFailure({ method, file: blocked, persistent: true }, async () => {
      const { warn, reported } = warnings();
      const reader = store({ directory: cache, generation: THIRD, retain, warn });
      ok(await reader.has('three'), `bundles-4: load the current generation despite a ${ method } failure`);
      if (retain) ok(await reader.get('two', 'identity'), `bundles-4: persistent ${ method } failure is isolated`);
      await reader.activate();
      strictEqual(await reader.complete(), false, `bundles-4: persistent ${ method } failure blocks publication`);
      strictEqual(reported[0]?.[0], 'bundles:no-activation', 'bundles-4: report missing activation data');
      deepStrictEqual(await reader.prune(), [], 'bundles-4: no cleanup without activation data');
      ok((await cacheEntries(root)).includes(generationName(oldest)), 'bundles-4: preserve earlier generations');
    });
    deepStrictEqual(await readFile(join(root, 'order')), order, `bundles-4: preserve unreadable order with retain ${ retain }`);
    await withReadFailure({ method, file: blocked }, async () => {
      const { warn, reported } = warnings();
      const reader = store({ directory: cache, generation: THIRD, retain, warn });
      if (retain) {
        strictEqual(decoder.decode(await reader.get('two', 'identity')), SCRIPT, `bundles-4: isolate ${ method } failure`);
      }
      await reader.put('three', sample);
      const removed = retain ? [oldest, GENERATION] : [oldest, GENERATION, NEXT];
      deepStrictEqual((await reader.prune()).toSorted(), removed.toSorted(), `bundles-4: resume cleanup after a recovered ${ method } read`);
      deepStrictEqual(reported, [], 'bundles-4: no warning for a successful retry');
    });
  }
}

async function checkOrderRecovery() {
  for (const retain of [1, 2]) {
    const cache = join(directory, `undated-${ retain }`);
    const root = join(cache, 'core-js-service');
    await store({ directory: cache }).put('old', sample);
    await rm(join(root, 'order'));
    const unlimited = warnings();
    const reader = store({ directory: cache, generation: NEXT, retain: null, warn: unlimited.warn });
    strictEqual(decoder.decode(await reader.get('old', 'identity')), SCRIPT, 'bundles-4: unlimited retention loads unlisted bundles');
    deepStrictEqual(unlimited.reported, [], 'bundles-4: unlimited retention needs no order for cleanup');
    const deployments = [];
    for (let index = 1; index <= 5; index++) {
      const generation = String(index).padStart(16, '0');
      const { warn, reported } = warnings();
      const disk = store({ directory: cache, generation, retain, warn });
      await disk.put(generation, sample);
      ok(await disk.complete(), 'bundles-4: confirm the current deployment');
      await disk.prune();
      deployments.push(generationName(generation));
      const expected = deployments.slice(-retain - 1);
      if (index <= retain) expected.push(FIRST_NAME);
      deepStrictEqual((await cacheEntries(root)).toSorted(), expected.toSorted(), 'bundles-4: resume bounded cleanup after losing the order');
      deepStrictEqual(reported.map(([code]) => code), index <= retain ? ['bundles:no-order'] : [], 'bundles-4: warn until the retention windows refill');
      const restarted = store({ directory: cache, generation, retain });
      strictEqual(Boolean(await restarted.get('old', 'gzip')), index <= retain, 'bundles-4: keep unranked URLs through recovery and restart');
    }
  }
}

async function withReadFailure({ method, file, persistent = false, code = 'EIO' }, run) {
  const original = fs.promises[method];
  let failures = 0;
  const read = mock.method(fs.promises, method, async (name, ...args) => {
    if (name === file && (persistent || !failures)) {
      failures++;
      throw Object.assign(new Error('read failed'), { code });
    }
    return original(name, ...args);
  });
  syncBuiltinESMExports();
  try {
    await run();
    ok(failures > 0, `bundles-4: exercised the ${ method } failure`);
  } finally {
    read.mock.restore();
    syncBuiltinESMExports();
  }
}

async function checkRetainedResponse(initial, next, encoding) {
  const id = initial.plan.baseline.bundleId;
  const response = {
    setHeader(name, value) { this[name.toLowerCase()] = value; },
    getHeader(name) { return this[name.toLowerCase()]; },
    end(body) { this.body = body; },
  };
  await next.serve({ headers: { 'accept-encoding': encoding } }, response, id);
  strictEqual(response.statusCode, 200, 'bundles-2: preserve the old URL on the first request');
  strictEqual(response['content-encoding'], encoding === 'gzip' ? encoding : undefined, 'serve-2: preserve the encoding');
  const bytes = await initial.bundles.get(id, encoding);
  strictEqual(Buffer.compare(response.body, bytes), 0, 'bundles-5: preserve the old bytes');
  const digest = createHash('sha256').update(bytes).digest('base64url');
  strictEqual(response.etag, `"${ id }-${ encoding }-${ digest }"`, 'serve-1: preserve the validator');
}

async function checkRetainedGzip() {
  for (const duplicate of [false, true]) {
    const cache = join(directory, `gzip-${ duplicate }`);
    const options = { directory: cache, retain: 2, scope: ['es.array.at'], targets: { ie: '11' } };
    let previous;
    if (duplicate) {
      previous = createService({ ...options, compression: { gzip: { level: 0 } } });
      await previous.start().warmed;
    }
    const initial = createService({ ...options, compression: { gzip: { level: 9 } } });
    await initial.start().warmed;
    const id = initial.plan.baseline.bundleId;
    if (previous) ok(Buffer.compare(await previous.bundles.get(id, 'gzip'), await initial.bundles.get(id, 'gzip')), 'bundles-5: distinct gzip copies');
    const initialFolder = generationFolder(join(cache, 'core-js-service'), initial.plan.generation);
    await withReadFailure({ method: 'readFile', file: join(initialFolder, `${ id }.js.gz`) }, async () => {
      const next = createService({ ...options, scope: ['es.object.group-by'] });
      await checkRetainedResponse(initial, next, 'gzip');
    });
  }
}

async function checkIncompleteListing() {
  const cache = join(directory, 'incomplete-listing');
  const root = join(cache, 'core-js-service');
  const folder = join(root, FIRST_NAME);
  const file = join(folder, 'one.js');
  const { warn, reported } = warnings();
  await store({ directory: cache }).put('one', sample);
  await setOrder(root, [GENERATION], [GENERATION]);
  await rm(file);
  await withReadFailure({ method: 'readdir', file: folder, persistent: true }, async () => {
    const current = store({ directory: cache, warn, plannedModules: new Map([['missing', []], ['one', sample.modules]]) });
    strictEqual(await current.has('one'), false, 'bundles-2: a failed listing is a cache miss');
    deepStrictEqual(reported.map(([code]) => code), ['bundles:no-read'], 'bundles-2: warn before rebuilding');
    await current.put('one', sample);
    await current.activate();
    strictEqual(await current.complete(), false, 'bundles-4: cannot confirm an unreadable directory');
    strictEqual(decoder.decode(await current.get('one', 'identity')), SCRIPT, 'bundles-2: serve the rebuilt script');
    await rejects(readFile(file), { code: 'ENOENT' }, 'bundles-2: skip repairs without a directory listing');
    deepStrictEqual((await readOrder(root)).confirmed, [GENERATION], 'bundles-4: retain the previous confirmation');
    deepStrictEqual(reported.map(([code]) => code), ['bundles:no-read'], 'bundles-4: report the failed listing once');
    reported.length = 0;
    const next = store({ directory: cache, generation: NEXT, retain: null, warn });
    strictEqual(await next.get('one', 'identity'), null, 'bundles-2: missing previous listing');
    deepStrictEqual(reported.map(([code]) => code), ['bundles:no-read'], 'bundles-2: warn even without cleanup');
  });
}

async function checkUnlistedGeneration() {
  const cache = join(directory, 'unlisted');
  const root = join(cache, 'core-js-service');
  const folder = join(root, FIRST_NAME);
  const plannedModules = new Map([['a', []], ['b', []]]);
  const options = { directory: cache, plannedModules, retain: 0 };
  await store({ directory: cache, generation: NEXT }).put('old', sample);
  await store(options).put('a', sample);
  await setOrder(root, [NEXT, GENERATION], [NEXT, GENERATION]);
  const order = await readFile(join(root, 'order'));
  const { warn, reported } = warnings();
  let current;
  await withReadFailure({ method: 'readdir', file: folder, persistent: true, code: 'EACCES' }, async () => {
    current = store({ ...options, warn });
    await current.put('a', { ...sample, script: 'replacement' });
    strictEqual(decoder.decode(await current.get('a', 'identity')), 'replacement', 'bundles-2: serve new bytes from memory');
    strictEqual(await readFile(join(folder, 'a.js'), 'utf8'), SCRIPT, 'bundles-2: preserve the previous script on disk');
  });
  await current.put('b', sample);
  await current.activate();
  strictEqual(await current.complete(), false, 'bundles-4: no confirmation after an incomplete scan');
  deepStrictEqual(await current.prune(), [], 'bundles-4: no cleanup even with zero retention');
  deepStrictEqual(await readFile(join(root, 'order')), order, 'bundles-4: leave activation history intact');
  deepStrictEqual(reported.map(([code]) => code), ['bundles:no-read'], 'bundles-2: one warning for the inaccessible directory');
  let retry;
  await withReadFailure({ method: 'lstat', file: folder, persistent: true }, async () => {
    retry = store(options);
    await retry.has('a');
  });
  await withReadFailure({ method: 'readdir', file: folder, persistent: true }, async () => {
    await Promise.all([retry.put('a', sample), retry.put('b', sample)]);
  });
  await retry.activate();
  deepStrictEqual(await readFile(join(root, 'order')), order, 'bundles-4: a late listing failure also blocks activation');

  const restarted = store({ ...options, retain: 1 });
  ok(await restarted.get('old', 'identity'), 'bundles-4: the older generation survives');
  strictEqual(await restarted.has('b'), false, 'bundles-2: writes stay in memory until restart');
  await restarted.put('b', sample);
  ok(await restarted.complete(), 'bundles-4: resume publication after restart');
}

async function checkUnnecessaryReads() {
  const cache = join(directory, 'redundant-reads');
  const folder = generationFolder(join(cache, 'core-js-service'), GENERATION);
  const options = { directory: cache, retain: 2 };
  const { warn, reported } = warnings();
  await store({ ...options, compression: { identity: {} } }).put('one', sample);
  const script = join(folder, 'one.js');
  const file = join(folder, 'one.json');
  let checkOlderCopy = false;
  const read = mock.method(fs.promises, 'readFile', (name, ...args) => {
    if ((checkOlderCopy && name === file) || name === script) throw Object.assign(new Error('unreadable'), { code: 'EIO' });
    return readFile(name, ...args);
  });
  syncBuiltinESMExports();
  try {
    const restarted = store({ ...options, plannedModules: new Map([['one', sample.modules]]), warn });
    strictEqual(await restarted.has('one'), false, 'bundles-4: a broken planned bundle cannot be reused');
    checkOlderCopy = true;
    await store({ ...options, generation: NEXT, compression: { ...COMPRESSION_DEFAULT, br: {} } }).put('one', sample);
    const latest = store({ ...options, generation: THIRD, warn });
    strictEqual(decoder.decode(await latest.get('one', 'identity')), SCRIPT, 'bundles-4: a later reader recovers the original bytes');
    deepStrictEqual(reported, [], 'bundles-2: skip unnecessary reads of incomplete and superseded copies');
  } finally {
    read.mock.restore();
    syncBuiltinESMExports();
  }
}

async function checkBundleReads() {
  const cache = join(directory, 'bundle-reads');
  const options = { directory: cache, scope: ['es.array.at'], targets: { ie: '11' } };
  const initial = createService(options);
  await initial.start().warmed;
  const id = initial.plan.baseline.bundleId;
  const folder = generationFolder(join(cache, 'core-js-service'), initial.plan.generation);
  const messages = [];
  function warn(message) { messages.push(message); }
  for (const extension of ['', '.json', '.js', '.js.gz']) {
    const method = extension ? 'readFile' : 'readdir';
    const file = extension ? join(folder, id + extension) : folder;
    await withReadFailure({ method, file, code: 'EBUSY' }, async () => {
      const { ready, warmed } = createService({ ...options, warn }).start();
      strictEqual(await ready, false, `bundles-2: reuse after a transient read error on ${ file }`);
      await warmed;
    });
    await withReadFailure({ method, file }, async () => {
      const next = createService({ ...options, scope: ['es.object.group-by'], warn });
      for (const encoding of ['identity', 'gzip']) {
        await checkRetainedResponse(initial, next, encoding);
      }
    });
    deepStrictEqual(messages, [], 'bundles-2: a recovered read needs no warning');
  }
  await withReadFailure({ method: 'readFile', file: join(folder, `${ id }.js.gz`), persistent: true }, async () => {
    const next = createService({ ...options, scope: [], warn });
    strictEqual(await next.bundles.get(id, 'gzip'), null, 'bundles-2: do not serve unreadable bytes');
    ok(await next.bundles.get(id, 'identity'), 'bundles-2: keep other encodings available');
    strictEqual(messages.length, 1, 'bundles-2: report a persistent failure');
    ok(messages[0].includes(join(folder, `${ id }.js.gz`)), 'bundles-2: identify the unreadable file');
  });

  const blocked = new Map([[join(folder, `${ id }.json`), 0], [join(folder, 'other.js'), 0]]);
  await store({ directory: cache, generation: initial.plan.generation }).put('other', sample);
  const failing = mock.method(fs.promises, 'readFile', async (name, ...args) => {
    if (!blocked.has(name)) return readFile(name, ...args);
    blocked.set(name, blocked.get(name) + 1);
    throw Object.assign(new Error('unreadable'), { code: 'EIO' });
  });
  syncBuiltinESMExports();
  try {
    messages.length = 0;
    const reader = createService({ ...options, warn });
    strictEqual(await reader.bundles.has(id), false, 'bundles-2: cannot reuse a bundle without its metadata');
    strictEqual(await reader.bundles.get('other', 'identity'), null, 'bundles-2: skip unreadable scripts');
    deepStrictEqual(blocked.values().toArray(), [2, 2], 'bundles-2: retry each failed read once');
    strictEqual(messages.length, 1, 'bundles-2: report multiple failed reads once');
  } finally {
    failing.mock.restore();
    syncBuiltinESMExports();
  }

  for (const persistent of [false, true]) {
    const { bundles } = createRuntime({ ...options, warn() { /* checked by the result */ } });
    await bundles.activate();
    await withReadFailure({ method: 'readdir', file: folder, persistent }, async () => {
      strictEqual(await bundles.complete(), !persistent, 'bundles-4: only confirm a fully verified plan');
    });
  }
}

async function checkActivationReads() {
  const fresh = join(directory, 'fresh');
  const parent = join(fresh, 'core-js-service');
  const { warn: report, reported: failures } = warnings();
  await withReadFailure({ method: 'readdir', file: parent }, async () => {
    await store({ directory: fresh, warn: report }).put('one', sample);
  });
  await withReadFailure({ method: 'lstat', file: join(parent, NEXT_NAME) }, async () => {
    await store({ directory: fresh, generation: NEXT, warn: report }).put('two', sample);
  });
  deepStrictEqual(failures, [], 'bundles-4: a missing directory after retry is a cold start');
  ok(await store({ directory: fresh, generation: NEXT }).has('two'), 'bundles-2: reuse after creating a new generation');
  const cache = join(directory, 'activation-reads');
  const root = join(cache, 'core-js-service');
  const folder = generationFolder(root, GENERATION);
  const order = join(root, 'order');
  await store({ directory: cache }).put('one', sample);
  await setOrder(root, [GENERATION], [GENERATION]);

  for (const [method, file] of [
    ['readFile', order],
    ['lstat', folder],
    ['readdir', folder],
    ['readdir', root],
  ]) {
    await withReadFailure({ method, file }, async () => {
      const reopened = store({ directory: cache });
      await reopened.activate();
      const { active, confirmed } = await readOrder(root);
      deepStrictEqual(confirmed, [GENERATION], 'bundles-4: an interrupted restart preserves its last confirmation');
      strictEqual(active[0], GENERATION, 'bundles-4: record the restart after retry');
    });
    await withReadFailure({ method, file }, async () => {
      const { warn, reported } = warnings();
      const second = store({ directory: cache, generation: NEXT, warn });
      await second.put('two', sample);
      ok(await second.complete(), 'bundles-4: recover the previous activation before confirming');
      deepStrictEqual(await second.prune(), [], 'bundles-4: the previous generation fits within the limit');
      deepStrictEqual(reported, [], `bundles-4: report only an unresolved ${ method } failure`);
    });
    const third = store({ directory: cache, generation: THIRD });
    deepStrictEqual(await third.modules('two'), [], 'bundles-4: keep the latest successful deployment');
    await rm(generationFolder(root, NEXT), { recursive: true });
  }

  await withReadFailure({ method: 'readdir', file: root }, async () => {
    const { warn, reported } = warnings();
    const single = store({ directory: cache, retain: 0, warn });
    await single.activate();
    ok(await single.complete(), 'bundles-4: confirm the only generation after retrying the root');
    deepStrictEqual(await single.prune(), [], 'bundles-4: no obsolete directories after retry');
    deepStrictEqual(reported, [], 'bundles-4: no warning when the root listing recovered');
  });

  await rm(order);
  let rollback;
  await withReadFailure({ method: 'lstat', file: folder, persistent: true }, async () => {
    rollback = store({ directory: cache });
    await rollback.has('one');
  });
  await rollback.activate();
  deepStrictEqual((await readOrder(root)).recovering, [GENERATION], 'bundles-4: retry access without losing the rollback');
  ok(await rollback.complete(), 'bundles-4: a recovered directory permits confirmation');

  await rm(order);
  const empty = generationFolder(root, THIRD);
  await mkdir(empty);
  await withReadFailure({ method: 'readdir', file: empty, persistent: true }, async () => {
    rollback = store({ directory: cache, generation: THIRD });
    await rollback.has('one');
  });
  await rollback.put('new', sample);
  await rejects(readFile(order), { code: 'ENOENT' }, 'bundles-4: leave an unlisted empty directory alone');
  await store({ directory: cache, generation: THIRD }).put('new', sample);
  strictEqual((await readOrder(root)).recovering, undefined, 'bundles-4: an empty folder has no previous publication to recover');

  for (const generation of [GENERATION, NEXT]) {
    const original = await readOrder(root);
    const { warn, reported } = warnings();
    await withReadFailure({ method: 'readFile', file: order, persistent: true }, async () => {
      const disk = store({ directory: cache, generation, warn });
      await disk.activate();
      ok(await disk.get('one', 'identity'), 'bundles-4: an unreadable order does not hide saved bytes');
      strictEqual(await disk.complete(), false, 'bundles-4: persistent read failure prevents confirmation');
    });
    deepStrictEqual(await readOrder(root), original, 'bundles-4: preserve an unreadable order');
    strictEqual(reported[0]?.[0], 'bundles:no-activation', 'bundles-2: report an uncertain activation');
  }
}

async function checkInaccessibleGeneration() {
  for (const [method, retain] of [['readdir', 1], ['lstat', 1], ['lstat', 0]]) {
    const cache = join(directory, `inaccessible-${ method }-${ retain }`);
    const root = join(cache, 'core-js-service');
    const oldest = '1122334455667788';
    if (retain) await store({ directory: cache, generation: oldest }).put('old', sample);
    await store({ directory: cache }).put('one', sample);
    await store({ directory: cache, generation: NEXT }).put('two', sample);
    const { warn, reported } = warnings();
    await withReadFailure({ method, file: join(root, FIRST_NAME), persistent: true }, async () => {
      const current = store({ directory: cache, generation: THIRD, retain, warn });
      if (retain) {
        ok(await current.get('two', 'identity'), 'bundles-2: serve the accessible sibling');
        strictEqual(await current.get('one', 'identity'), null, 'bundles-2: skip the inaccessible sibling');
        strictEqual(reported[0]?.[0], 'bundles:no-read', 'bundles-2: warn even if warm-up stops before cleanup');
      }
      await current.put('three', sample);
      ok(await current.complete(), 'bundles-4: an inaccessible sibling does not prevent publication');
      deepStrictEqual(await current.prune(), retain ? [] : [NEXT], 'bundles-4: only zero retention can ignore a missing listing');
    });
    deepStrictEqual(
      reported.map(([code]) => code),
      retain ? ['bundles:no-read', 'bundles:no-prune'] : ['bundles:no-prune'],
      'bundles-4: distinguish a skipped read from deferred cleanup',
    );
    const { active } = await readOrder(root);
    strictEqual(active[0], THIRD, 'bundles-4: keep the new activation despite an inaccessible sibling');
    ok(active.includes(GENERATION), 'bundles-4: retain the position of an unreadable directory');
    const recovered = store({ directory: cache, generation: NEXT, retain: 1 });
    ok(await recovered.get('three', 'gzip'), 'bundles-4: keep the last deployment after raising the limit');
    if (retain) {
      ok((await cacheEntries(root)).includes(generationName(oldest)), 'bundles-4: incomplete scan preserves obsolete bytes');
      const retry = store({ directory: cache, generation: THIRD, retain });
      ok((await retry.prune()).includes(oldest), 'bundles-4: resume cleanup after a complete scan');
    }
  }

  const cache = join(directory, 'zero-retention');
  const root = join(cache, 'core-js-service');
  await store({ directory: cache }).put('one', sample);
  const listing = mock.method(fs.promises, 'readdir', async folder => {
    if (folder === join(root, FIRST_NAME)) throw Object.assign(new Error('unreadable'), { code: 'EIO' });
    return readdir(folder);
  });
  syncBuiltinESMExports();
  try {
    const { warn, reported } = warnings();
    const current = store({ directory: cache, generation: THIRD, retain: 0, warn });
    await current.put('three', sample);
    ok(await current.complete(), 'bundles-4: confirm without inspecting obsolete files');
    deepStrictEqual(await current.prune(), [GENERATION], 'bundles-4: zero retention removes unreadable contents');
    deepStrictEqual(reported, [], 'bundles-4: no previous listing required at zero retention');
  } finally {
    listing.mock.restore();
    syncBuiltinESMExports();
  }
}

async function checkBlockedRemoval(failure) {
  const cache = join(directory, `pruning-${ failure }`);
  const root = join(cache, 'core-js-service');
  const interrupted = new Set([join(root, `${ randomUUID() }.removing`), join(root, `${ randomUUID() }.removing`)]);
  await store({ directory: cache }).put('older', sample);
  await store({ directory: cache, generation: THIRD }).put('another', sample);
  const { warn, reported } = warnings();
  const current = store({ directory: cache, generation: NEXT, retain: 0, warn });
  await current.put('new', { modules: [], script: SCRIPT });
  await current.activate();
  for (const folder of interrupted) await mkdir(folder);
  const other = store({ directory: cache, generation: NEXT, retain: 0, warn });
  await other.has('new');
  // Fail the first removal in each group regardless of directory listing order.
  const blocked = new Map();
  const busy = mock.method(fs.promises, 'rm', async (folder, options) => {
    const group = interrupted.has(folder) ? 'interrupted' : 'fresh';
    if (failure !== 'both' && failure !== group) return rm(folder, options);
    if (!blocked.has(group)) blocked.set(group, path.basename(folder));
    if (blocked.get(group) === path.basename(folder)) {
      throw Object.assign(new Error('busy'), { code: 'EBUSY' });
    }
    return rm(folder, options);
  });
  syncBuiltinESMExports();
  try {
    strictEqual((await other.prune()).length, failure === 'interrupted' ? 2 : 1, 'bundles-4 #150: a busy removal does not block another generation');
    strictEqual(blocked.size, failure === 'both' ? 2 : 1, `bundles-4: block ${ failure } removals`);
    deepStrictEqual((await cacheEntries(root)).toSorted(), [NEXT_NAME, ...blocked.values()].toSorted(), 'bundles-4 #151');
    deepStrictEqual(reported.map(([condition]) => condition), ['bundles:no-prune'], 'bundles-4 #152');
  } finally {
    busy.mock.restore();
    syncBuiltinESMExports();
  }
  reported.length = 0;
  const restarted = store({ directory: cache, generation: NEXT, retain: 0, warn });
  await restarted.prune();
  deepStrictEqual(await cacheEntries(root), [NEXT_NAME], 'bundles-4: the next cleanup finishes interrupted removals');
  strictEqual(decoder.decode(await restarted.get('new', 'identity')), SCRIPT, 'bundles-4: the current bundle survives cleanup');
  deepStrictEqual(reported, [], 'bundles-4: cleanup recovers once the directories are available');
}

async function checkVanishingTemporaryFile() {
  const cache = join(directory, 'vanishing-temporary-file');
  const root = join(cache, 'core-js-service');
  for (const generation of [GENERATION, NEXT, THIRD]) {
    const disk = store({ directory: cache, generation });
    await disk.put(generation, { modules: [], script: SCRIPT });
    if (generation !== NEXT) await disk.complete();
  }
  const folder = generationFolder(root, GENERATION);

  // On filesystems without entry types, a stat per entry can race temporary file removal.
  const listed = mock.method(fs.promises, 'readdir', async (path, options) => {
    if (path !== folder && path !== root) return readdir(path, options);
    const file = path === root ? join(root, `${ randomUUID() }.removing`) : join(folder, 'bundle.tmp');
    if (path === root) await mkdir(file);
    else await writeFile(file, '');
    const entries = await readdir(path, options);
    await rm(file, { recursive: true });
    if (options?.withFileTypes) await fs.promises.lstat(file);
    return entries;
  });
  syncBuiltinESMExports();
  try {
    const current = store({ directory: cache, generation: THIRD });
    deepStrictEqual(await current.modules(GENERATION), [], 'bundles-4 #139');
    deepStrictEqual(await current.prune(), [], 'bundles-4 #140');
    ok((await cacheEntries(root)).includes(FIRST_NAME), 'bundles-4 #141');
  } finally {
    listed.mock.restore();
    syncBuiltinESMExports();
  }
}

async function checkRetentionOrder() {
  const bundle = { modules: [], script: SCRIPT };
  async function deploy(target, generation, retain = 1) {
    const disk = store({ directory: target, generation, retain });
    await disk.put(generation, bundle);
    await disk.activate();
    return disk;
  }

  const interrupted = join(directory, 'interrupted');
  for (const name of [GENERATION, NEXT]) await deploy(interrupted, name);
  const current = await deploy(interrupted, THIRD);
  const failure = mock.method(fs.promises, 'rm', async folder => {
    await rm(join(folder, `${ GENERATION }.js`), { force: true });
    throw Object.assign(new Error('busy'), { code: 'EBUSY' });
  });
  syncBuiltinESMExports();
  try {
    deepStrictEqual(await current.prune(), [], 'bundles-4: do not count interrupted removals');
    ok(failure.mock.callCount(), 'bundles-4: removal was attempted');
  } finally {
    failure.mock.restore();
    syncBuiltinESMExports();
  }
  const options = { directory: interrupted, generation: THIRD };
  await store(options).prune();
  deepStrictEqual(await store(options).modules(NEXT), [], 'bundles-4 #75');
  deepStrictEqual((await cacheEntries(join(interrupted, 'core-js-service'))).toSorted(), [NEXT_NAME, THIRD_NAME], 'bundles-4 #76');
}

async function checkClockRollback() {
  const cache = join(directory, 'clock-rollback');
  const root = join(cache, 'core-js-service');
  const first = store({ directory: cache });
  await first.put('one', sample);
  const future = Date.now() + 60_000;
  await utimes(generationFolder(root, GENERATION), future / 1000, future / 1000);
  const second = store({ directory: cache, generation: NEXT });
  await second.put('two', sample);
  await second.activate();
  ok(await second.complete(), 'bundles-4: completion survives a backwards clock change');
  const third = store({ directory: cache, generation: THIRD });
  deepStrictEqual(await third.modules('two'), [], 'bundles-4: prefer the most recently started service');
  strictEqual(await third.modules('one'), null, 'bundles-4: an older deployment cannot take both slots');
}

async function checkLostOrderRollback() {
  for (const [damage, retain] of [['missing', 1], ['corrupt', 1], ['missing', 2], ['corrupt', 2]]) {
    const cache = join(directory, `${ damage }-rollback-${ retain }`);
    const order = join(cache, 'core-js-service', 'order');
    const options = { directory: cache, retain, targets: { ie: '11' }, warn() { /* lost history */ } };
    const initial = createService({ ...options, scope: ['es.array.at'] });
    await initial.start().warmed;
    if (damage === 'missing') await rm(order);
    else await writeFile(order, '{');

    for (const name of ['es.array.at', 'es.promise.try', 'es.object.has-own'].slice(0, retain + 1)) {
      const cancelled = createService({ ...options, scope: [name] });
      await cancelled.start({ signal: AbortSignal.abort() }).warmed;
    }
    for (let i = 0; i < 2; i++) {
      const next = createService({ ...options, scope: ['es.object.group-by'] });
      await checkRetainedResponse(initial, next, 'gzip');
      await next.start().warmed;
      await checkRetainedResponse(initial, next, 'gzip');
    }
    if (retain === 2) {
      const another = createService({ ...options, scope: ['es.map.group-by'] });
      await another.start().warmed;
      await checkRetainedResponse(initial, another, 'gzip');
    }
    const later = createService({ ...options, scope: [] });
    await later.start().warmed;
    strictEqual(await later.bundles.get(initial.plan.baseline.bundleId, 'gzip'), null, 'bundles-4: resume retention after confirmation');
    ok(!(await cacheEntries(path.dirname(order))).includes(generationName(initial.plan.generation)), 'bundles-4: remove the expired rollback');
    await createService({ ...options, scope: [] }).start().warmed;
    strictEqual((await readOrder(path.dirname(order))).recovering, undefined, 'bundles-4: forget a removed recovery on restart');
  }
}

async function checkIncompleteWrite() {
  for (const extension of ['.gz', '.br']) {
    const cache = join(directory, `blocked${ extension }`);
    const folder = generationFolder(join(cache, 'core-js-service'), GENERATION);
    const { warn, reported } = warnings();
    const disk = store({ directory: cache, compression: { identity: {}, gzip: {}, br: {} }, warn });
    await disk.activate();
    await mkdir(join(folder, `abc.js${ extension }`));
    await disk.put('abc', sample);
    strictEqual(await readFile(join(folder, 'abc.js'), 'utf8'), SCRIPT, 'bundles-3: identity was published');
    ok(!(await readdir(folder)).includes('abc.json'), 'bundles-3: withhold metadata after a compressed write fails');
    strictEqual(await disk.has('abc'), true, 'bundles-2: keep all encodings in memory');
    strictEqual(decoder.decode(await disk.get('abc', 'identity')), SCRIPT, 'bundles-2: read identity after a failed write');
    strictEqual(decoder.decode(await decompress(await disk.get('abc', 'gzip'))), SCRIPT, 'bundles-2: read gzip after a failed write');
    strictEqual(decoder.decode(await decompressBrotli(await disk.get('abc', 'br'))), SCRIPT, 'bundles-2: read Brotli after a failed write');
    strictEqual(await disk.complete(), false, 'bundles-4: do not confirm an incomplete write');
    deepStrictEqual(reported.map(([key]) => key), ['bundles:no-disk'], 'bundles-2: report the failed write');
  }
}

async function checkDuplicateActivation() {
  const cache = join(directory, 'duplicate-activation');
  const options = { directory: cache, targets: { ie: '11' }, retain: 1, warn() { /* damaged order */ } };
  const initial = createService({ ...options, scope: ['es.array.at'] });
  await initial.start().warmed;
  await store({ directory: cache, generation: NEXT }).put('other', sample);
  await setOrder(join(cache, 'core-js-service'), [NEXT, NEXT, initial.plan.generation]);
  for (let i = 0; i < 2; i++) {
    const current = createService({ ...options, scope: [] });
    await current.start().warmed;
    await checkRetainedResponse(initial, current, 'gzip');
  }
}

async function checkInvalidOrder() {
  const target = join(directory, 'unknown-age');
  for (const [generation, id] of [[GENERATION, 'aaa'], [NEXT, 'bbb']]) {
    const disk = store({ directory: target, generation });
    await disk.put(id, { modules: [], script: SCRIPT });
    await disk.activate();
  }
  const root = join(target, 'core-js-service');
  const file = join(root, 'order');
  for (const invalid of [
    '{',
    'null',
    '[1]',
    JSON.stringify({ active: [NEXT, NEXT], confirmed: [] }),
    JSON.stringify({ active: [NEXT, NEXT, GENERATION], confirmed: [] }),
    JSON.stringify({ active: [NEXT], confirmed: [NEXT, NEXT] }),
    JSON.stringify({ active: [NEXT], confirmed: [GENERATION] }),
    JSON.stringify({ active: [NEXT, '../escape'], confirmed: [] }),
    JSON.stringify({ active: [NEXT], confirmed: [], recovering: null }),
    JSON.stringify({ active: [NEXT], confirmed: [], recovering: [NEXT, NEXT] }),
    JSON.stringify({ active: [NEXT], confirmed: [NEXT], recovering: [NEXT] }),
    JSON.stringify({ active: [NEXT], confirmed: [], recovering: [GENERATION] }),
  ]) {
    await writeFile(file, invalid);
    const reopened = store({ directory: target, generation: THIRD, retain: 1 });
    deepStrictEqual([await reopened.modules('aaa'), await reopened.modules('bbb')], [[], []], `bundles-4 #78: invalid order ${ invalid }`);
  }
  const restored = store({ directory: target });
  await restored.activate();
  deepStrictEqual(await readOrder(root), { active: [GENERATION], confirmed: [], recovering: [GENERATION] }, 'bundles-4: restart the order after corruption');
  const restarted = store({ directory: target });
  await restarted.activate();
  ok(await restarted.complete(), 'bundles-4: confirm a recovered generation after restart');
  deepStrictEqual(await readOrder(root), { active: [GENERATION], confirmed: [GENERATION] }, 'bundles-4: confirmation ends recovery');
  const confirmedWindow = store({ directory: target, generation: THIRD });
  deepStrictEqual(await confirmedWindow.modules('aaa'), [], 'bundles-4: keep the confirmed generation');
  strictEqual(await confirmedWindow.modules('bbb'), null, 'bundles-4: the confirmed generation fills the window');
  await rm(file);
  strictEqual(await store({ directory: target }).has('aaa'), true, 'bundles-4: missing order leaves current bytes usable');
  const reader = store({ directory: target, generation: THIRD, retain: 1 });
  deepStrictEqual(await reader.modules('aaa'), [], 'bundles-4: recover the first generation');
  deepStrictEqual(await reader.modules('bbb'), [], 'bundles-4: recover the second generation');

  const { warn, reported } = warnings();
  const next = store({ directory: target, generation: NEXT, retain: 0, warn });
  deepStrictEqual(await next.prune(), [GENERATION], 'bundles-4: zero retention needs no order to remove old bundles');
  deepStrictEqual(reported, [], 'bundles-4: no ranking needed at zero retention');
}

async function checkTransientFailure() {
  for (const code of ['EPERM', 'EACCES', 'EBUSY', 'ENOSPC', 'EROFS']) {
    const target = join(directory, code);
    const reported = warnings();
    const disk = store({ directory: target, warn: reported.warn });
    const transient = code !== 'ENOSPC' && code !== 'EROFS';
    const refusal = mock.method(fs.promises, 'rename');
    refusal.mock.mockImplementationOnce(() => Promise.reject(Object.assign(new Error(code), { code })));
    syncBuiltinESMExports();
    try {
      await disk.put('abc', { modules: [], script: SCRIPT });
    } finally {
      refusal.mock.restore();
      syncBuiltinESMExports();
    }
    await disk.put('def', { modules: [], script: SCRIPT });
    ok((await readdir(join(target, 'core-js-service'))).every(file => !file.endsWith('.tmp')), `bundles-3: clean up the temporary order after ${ code }`);
    strictEqual(reported.reported.length, transient ? 0 : 1, `bundles-3 #5: ${ code }`);
    const reopened = store({ directory: target });
    strictEqual(await reopened.has('abc'), transient, `bundles-3 #6: ${ code }`);
    strictEqual(await reopened.has('def'), true, `bundles-3 #7: ${ code }`);
    if (transient) {
      let refusals = 0;
      const locked = mock.method(fs.promises, 'rename', async (source, destination) => {
        if (destination.endsWith('locked.js') && refusals++ < 6) throw Object.assign(new Error(code), { code });
        await rename(source, destination);
      });
      syncBuiltinESMExports();
      try {
        await disk.put('locked', sample);
        await disk.put('later', sample);
      } finally {
        locked.mock.restore();
        syncBuiltinESMExports();
      }
      ok(await disk.has('locked'), `bundles-2: retain the in-memory bundle after persistent ${ code }`);
      const restarted = store({ directory: target });
      ok(await restarted.has('later'), 'bundles-2: keep writing after a blocked rename');
      strictEqual(await restarted.has('locked'), false, 'bundles-3: stop retrying a blocked rename');
      deepStrictEqual(reported.reported.map(([condition]) => condition), ['bundles:no-disk'], 'bundles-3: report the blocked write once');
    }
    ok((await readdir(generationFolder(join(target, 'core-js-service'), GENERATION))).every(file => !file.endsWith('.tmp')), `bundles-3 #8: ${ code }`);
  }
}

async function checkCrossDeviceRemoval() {
  const cache = join(directory, 'cross-device');
  const root = join(cache, 'core-js-service');
  const lower = join(root, FIRST_NAME);
  const { warn, reported } = warnings();
  await store({ directory: cache }).put('one', sample);
  await store({ directory: cache, generation: NEXT }).put('two', sample);
  const current = store({ directory: cache, generation: THIRD, retain: 0, warn });
  await current.put('three', sample);
  const move = mock.method(fs.promises, 'rename', async (source, target) => {
    if (source === lower) throw Object.assign(new Error('cross-device'), { code: 'EXDEV' });
    return rename(source, target);
  });
  syncBuiltinESMExports();
  try {
    deepStrictEqual(await current.prune(), [NEXT], 'bundles-4: clean up other generations on the writable layer');
    strictEqual(await readFile(join(lower, 'one.js'), 'utf8'), SCRIPT, 'bundles-4: do not delete in place');
    deepStrictEqual(reported.map(([code]) => code), ['bundles:no-prune'], 'bundles-4: report a cross-device rename');
  } finally {
    move.mock.restore();
    syncBuiltinESMExports();
  }
  const retry = store({ directory: cache, generation: THIRD, retain: 0 });
  deepStrictEqual(await retry.prune(), [GENERATION], 'bundles-4: reclaim the directory once renames work');
}

async function checkBusyDirectories() {
  const cache = join(directory, 'busy-directories');
  const { warn, reported } = warnings();
  await store({ directory: cache }).put('one', sample);
  const next = store({ directory: cache, generation: NEXT, retain: 0, warn });
  const busy = new Set(['.removing', 'order']);
  const move = mock.method(fs.promises, 'rename', async (source, target) => {
    for (const part of busy) {
      if (source.endsWith(part) || path.basename(target).includes(part)) {
        busy.delete(part);
        throw Object.assign(new Error('busy'), { code: 'EBUSY' });
      }
    }
    return rename(source, target);
  });
  syncBuiltinESMExports();
  try {
    await next.put('two', sample);
    await next.activate();
    deepStrictEqual(await next.prune(), [GENERATION], 'bundles-4: recover from transient directory and marker locks');
    strictEqual(busy.size, 0, 'bundles-4: exercised activation and removal');
    deepStrictEqual(reported, [], 'bundles-4: transient locks did not prevent publication');
  } finally {
    move.mock.restore();
    syncBuiltinESMExports();
  }
}
