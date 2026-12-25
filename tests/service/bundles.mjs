import { deepStrictEqual, ok, rejects, strictEqual, throws } from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { syncBuiltinESMExports } from 'node:module';
import { mock } from 'node:test';
import { promisify } from 'node:util';
import { brotliDecompress, gunzip } from 'node:zlib';
import createService from '@core-js/service';
import createWarn from '../../packages/core-js-service/internals/infrastructure/warn.js';
import createRuntime from '../../packages/core-js-service/service.js';
import createBundles from '../../packages/core-js-service/internals/infrastructure/bundles.js';
import { COMPRESSION_DEFAULT } from '../../packages/core-js-service/config.js';
import { generationFolder, generationName, setState, times } from './cache-fixtures.mjs';

const { mkdir, mkdtemp, readdir, readFile, rename, rm, symlink, utimes, writeFile } = fs.promises;
const { join } = path;
const { tmpdir } = os;

const decompress = promisify(gunzip);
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

const memory = createBundles({ generation: GENERATION, compression: COMPRESSION_DEFAULT, warn: warnings().warn });

strictEqual(await memory.has('nothing'), false, 'bundles-4 #51');
strictEqual(await memory.get('nothing', 'identity'), null, 'bundles-1 #8');
strictEqual(await memory.modules('nothing'), null, 'bundles-1 #9');

await memory.put('abc', { modules: ['es.array.at'], script: SCRIPT });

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
  compression: { identity: true, gzip: { info: true }, br: { info: true } },
});
await withInfo.start().warmed;
const baselineId = withInfo.plan.baseline.bundleId;
const baselineBytes = await withInfo.bundles.get(baselineId, 'identity');
const gzipBytes = await withInfo.bundles.get(baselineId, 'gzip');
const brotliBytes = await withInfo.bundles.get(baselineId, 'br');
strictEqual(Buffer.compare(await decompress(gzipBytes), baselineBytes), 0, 'bundles-5 #20');
strictEqual(Buffer.compare(await promisify(brotliDecompress)(brotliBytes), baselineBytes), 0, 'bundles-5 #21');

const directory = await mkdtemp(join(tmpdir(), 'core-js-service-'));
const generations = join(directory, 'core-js-service');
const older = new Date(Date.now() - 60_000);

try {
  await checkRestartAndRetention();
  await checkCacheIsolation();
  await checkLinkedGeneration();
  await checkCompressedBundles();
  await checkRetainedEncodings();
  await checkCorruptRepresentations();
  await checkConcurrentWrites();
  await checkConcurrentRecovery();
  await checkDiskFailure();
  await checkActivationFailure();
  await checkActivationRecovery();
  await checkRemovedEmptyGeneration();
  await checkUnpublishedGenerations();
  await checkPartialDeployment();
  await checkFailedRollback();
  await checkCompletionFailure();
  await checkCompleteRetention();
  await checkCompletionOnReuse();
  await checkUndatedRetention();
  await checkDiscoveryFailures();
  await checkBundleReads();
  await checkRetainedGzip();
  await checkIncompleteListing();
  await checkActivationReads();
  await checkInaccessibleGeneration();
  await checkBlockedRemoval();
  await checkVanishingTemporaryFile();
  await checkRetentionOrder();
  await checkClockRollback();
  await checkUnknownAge();
  await checkTransientFailure();
  await checkBusyDirectories();
} finally {
  try {
    await rm(directory, { force: true, recursive: true });
  } catch (error) {
    console.warn(`could not remove ${ directory }: ${ error.message }`);
  }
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

  deepStrictEqual(await readdir(generations), [FIRST_NAME], 'bundles-4 #1');
  const firstFolder = generationFolder(generations, GENERATION);
  deepStrictEqual((await readdir(firstFolder)).toSorted(), ['abc.js', 'abc.js.gz', 'abc.json', 'state'], 'bundles-3 #1');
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

  strictEqual(decoder.decode(await next.get('abc', 'identity')), SCRIPT, 'bundles-4 #2');
  deepStrictEqual(await next.modules('abc'), ['es.array.at'], 'bundles-4 #3');
  strictEqual(await next.has('abc'), false, 'bundles-4 #4');
  strictEqual(await next.getRepresentations('abc', true), null, 'get-bundle-1 #21: a retained copy does not make a planned bundle ready');

  await next.put('abc', { modules: ['es.array.at'], script: SCRIPT });

  strictEqual(await next.has('abc'), true, 'bundles-4 #5');
  const nextFolder = generationFolder(generations, NEXT);
  deepStrictEqual((await readdir(nextFolder)).toSorted(), ['abc.js', 'abc.js.gz', 'abc.json', 'state'], 'bundles-4 #6');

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
  await setState(generationFolder(generations, THIRD), 1);
  await mkdir(join(generations, 'somebody-elses-directory'));
  await utimes(join(generations, 'somebody-elses-directory'), older, older);

  deepStrictEqual(await store({ generation: NEXT }).prune(), [THIRD], 'bundles-4 #7');
  deepStrictEqual((await readdir(generations)).toSorted(), [FIRST_NAME, NEXT_NAME, 'somebody-elses-directory'].toSorted(), 'bundles-4 #8');

  const unlimited = store({ generation: NEXT, retain: null });
  deepStrictEqual(await unlimited.prune(), [], 'bundles-4 #9');
  ok(await unlimited.get('ghi', 'identity'), 'bundles-4 #81');

  await setState(firstFolder, 'unknown');
  const alone = store({ generation: NEXT, retain: 0 });

  strictEqual(await alone.get('ghi', 'identity'), null, 'bundles-4 #10');
  deepStrictEqual(await alone.prune(), [GENERATION], 'bundles-4 #11');
  deepStrictEqual((await readdir(generations)).toSorted(), [NEXT_NAME, 'somebody-elses-directory'].toSorted(), 'bundles-4 #42');
  ok(await restarted.getRepresentations('abc', true), 'bundles-2 #6');
  strictEqual(decoder.decode(await store({ generation: NEXT }).get('abc', 'identity')), SCRIPT, 'bundles-4 #12');
}

async function checkCacheIsolation() {
  // Unrelated build assets can also live under a 16-digit hash.
  const cache = join(directory, 'cache');
  const assets = join(cache, THIRD);
  await store({ directory: cache }).put('abc', { modules: [], script: SCRIPT });
  const root = join(cache, 'core-js-service');
  const folder = generationFolder(root, GENERATION);
  await setState(folder, 1);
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
  deepStrictEqual((await readdir(root)).toSorted(), [GENERATION, FIRST_NAME], 'bundles-4 #65');
  strictEqual(await store({ directory: cache, generation: NEXT }).has('abc'), false, 'bundles-4 #66');
}

async function checkLinkedGeneration() {
  const cache = join(directory, 'linked');
  const root = join(cache, 'core-js-service');
  const external = join(directory, 'external');
  await store({ directory: external }).put('outside', sample);
  const target = generationFolder(join(external, 'core-js-service'), GENERATION);
  const original = await times(target);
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
  deepStrictEqual(reported.map(([code]) => code), ['bundles:no-disk', 'bundles:no-activation-time'], 'bundles-2: report blocked writes');
  deepStrictEqual(await times(target), original, 'bundles-4: leave the linked state alone');
  strictEqual((await readdir(target)).includes('inside.json'), false, 'bundles-4: no writes outside the cache');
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
  await setState(generationFolder(root, GENERATION), 1);
  await setState(folder, 2);

  const retained = store({ ...variants, generation: THIRD });
  strictEqual(Buffer.compare(await retained.get('abc', 'gzip'), await second.get('abc', 'gzip')), 0, 'bundles-4 #33');
  strictEqual(Buffer.compare(await retained.get('abc', 'identity'), await first.get('abc', 'identity')), 0, 'bundles-4 #34');
  strictEqual(await retained.has('abc'), false, 'bundles-4 #35');
  await writeFile(join(folder, 'abc.js.gz'), 'corrupt');
  const repaired = store({ ...variants, generation: THIRD });
  strictEqual(Buffer.compare(await repaired.get('abc', 'gzip'), await first.get('abc', 'gzip')), 0, 'bundles-5 #23');

  const activationMarker = join(folder, 'state');
  await rm(activationMarker);
  for (const invalidMarker of ['unknown', '', null]) {
    if (invalidMarker === null) await mkdir(activationMarker);
    else if (invalidMarker) await writeFile(activationMarker, invalidMarker);
    const interrupted = `${ randomUUID() }.removing`;
    await mkdir(join(root, interrupted));
    const kept = warnings();
    const withinLimit = store({ ...variants, generation: THIRD, warn: kept.warn });
    await withinLimit.put('def', source);
    deepStrictEqual(await withinLimit.prune(), [], 'bundles-4 #43');
    deepStrictEqual(kept.reported, [], 'bundles-4 #44');
    strictEqual((await readdir(root)).includes(interrupted), false, 'bundles-4: cleanup ran within the retention limit');
    const overLimit = warnings();
    const afterMarkerFailure = store({ ...variants, generation: THIRD, retain: 1, warn: overLimit.warn });
    strictEqual(decoder.decode(await afterMarkerFailure.get('abc', 'identity')), SCRIPT, 'bundles-4 #39');
    await afterMarkerFailure.put('def', source);
    deepStrictEqual(await afterMarkerFailure.prune(), [], 'bundles-4 #40');
    deepStrictEqual(overLimit.reported.map(([condition]) => condition), ['bundles:undated'], 'bundles-4 #45');
    deepStrictEqual((await readdir(join(variants.directory, 'core-js-service'))).toSorted(), [FIRST_NAME, NEXT_NAME, THIRD_NAME].toSorted(), 'bundles-4 #41');
    await rm(join(root, THIRD_NAME), { recursive: true });
    await rm(activationMarker, { recursive: true, force: true });
  }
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
  deepStrictEqual((await readdir(published)).toSorted(), ['abc.js', 'abc.js.gz', 'abc.json', 'state'], 'bundles-3 #3');
  strictEqual(decoder.decode(await store(shared).get('abc', 'identity')), SCRIPT, 'bundles-3 #4');

  const writer = store(shared);
  await writer.put('abc', bundle);
  await writer.put('def', { modules: [], script: '' });
  for (const reader of [writer, store(shared)]) {
    strictEqual(decoder.decode(await reader.get('abc', 'identity')), SCRIPT, 'bundles-4 #16');
    deepStrictEqual(await reader.modules('abc'), bundle.modules, 'bundles-4 #17');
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
  strictEqual(await store({ directory: join(parentFile, 'nested') }).has('recovered'), true, 'bundles-2 #6');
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
  await rm(join(folder, 'state'));
  await mkdir(join(folder, 'state'));

  const { service: reopened, bundles } = createRuntime(activationOptions);
  const { ready, warmed } = reopened.start();
  strictEqual(await ready, false, 'bundles-4 #29');
  strictEqual(messages.length, 1, 'bundles-4 #30');
  ok(messages[0].includes('activation time'), 'bundles-4 #31');
  await warmed;
  await bundles.put('def', { modules: [], script: SCRIPT });
  strictEqual(await readFile(join(folder, 'def.js'), 'utf8'), SCRIPT, 'bundles-4 #32');
  await rm(join(root, generationName(initial.plan.generation)), { recursive: true });
  await bundles.put('late', { modules: [], script: SCRIPT });
  deepStrictEqual(await readdir(join(activationOptions.directory, 'core-js-service')), [], 'bundles-4 #87');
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
  } finally {
    full.mock.restore();
    syncBuiltinESMExports();
  }

  reported.length = 0;
  const unsupported = mock.method(fs.promises, 'link', async () => {
    throw Object.assign(new Error('unsupported'), { code: 'ENOTSUP' });
  });
  syncBuiltinESMExports();
  try {
    await disk.put('second', bundle);
    deepStrictEqual(reported, [], 'bundles-4 #89: recovery works without hard links');
  } finally {
    unsupported.mock.restore();
    syncBuiltinESMExports();
  }
  const folder = generationFolder(root, GENERATION);
  ok((await times(folder))[0] > 0, 'bundles-4 #90');
  deepStrictEqual((await readdir(folder)).filter(file => file.endsWith('.tmp')), [], 'bundles-3: recovery leaves no temporary files');
  const reopened = store({ directory: target });
  strictEqual(await reopened.has('second'), true, 'bundles-2 #7');
  strictEqual(decoder.decode(await reopened.get('second', 'identity')), SCRIPT, 'bundles-2: recovered script survives restart');
  strictEqual(decoder.decode(await decompress(await reopened.get('second', 'gzip'))), SCRIPT, 'bundles-2: recovered gzip survives restart');
}

async function checkRemovedEmptyGeneration() {
  const cache = join(directory, 'removed-empty');
  const root = join(cache, 'core-js-service');
  const parent = join(root, FIRST_NAME);
  await mkdir(parent, { recursive: true });
  await setState(parent, 1);
  const disk = store({ directory: cache });
  strictEqual(await disk.has('first'), false, 'bundles-4 #164: discovery saw an empty generation');
  await rm(parent, { recursive: true });
  await disk.put('first', { modules: [], script: SCRIPT });
  deepStrictEqual(await readdir(root), [], 'bundles-4 #165: a late write must not recreate the directory');
  strictEqual(await disk.has('first'), true, 'bundles-2 #9: the bundle is still available in memory');
}

async function checkUnpublishedGenerations() {
  const bundle = { modules: [], script: SCRIPT };
  for (const retain of [0, 1, null]) {
    const options = { directory: join(directory, `unpublished-${ retain }`), retain };
    const root = join(options.directory, 'core-js-service');
    const previous = store({ ...options, generation: NEXT });
    await previous.put('previous', bundle);
    await previous.activate();
    await setState(generationFolder(root, NEXT), 200);

    // A failed retry can leave an empty directory newer than the last successful deployment.
    const empty = join(root, FIRST_NAME);
    await mkdir(empty);
    await setState(empty, 300);
    await writeFile(join(empty, 'pending.js'), SCRIPT);
    await store(options).prune();
    ok((await readdir(root)).includes(NEXT_NAME), `bundles-4 #91: retain ${ retain }`);

    const current = store({ ...options, generation: THIRD });
    deepStrictEqual(await current.modules('previous'), retain === 0 ? null : [], `bundles-4 #92: retain ${ retain }`);
    await current.put('current', bundle);
    await current.activate();
    await current.prune();
    strictEqual((await readdir(root)).includes(NEXT_NAME), retain !== 0, `bundles-4 #93: retain ${ retain }`);

    const restarted = store({ ...options, generation: THIRD });
    deepStrictEqual(await restarted.modules('previous'), retain === 0 ? null : [], `bundles-4 #94: retain ${ retain }`);
    await restarted.prune();
    strictEqual((await readdir(root)).includes(FIRST_NAME), retain === null, `bundles-4 #95: retain ${ retain }`);
  }

  const cache = join(directory, 'unpublished-order');
  const root = join(cache, 'core-js-service');
  const empty = generationName('3333333333333333');
  const latest = '2222222222222222';
  for (const [generation, time] of [[GENERATION, 100], [NEXT, 200]]) {
    await store({ directory: cache, generation }).put(generation, bundle);
    await setState(generationFolder(root, generation), time);
  }
  await mkdir(join(root, empty));
  await setState(join(root, empty), 300);
  const current = store({ directory: cache, generation: THIRD });
  deepStrictEqual(await current.modules(NEXT), [], 'bundles-4 #99');
  strictEqual(await current.modules(GENERATION), null, 'bundles-4 #100');
  await current.put('current', bundle);
  await current.activate();
  deepStrictEqual((await current.prune()).toSorted(), ['3333333333333333', GENERATION], 'bundles-4 #101');
  deepStrictEqual((await readdir(root)).toSorted(), [NEXT_NAME, THIRD_NAME].toSorted(), 'bundles-4 #102');

  const next = store({ directory: cache, generation: latest });
  await next.put('latest', bundle);
  await next.activate();
  deepStrictEqual(await next.prune(), [NEXT], 'bundles-4 #103');
  deepStrictEqual((await readdir(root)).toSorted(), [THIRD_NAME, generationName(latest)].toSorted(), 'bundles-4: expired incomplete generation');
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
  const folder = generationFolder(root, partial.plan.generation);
  strictEqual((await times(folder))[1], 0, 'bundles-4 #104');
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
  ok((await times(folder))[1] > 0, 'bundles-4 #109');
  strictEqual((await readdir(root)).includes(generationName(previous.plan.generation)), false, 'bundles-4 #110');
}

async function checkFailedRollback() {
  const cache = join(directory, 'failed-rollback');
  const root = join(cache, 'core-js-service');
  const options = { directory: cache, targets: { ie: '11' } };
  const rollback = { ...options, scope: ['es.promise.any'] };
  const original = createService(rollback);
  await original.start().warmed;
  const folder = generationFolder(root, original.plan.generation);
  const [, confirmed] = await times(folder);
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
  const [active, successful] = await times(folder);
  ok(active > confirmed, 'bundles-4: the rollback advanced the activation time');
  strictEqual(successful, confirmed, 'bundles-4: the failed rollback kept its earlier confirmation');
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
      const state = path.basename(target) === 'state';
      const confirming = state && JSON.parse(await readFile(source)).confirmed > 0;
      const blocked = block === 'bundle' ? target.endsWith('.js') : state && (block === 'full') === confirming;
      if (blocked) throw Object.assign(new Error('full'), { code: 'ENOSPC' });
      return rename(source, target);
    });
    syncBuiltinESMExports();
    try {
      deepStrictEqual((await service.start().warmed).failed, [], `bundles-4 #111: ${ block }`);
      strictEqual(messages.length, block === 'activation' ? 2 : 1, `bundles-4 #112: ${ block }`);
      ok((await readdir(root)).includes(FIRST_NAME), `bundles-4 #113: ${ block } failure prevents pruning`);
    } finally {
      failure.mock.restore();
      syncBuiltinESMExports();
    }
    const { ready, warmed } = createService(options).start();
    strictEqual(await ready, block !== 'full', `bundles-4 #114: ${ block }`);
    await warmed;
    deepStrictEqual(await readdir(root), [generationName(service.plan.generation)], `bundles-4 #115: ${ block }`);
    ok((await times(generationFolder(root, service.plan.generation)))[1] > 0, `bundles-4 #116: ${ block }`);
  }
}

async function checkCompleteRetention() {
  const cache = join(directory, 'two-previous');
  const root = join(cache, 'core-js-service');
  const names = Array.from({ length: 7 }, (_, index) => String(index).padStart(16, '0'));
  for (const [index, name] of names.entries()) {
    const disk = store({ directory: cache, generation: name, retain: 0 });
    await disk.put(name, { modules: [], script: SCRIPT });
    await setState(generationFolder(root, name), index + 1, index < 3 || index === 6 ? index + 1 : 0);
  }
  // Two most recent partial generations and two earlier complete ones, each counted once.
  const current = store({ directory: cache, generation: names[6], retain: 2 });
  const kept = [names[1], names[2], names[4], names[5], names[6]];
  for (const name of names) strictEqual(Boolean(await current.modules(name)), kept.includes(name), `bundles-4 #117: ${ name }`);
  deepStrictEqual((await current.prune()).toSorted(), [names[0], names[3]], 'bundles-4 #118');
  deepStrictEqual((await readdir(root)).toSorted(), kept.map(generationName), 'bundles-4 #119');
}

async function checkCompletionOnReuse() {
  const options = { directory: join(directory, 'reuse'), scope: [], targets: { ie: '11' }, retain: null, compression: { identity: true, gzip: true, br: true } };
  const initial = createService(options);
  const root = join(options.directory, 'core-js-service');
  await initial.start().warmed;
  const folder = generationFolder(root, initial.plan.generation);
  ok((await times(folder))[1] > 0, 'bundles-4 #120: unlimited retention also records completion');
  await setState(folder, 1);
  const old = store(options);
  await old.put('old', { modules: [], script: SCRIPT });

  const cancelled = new AbortController();
  const reused = createService({ ...options, retain: 0 }).start({
    signal: cancelled.signal,
    beforeBuckets: () => cancelled.abort(),
  });
  strictEqual(await reused.ready, false, 'bundles-4 #127: all planned bundles are on disk');
  await reused.warmed;
  strictEqual((await times(folder))[1], 0, 'bundles-4 #128: cancelled before publication');
  ok((await readdir(root)).includes(FIRST_NAME), 'bundles-4 #129');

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
    strictEqual((await times(folder))[1], 0, 'bundles-4: cancellation before the state write skips confirmation');
    ok((await readdir(root)).includes(FIRST_NAME), 'bundles-4: no cleanup on cancellation during verification');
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
  ok((await times(folder))[1] > 0, 'bundles-4 #122');
  ok((await readdir(root)).includes(FIRST_NAME), 'bundles-4 #123');

  const [, confirmed] = await times(folder);
  for (const extension of ['.js', '.js.gz', '.js.br', '.json']) {
    const file = join(folder, initial.plan.baseline.bundleId + extension);
    const saved = await readFile(file);
    const messages = [];
    const interrupted = createService({ ...options, retain: 0, warn: message => messages.push(message) });
    await interrupted.start({ beforeBuckets: () => rm(file) }).warmed;
    strictEqual(messages.length, 1, `bundles-4: report missing ${ extension } on reuse`);
    strictEqual((await times(folder))[1], confirmed, 'bundles-4: failed verification keeps the previous confirmation');
    ok((await readdir(root)).includes(FIRST_NAME), 'bundles-4: failed verification prevents pruning');
    await writeFile(file, saved);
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
  const folder = generationFolder(root, NEXT);
  for (const [method, blocked, retain] of [
    ['lstat', join(root, FIRST_NAME), 1],
    ['readFile', join(folder, 'state'), 1],
    ['readdir', root, 0],
  ]) {
    await store({ directory: cache, generation: oldest }).put('old', sample);
    await store({ directory: cache }).put('one', sample);
    await store({ directory: cache, generation: NEXT }).put('two', sample);
    await setState(generationFolder(root, oldest), 1);
    await setState(generationFolder(root, GENERATION), 2);
    await withReadFailure({ method, file: blocked, persistent: true }, async () => {
      const { warn, reported } = warnings();
      const reader = store({ directory: cache, generation: THIRD, retain, warn });
      if (retain) ok(await reader.get('two', 'identity'), `bundles-4: persistent ${ method } failure is isolated`);
      await reader.activate();
      strictEqual(await reader.complete(), false, `bundles-4: persistent ${ method } failure blocks publication`);
      strictEqual(reported[0]?.[0], 'bundles:no-activation-time', 'bundles-4: report missing activation data');
      ok((await readdir(root)).includes(generationName(oldest)), 'bundles-4: preserve earlier generations');
    });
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

async function checkUndatedRetention() {
  for (const retain of [1, 2]) {
    const cache = join(directory, `undated-${ retain }`);
    const root = join(cache, 'core-js-service');
    await store({ directory: cache }).put('old', sample);
    await rm(join(root, FIRST_NAME, 'state'));
    const dated = [];
    for (let index = 1; index <= 5; index++) {
      const generation = String(index).padStart(16, '0');
      const { warn, reported } = warnings();
      const disk = store({ directory: cache, generation, retain, warn });
      await disk.put(generation, sample);
      ok(await disk.complete(), 'bundles-4: confirm the current deployment');
      await disk.prune();
      dated.push(generationName(generation));
      const expected = [FIRST_NAME, ...dated.slice(-retain - 1)];
      deepStrictEqual((await readdir(root)).toSorted(), expected.toSorted(), 'bundles-4: one missing date does not disable cleanup');
      deepStrictEqual(reported.map(([code]) => code), index > retain ? ['bundles:undated'] : [], 'bundles-4: distinguish undated retention from failed cleanup');
      const restarted = store({ directory: cache, generation, retain });
      ok(await restarted.get('old', 'gzip'), 'bundles-4: undated bundle survives restarts');
    }
  }
}

async function withReadFailure({ method, file, persistent = false }, run) {
  const original = fs.promises[method];
  let failures = 0;
  const read = mock.method(fs.promises, method, async (name, ...args) => {
    if (name === file && (persistent || !failures)) {
      failures++;
      throw Object.assign(new Error('read failed'), { code: 'EIO' });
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
    setHeader(name, value) { this[name] = value; },
    getHeader(name) { return this[name]; },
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
    const fprevious = generationFolder(join(cache, 'core-js-service'), initial.plan.generation);
    await withReadFailure({ method: 'readFile', file: join(fprevious, `${ id }.js.gz`) }, async () => {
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
  await setState(folder, 10, 10);
  await rm(file);
  await withReadFailure({ method: 'readdir', file: folder, persistent: true }, async () => {
    const current = store({ directory: cache, warn, plannedIds: new Set(['one']) });
    await current.put('one', sample);
    await current.activate();
    strictEqual(await current.complete(), false, 'bundles-4: cannot confirm an unreadable directory');
    strictEqual(await readFile(file, 'utf8'), SCRIPT, 'bundles-2: repair a writable cache even without a listing');
    strictEqual((await times(folder))[1], 10, 'bundles-4: retain the previous confirmation');
    deepStrictEqual(reported.map(([code]) => code), ['bundles:no-complete'], 'bundles-4: report failed verification once');
    reported.length = 0;
    const next = store({ directory: cache, generation: NEXT, retain: null, warn });
    strictEqual(await next.get('one', 'identity'), null, 'bundles-2: missing previous listing');
    deepStrictEqual(reported.map(([code]) => code), ['bundles:no-read'], 'bundles-2: warn even without cleanup');
  });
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
    await withReadFailure({ method, file }, async () => {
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
  });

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
  const state = join(folder, 'state');
  await store({ directory: cache }).put('one', sample);
  const future = Date.now() + 60_000;
  await setState(folder, future, future);

  for (const [method, file] of [
    ['readFile', state],
    ['lstat', folder],
    ['readdir', folder],
    ['readdir', root],
  ]) {
    await withReadFailure({ method, file }, async () => {
      const reopened = store({ directory: cache });
      await reopened.activate();
      const [active, confirmed] = await times(folder);
      strictEqual(confirmed, future, 'bundles-4: an interrupted restart preserves its last confirmation');
      ok(active > future, 'bundles-4: order the restart after the clock change');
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

  for (const generation of [GENERATION, NEXT]) {
    const original = await times(folder);
    const { warn, reported } = warnings();
    await withReadFailure({ method: 'readFile', file: state, persistent: true }, async () => {
      const disk = store({ directory: cache, generation, warn });
      await disk.activate();
      ok(await disk.get('one', 'identity'), 'bundles-4: unreadable dates do not hide saved bytes');
      strictEqual(await disk.complete(), false, 'bundles-4: persistent read failure prevents confirmation');
    });
    deepStrictEqual(await times(folder), original, 'bundles-4: preserve unreadable state');
    strictEqual(reported[0]?.[0], 'bundles:no-activation-time', 'bundles-2: report an uncertain activation');
  }
}

async function checkInaccessibleGeneration() {
  const cache = join(directory, 'inaccessible');
  const root = join(cache, 'core-js-service');
  const first = join(root, FIRST_NAME);
  await store({ directory: cache }).put('one', sample);
  const future = Date.now() + 60_000;
  for (const [method, retain, removed] of [['readdir', 1, []], ['readdir', 0, [NEXT]], ['lstat', 0, [NEXT]]]) {
    await store({ directory: cache, generation: NEXT }).put('two', sample);
    const { warn, reported } = warnings();
    if (method === 'lstat') await setState(first, future, future);
    await withReadFailure({ method, file: first, persistent: true }, async () => {
      const current = store({ directory: cache, generation: THIRD, retain, warn });
      await current.put('three', sample);
      await current.activate();
      ok(await current.complete(), 'bundles-4: an inaccessible sibling does not prevent publication');
      deepStrictEqual(await current.prune(), removed, 'bundles-4: only zero retention can ignore a missing listing');
    });
    strictEqual(reported[0]?.[0], 'bundles:no-prune', 'bundles-4: report the inaccessible directory');
  }
  deepStrictEqual((await readdir(root)).toSorted(), [FIRST_NAME, THIRD_NAME], 'bundles-4: remove only accessible older generations');

  const recovered = store({ directory: cache, generation: NEXT, retain: 1 });
  ok(await recovered.get('three', 'gzip'), 'bundles-4: retain the last deployment across a clock rollback and a higher limit');

  for (const [method, file, persistent] of [
    ['lstat', first, false],
    ['readFile', join(first, 'state'), false],
    ['readFile', join(first, 'state'), true],
    ['readdir', join(root, THIRD_NAME), false],
  ]) {
    await store({ directory: cache }).put('one', sample);
    const { warn, reported } = warnings();
    await withReadFailure({ method, file, persistent }, async () => {
      const current = store({ directory: cache, generation: THIRD, retain: 0, warn });
      await current.activate();
      ok(await current.complete(), 'bundles-4: confirm a successful restart');
      deepStrictEqual(await current.prune(), [GENERATION], 'bundles-4: remove the only obsolete directory');
    });
    deepStrictEqual(reported, [], `bundles-4: no cleanup warning after successful removal despite ${ method } failure`);
    const [active, confirmed] = await times(join(root, THIRD_NAME));
    strictEqual(confirmed, active, 'bundles-4: date the new generation once the unreadable predecessor is gone');
  }

  await store({ directory: cache }).put('one', sample);
  const { warn: report, reported: failures } = warnings();
  await withReadFailure({ method: 'readFile', file: join(first, 'state'), persistent: true }, async () => {
    const current = store({ directory: cache, generation: THIRD, retain: 0, warn: report });
    await current.activate();
    ok(await current.complete(), 'bundles-4: verify the plan before cleanup');
    const failure = mock.method(fs.promises, 'rename', async (source, target) => {
      if (target === join(root, THIRD_NAME, 'state')) throw Object.assign(new Error('full'), { code: 'ENOSPC' });
      return rename(source, target);
    });
    syncBuiltinESMExports();
    try {
      deepStrictEqual(await current.prune(), [GENERATION], 'bundles-4: report actual removals even if recording the date fails');
    } finally {
      failure.mock.restore();
      syncBuiltinESMExports();
    }
  });
  deepStrictEqual(failures.map(([code]) => code), ['bundles:no-complete'], 'bundles-4: warn about a failed deferred confirmation');
  ok(await store({ directory: cache, generation: NEXT }).get('three', 'gzip'), 'bundles-4: keep the undated generation readable');
}

async function checkBlockedRemoval() {
  const cache = join(directory, 'concurrent-pruning');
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
    const group = interrupted.has(folder);
    if (!blocked.has(group)) blocked.set(group, path.basename(folder));
    if (blocked.get(group) === path.basename(folder)) {
      throw Object.assign(new Error('busy'), { code: 'EBUSY' });
    }
    return rm(folder, options);
  });
  syncBuiltinESMExports();
  try {
    strictEqual((await other.prune()).length, 1, 'bundles-4 #150: a busy removal does not block another generation');
    strictEqual(blocked.size, 2, 'bundles-4: both fresh and interrupted removals encountered a busy directory');
    deepStrictEqual((await readdir(root)).toSorted(), [NEXT_NAME, ...blocked.values()].toSorted(), 'bundles-4 #151');
    deepStrictEqual(reported.map(([condition]) => condition), ['bundles:no-prune'], 'bundles-4 #152');
  } finally {
    busy.mock.restore();
    syncBuiltinESMExports();
  }
  reported.length = 0;
  const restarted = store({ directory: cache, generation: NEXT, retain: 0, warn });
  await restarted.prune();
  deepStrictEqual(await readdir(root), [NEXT_NAME], 'bundles-4: the next cleanup finishes both interrupted removals');
  strictEqual(decoder.decode(await restarted.get('new', 'identity')), SCRIPT, 'bundles-4: the current bundle survives cleanup');
  deepStrictEqual(reported, [], 'bundles-4: cleanup recovers once the directories are available');
}

async function checkVanishingTemporaryFile() {
  const cache = join(directory, 'vanishing-temporary-file');
  const root = join(cache, 'core-js-service');
  for (const [index, generation] of [GENERATION, NEXT, THIRD].entries()) {
    const disk = store({ directory: cache, generation });
    await disk.put(generation, { modules: [], script: SCRIPT });
    await setState(generationFolder(root, generation), index + 1, generation === NEXT ? 0 : index + 1);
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
    ok((await readdir(root)).includes(FIRST_NAME), 'bundles-4 #141');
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
    await rm(join(folder, 'state'), { recursive: true, force: true });
    throw Object.assign(new Error('busy'), { code: 'EBUSY' });
  });
  syncBuiltinESMExports();
  try {
    deepStrictEqual(await current.prune(), [], 'bundles-4 #73');
    ok(failure.mock.callCount(), 'bundles-4 #74: removal was attempted');
  } finally {
    failure.mock.restore();
    syncBuiltinESMExports();
  }
  const options = { directory: interrupted, generation: THIRD };
  await store(options).prune();
  deepStrictEqual(await store(options).modules(NEXT), [], 'bundles-4 #75');
  deepStrictEqual((await readdir(join(interrupted, 'core-js-service'))).toSorted(), [NEXT_NAME, THIRD_NAME], 'bundles-4 #76');
}

async function checkClockRollback() {
  const cache = join(directory, 'clock-rollback');
  const root = join(cache, 'core-js-service');
  const first = store({ directory: cache });
  await first.put('one', sample);
  const future = Date.now() + 60_000;
  await setState(generationFolder(root, GENERATION), future, future);
  const second = store({ directory: cache, generation: NEXT });
  await second.put('two', sample);
  await second.activate();
  ok(await second.complete(), 'bundles-4: completion survives a backwards clock change');
  const third = store({ directory: cache, generation: THIRD });
  deepStrictEqual(await third.modules('two'), [], 'bundles-4: prefer the most recently started service');
  strictEqual(await third.modules('one'), null, 'bundles-4: an older deployment cannot take both slots');
}

async function checkUnknownAge() {
  const target = join(directory, 'unknown-age');
  for (const [generation, id] of [[GENERATION, 'aaa'], [NEXT, 'bbb']]) {
    const disk = store({ directory: target, generation });
    await disk.put(id, { modules: [], script: SCRIPT });
    await disk.activate();
  }
  const folder = generationFolder(join(target, 'core-js-service'), GENERATION);
  for (const [time, confirmed] of [['unknown', 0], [Number.MAX_SAFE_INTEGER, 0], [Number.MAX_SAFE_INTEGER + 1, 0], [1, 2]]) {
    await setState(folder, time, confirmed);
    const reopened = store({ directory: target, generation: THIRD, retain: 1 });
    deepStrictEqual([await reopened.modules('aaa'), await reopened.modules('bbb')], [[], []], `bundles-4 #78: invalid time ${ time }`);
  }
  const restored = store({ directory: target });
  await restored.activate();
  strictEqual((await times(folder))[1], 0, 'bundles-4: reactivation repairs an undated marker');
  await rm(join(folder, 'state'), { recursive: true });
  strictEqual(await store({ directory: target }).has('aaa'), true, 'bundles-4: missing state leaves current bytes usable');
  const reader = store({ directory: target, generation: THIRD, retain: 1 });
  deepStrictEqual(await reader.modules('aaa'), [], 'bundles-4: missing state loads outside the retention limit');
  deepStrictEqual(await reader.modules('bbb'), [], 'bundles-4: the dated generation still has its slot');

  const { warn, reported } = warnings();
  const next = store({ directory: target, generation: NEXT, retain: 0, warn });
  deepStrictEqual(await next.prune(), [GENERATION], 'bundles-4: zero retention needs no dates to remove old bundles');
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
    strictEqual(reported.reported.length, transient ? 0 : 1, `bundles-3 #5: ${ code }`);
    const reopened = store({ directory: target });
    strictEqual(await reopened.has('abc'), transient, `bundles-3 #6: ${ code }`);
    strictEqual(await reopened.has('def'), true, `bundles-3 #7: ${ code }`);
    ok((await readdir(generationFolder(join(target, 'core-js-service'), GENERATION))).every(file => !file.endsWith('.tmp')), `bundles-3 #8: ${ code }`);
  }
}

async function checkBusyDirectories() {
  const cache = join(directory, 'busy-directories');
  const { warn, reported } = warnings();
  await store({ directory: cache }).put('one', sample);
  const next = store({ directory: cache, generation: NEXT, retain: 0, warn });
  const busy = new Set(['.removing', 'state']);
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
