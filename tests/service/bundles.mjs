import { deepStrictEqual, ok, rejects, strictEqual, throws } from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { syncBuiltinESMExports } from 'node:module';
import { mock } from 'node:test';
import { promisify } from 'node:util';
import { brotliDecompress, gunzip } from 'node:zlib';
import createService from '@core-js/service';
import createWarn from '../../packages/core-js-service/internals/infrastructure/warn.js';
import createRuntime from '../../packages/core-js-service/service.js';
import createBundles from '../../packages/core-js-service/internals/infrastructure/bundles.js';
import { COMPRESSION_DEFAULT } from '../../packages/core-js-service/config.js';

const { mkdir, mkdtemp, readdir, readFile, rename, rm, utimes, writeFile } = fs.promises;
const { join } = path;
const { tmpdir } = os;

const decompress = promisify(gunzip);
const decoder = new TextDecoder('utf-8', { ignoreBOM: true });
const SCRIPT = '!function () { \'use strict\'; var polyfilled = true; }();\n';
const GENERATION = 'a1b2c3d4e5f60718';
const NEXT = '00112233445566aa';
const THIRD = 'ffeeddccbbaa9988';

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
// Give retained generations distinct ages even on filesystems with coarse timestamps.
const older = new Date(Date.now() - 60_000);

try {
  await checkRestartAndRetention();
  await checkCacheIsolation();
  await checkCompressedBundles();
  await checkRetainedEncodings();
  await checkCorruptRepresentations();
  await checkConcurrentWrites();
  await checkDiskFailure();
  await checkActivationFailure();
  await checkActivationRecovery();
  await checkPruneRace();
  await checkRetentionOrder();
  await checkUnknownAge();
  await checkTransientFailure();
} finally {
  try {
    await rm(directory, { force: true, recursive: true });
  } catch (error) {
    // Keep the original test failure visible.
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

  deepStrictEqual(await readdir(generations), [GENERATION], 'bundles-4 #1');
  deepStrictEqual((await readdir(join(generations, GENERATION))).toSorted(), ['abc.js', 'abc.js.gz', 'abc.json'], 'bundles-3 #1');
  // Later releases read these digests, so their format is part of the cache.
  const { digests } = JSON.parse(await readFile(join(generations, GENERATION, 'abc.json')));
  strictEqual(digests.identity, createHash('sha256').update(SCRIPT).digest('base64url'), 'bundles-5 #24');

  const restarted = store();

  strictEqual(await restarted.has('abc'), true, 'bundles-4 #53');
  strictEqual(decoder.decode(await restarted.get('abc', 'identity')), SCRIPT, 'bundles-2 #1');
  deepStrictEqual(await restarted.modules('abc'), ['es.array.at'], 'bundles-2 #2');
  for (const encoding of disk.encodings) {
    deepStrictEqual((await restarted.getRepresentations('abc')).get(encoding), (await disk.getRepresentations('abc')).get(encoding), 'bundles-5 #1');
  }
  strictEqual(await restarted.has('missing'), false, 'bundles-4 #54');

  // Only the first generation contains ghi.
  await disk.put('ghi', { modules: [], script: SCRIPT });

  // Retained bundles can be served but still need warming in the new generation.
  const next = store({ generation: NEXT });

  strictEqual(decoder.decode(await next.get('abc', 'identity')), SCRIPT, 'bundles-4 #2');
  deepStrictEqual(await next.modules('abc'), ['es.array.at'], 'bundles-4 #3');
  strictEqual(await next.has('abc'), false, 'bundles-4 #4');
  strictEqual(await next.getRepresentations('abc', true), null, 'get-bundle-1 #21: a retained copy does not make a planned bundle ready');

  await next.put('abc', { modules: ['es.array.at'], script: SCRIPT });

  strictEqual(await next.has('abc'), true, 'bundles-4 #5');
  deepStrictEqual((await readdir(join(generations, NEXT))).toSorted(), ['abc.js', 'abc.js.gz', 'abc.json'], 'bundles-4 #6');

  // A missing or invalid module list must trigger a rebuild.
  for (const metadata of ['{', '{"written":"by something else"}', '{"modules":[{}]}']) {
    await writeFile(join(generations, NEXT, 'abc.json'), metadata);
    const recovered = store({ generation: NEXT });
    strictEqual(await recovered.has('abc'), false, 'bundles-4 #6a');
    strictEqual(decoder.decode(await recovered.get('abc', 'identity')), SCRIPT, 'bundles-4 #38');
  }
  await writeFile(join(generations, NEXT, 'abc.json'), JSON.stringify({ modules: ['es.array.at'] }));
  strictEqual(await store({ generation: NEXT }).has('abc'), true, 'bundles-4 #6b');

  await mkdir(join(generations, THIRD));
  await utimes(join(generations, THIRD), older, older);
  // Only directories named after generations participate in retention.
  await mkdir(join(generations, 'somebody-elses-directory'));
  await utimes(join(generations, 'somebody-elses-directory'), older, older);

  deepStrictEqual(await store({ generation: NEXT }).prune(), [THIRD], 'bundles-4 #7');
  deepStrictEqual((await readdir(generations)).toSorted(), [GENERATION, NEXT, 'somebody-elses-directory'].toSorted(), 'bundles-4 #8');

  const unlimited = store({ generation: NEXT, retain: null });
  deepStrictEqual(await unlimited.prune(), [], 'bundles-4 #9');
  ok(await unlimited.get('ghi', 'identity'), 'bundles-4 #81');

  // With retention disabled, skip old generations even in memory.
  const alone = store({ generation: NEXT, retain: 0 });

  strictEqual(await alone.get('ghi', 'identity'), null, 'bundles-4 #10');
  await writeFile(join(generations, GENERATION, '.activated'), 'unknown');
  deepStrictEqual(await alone.prune(), [GENERATION], 'bundles-4 #11');
  deepStrictEqual((await readdir(generations)).toSorted(), [NEXT, 'somebody-elses-directory'].toSorted(), 'bundles-4 #42');
  // A running instance keeps serving the generation another one has just removed.
  ok(await restarted.getRepresentations('abc', true), 'bundles-2 #6');
  strictEqual(decoder.decode(await store({ generation: NEXT }).get('abc', 'identity')), SCRIPT, 'bundles-4 #12');
}

async function checkCacheIsolation() {
  // Another tool can use the same hash format and even store JS and JSON together.
  const cache = join(directory, 'cache');
  const assets = join(cache, THIRD);
  await store({ directory: cache }).put('abc', { modules: [], script: SCRIPT });
  await utimes(join(cache, 'core-js-service', GENERATION), older, older);
  await mkdir(assets);
  await writeFile(join(assets, 'app.js'), SCRIPT);
  await writeFile(join(assets, 'app.json'), '{}');

  // Even a complete generation from the old layout stays outside the managed cache.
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
  deepStrictEqual(await current.prune(), [], 'bundles-4 #60');
  // An interrupted write can leave scripts without their JSON sidecar.
  await rm(join(cache, 'core-js-service', GENERATION, 'abc.json'));
  await current.put('abc', { modules: [], script: SCRIPT });
  await current.activate();
  deepStrictEqual(await store({ directory: cache, generation: NEXT, retain: 0 }).prune(), [GENERATION], 'bundles-4 #61');
  strictEqual(await readFile(join(assets, 'app.js'), 'utf8'), SCRIPT, 'bundles-4 #62');
  strictEqual(await readFile(join(assets, 'app.json'), 'utf8'), '{}', 'bundles-4 #63');
  deepStrictEqual((await readdir(legacy)).toSorted(), ['.activated', 'vendor.js', 'vendor.json'], 'bundles-4 #68');

  // Moving a trusted generation explicitly restores its bundles.
  await rename(legacy, join(cache, 'core-js-service', GENERATION));
  strictEqual(await store({ directory: cache, compression: { identity: {} } }).has('vendor'), true, 'bundles-4 #70');

  // The service owns the whole generation, including files outside the bundle format.
  await current.put('abc', { modules: [], script: SCRIPT });
  await current.activate();
  await writeFile(join(cache, 'core-js-service', NEXT, 'notes.txt'), 'discard');
  const last = store({ directory: cache, retain: 0 });
  await last.activate();
  deepStrictEqual(await last.prune(), [NEXT], 'bundles-4 #64');
  deepStrictEqual(await readdir(join(cache, 'core-js-service')), [GENERATION], 'bundles-4 #65');
  strictEqual(await store({ directory: cache, generation: NEXT }).has('abc'), false, 'bundles-4 #66');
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
  await writeFile(join(variants.directory, 'core-js-service', GENERATION, '.activated'), '1');
  await writeFile(join(variants.directory, 'core-js-service', NEXT, '.activated'), '2');

  const retained = store({ ...variants, generation: THIRD });
  strictEqual(Buffer.compare(await retained.get('abc', 'gzip'), await second.get('abc', 'gzip')), 0, 'bundles-4 #33');
  strictEqual(Buffer.compare(await retained.get('abc', 'identity'), await first.get('abc', 'identity')), 0, 'bundles-4 #34');
  strictEqual(await retained.has('abc'), false, 'bundles-4 #35');
  // A damaged copy gives way to an older valid one.
  await writeFile(join(variants.directory, 'core-js-service', NEXT, 'abc.js.gz'), 'corrupt');
  const repaired = store({ ...variants, generation: THIRD });
  strictEqual(Buffer.compare(await repaired.get('abc', 'gzip'), await first.get('abc', 'gzip')), 0, 'bundles-5 #23');

  const activationMarker = join(variants.directory, 'core-js-service', NEXT, '.activated');
  await rm(activationMarker);
  for (const invalidMarker of ['unknown', '', null]) {
    if (invalidMarker === null) await mkdir(activationMarker);
    else await writeFile(activationMarker, invalidMarker);
    const kept = warnings();
    const withinLimit = store({ ...variants, generation: THIRD, warn: kept.warn });
    deepStrictEqual(await withinLimit.prune(), [], 'bundles-4 #43');
    deepStrictEqual(kept.reported, [], 'bundles-4 #44');
    const overLimit = warnings();
    const afterMarkerFailure = store({ ...variants, generation: THIRD, retain: 1, warn: overLimit.warn });
    strictEqual(decoder.decode(await afterMarkerFailure.get('abc', 'identity')), SCRIPT, 'bundles-4 #39');
    await afterMarkerFailure.put('def', source);
    deepStrictEqual(await afterMarkerFailure.prune(), [], 'bundles-4 #40');
    deepStrictEqual(overLimit.reported.map(([condition]) => condition), ['bundles:no-prune'], 'bundles-4 #45');
    deepStrictEqual((await readdir(join(variants.directory, 'core-js-service'))).toSorted(), [GENERATION, NEXT, THIRD].toSorted(), 'bundles-4 #41');
    await rm(join(variants.directory, 'core-js-service', THIRD), { recursive: true });
    await rm(activationMarker, { recursive: true });
  }
}

async function checkCorruptRepresentations() {
  const checked = { directory: join(directory, 'integrity'), compression: { ...COMPRESSION_DEFAULT, br: {} } };
  const written = store(checked);
  for (const [extension, label] of [['.js', 'bundles-5 #3'], ['.js.gz', 'bundles-5 #4'], ['.js.br', 'bundles-5 #5']]) {
    await written.put('abc', { modules: [], script: SCRIPT });
    const file = join(checked.directory, 'core-js-service', GENERATION, `abc${ extension }`);
    const bytes = await readFile(file);
    bytes[0] ^= 1;
    await writeFile(file, bytes);
    strictEqual(await store(checked).has('abc'), false, label);
  }

  await written.put('def', { modules: [], script: SCRIPT });
  const identityFile = join(checked.directory, 'core-js-service', GENERATION, 'def.js');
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
  await Promise.all([store(shared).put('abc', bundle), store(shared).put('abc', bundle)]);
  deepStrictEqual(sharedWarn.reported, [], 'bundles-3 #2');
  deepStrictEqual((await readdir(join(sharedDirectory, 'core-js-service', GENERATION))).toSorted(), ['abc.js', 'abc.js.gz', 'abc.json'], 'bundles-3 #3');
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
  // Block only the activation marker when reopening a complete generation.
  const messages = [];
  const activationOptions = {
    directory: join(directory, 'activation'),
    scope: [],
    targets: { ie: '11' },
    warn: message => messages.push(message),
  };
  const initial = createService(activationOptions);
  await initial.start().warmed;
  const folder = join(activationOptions.directory, 'core-js-service', initial.plan.generation);
  const marker = join(folder, '.activated');
  await rm(marker);
  await mkdir(marker);

  const { service: reopened, bundles } = createRuntime(activationOptions);
  const { ready, warmed } = reopened.start();
  strictEqual(await ready, false, 'bundles-4 #29');
  strictEqual(messages.length, 1, 'bundles-4 #30');
  ok(messages[0].includes('activation time'), 'bundles-4 #31');
  await warmed;
  await bundles.put('def', { modules: [], script: SCRIPT });
  strictEqual(await readFile(join(folder, 'def.js'), 'utf8'), SCRIPT, 'bundles-4 #32');
  await rm(folder, { recursive: true });
  await bundles.put('late', { modules: [], script: SCRIPT });
  deepStrictEqual(await readdir(join(activationOptions.directory, 'core-js-service')), [], 'bundles-4 #87');
}

async function checkActivationRecovery() {
  const target = join(directory, 'full-disk');
  const folder = join(target, 'core-js-service', GENERATION);
  const bundle = { modules: [], script: SCRIPT };
  const disk = store({ directory: target });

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
    deepStrictEqual(await readdir(folder), [], 'bundles-4 #88: no empty activation marker');
  } finally {
    full.mock.restore();
    syncBuiltinESMExports();
  }

  // The volume accepts writes again but does not support hard links.
  const unsupported = mock.method(fs.promises, 'link', async () => {
    throw Object.assign(new Error('unsupported'), { code: 'ENOTSUP' });
  });
  syncBuiltinESMExports();
  try {
    await disk.put('second', bundle);
    ok(unsupported.mock.callCount(), 'bundles-4 #89');
  } finally {
    unsupported.mock.restore();
    syncBuiltinESMExports();
  }
  ok(Number(await readFile(join(folder, '.activated'), 'utf8')) > 0, 'bundles-4 #90');
  strictEqual(await store({ directory: target }).has('second'), true, 'bundles-2 #7');
}

async function checkRetentionOrder() {
  const bundle = { modules: [], script: SCRIPT };
  async function deploy(target, generation, retain = 1) {
    const disk = store({ directory: target, generation, retain });
    await disk.put(generation, bundle);
    await disk.activate();
    return disk;
  }

  // Interrupt recursive removal after the marker has gone, then restart on the same disk.
  const interrupted = join(directory, 'interrupted');
  for (const name of [GENERATION, NEXT]) await deploy(interrupted, name);
  const current = await deploy(interrupted, THIRD);
  const failure = mock.method(fs.promises, 'rm', async folder => {
    await rm(join(folder, '.activated'), { force: true });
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
  deepStrictEqual((await readdir(join(interrupted, 'core-js-service'))).toSorted(), [NEXT, THIRD], 'bundles-4 #76');

  // Older instances must leave newer deployments alone even before their own files are removed.
  const overlap = join(directory, 'overlap');
  const first = await deploy(overlap, GENERATION, 0);
  await deploy(overlap, NEXT, 0);
  deepStrictEqual(await first.prune(), [], 'bundles-4 #79');
  deepStrictEqual(await store({ directory: overlap, generation: NEXT }).modules(NEXT), [], 'bundles-4 #80');

  // The disk recovers after the first deployment is ready. Its late writes must not make it the newest.
  for (const retain of [0, 1]) {
    const target = join(directory, `recovery-${ retain }`);
    await writeFile(target, '');
    const slow = await deploy(target, GENERATION, retain);
    await rm(target);
    await deploy(target, NEXT, retain);
    await slow.put('recovered', bundle);
    const root = join(target, 'core-js-service');
    const later = new Date(Date.now() + 60_000);
    await utimes(join(root, GENERATION), later, later);
    await slow.prune();
    ok((await readdir(root)).includes(NEXT), `bundles-4 #82: retain ${ retain }`);
    if (retain) {
      const latest = await deploy(target, THIRD);
      deepStrictEqual(await latest.modules(NEXT), [], 'bundles-4 #83');
      deepStrictEqual(await latest.prune(), [GENERATION], 'bundles-4 #84');
      await slow.put('late', bundle);
      deepStrictEqual((await readdir(root)).toSorted(), [NEXT, THIRD], 'bundles-4 #85');
    }
  }

  // Another instance of the same generation has already published a newer activation.
  const shared = join(directory, 'shared-activation');
  await writeFile(shared, '');
  const recovering = await deploy(shared, GENERATION);
  await rm(shared);
  await deploy(shared, GENERATION);
  const marker = join(shared, 'core-js-service', GENERATION, '.activated');
  const activation = await readFile(marker, 'utf8');
  await recovering.put('recovered', bundle);
  strictEqual(await readFile(marker, 'utf8'), activation, 'bundles-4 #86');
  strictEqual(await store({ directory: shared }).has('recovered'), true, 'bundles-2 #8');

  // A superseded instance may finish writing after the next deployment has already pruned it.
  for (const retain of [0, 1]) {
    const target = join(directory, `late-${ retain }`);
    const slow = await deploy(target, GENERATION, retain);
    const expected = retain ? [NEXT, THIRD] : [NEXT];
    for (const name of expected) await (await deploy(target, name, retain)).prune();
    await slow.put('late', bundle);
    await slow.prune();
    deepStrictEqual((await readdir(join(target, 'core-js-service'))).toSorted(), expected, `bundles-4 #77: retain ${ retain }`);
  }
}

async function checkUnknownAge() {
  // Read undated generations after the retained ones.
  const target = join(directory, 'unknown-age');
  for (const [generation, id] of [[GENERATION, 'aaa'], [NEXT, 'bbb']]) {
    const disk = store({ directory: target, generation });
    await disk.put(id, { modules: [], script: SCRIPT });
    await disk.activate();
  }
  await writeFile(join(target, 'core-js-service', GENERATION, '.activated'), '');
  const reopened = store({ directory: target, generation: THIRD, retain: 1 });
  deepStrictEqual([await reopened.modules('aaa'), await reopened.modules('bbb')], [[], []], 'bundles-4 #78');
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
    ok((await readdir(join(target, 'core-js-service', GENERATION))).every(file => !file.endsWith('.tmp')), `bundles-3 #8: ${ code }`);
  }
}

async function checkPruneRace() {
  const raceDirectory = join(directory, 'prune-race');
  const race = join(raceDirectory, 'core-js-service');
  const pruner = store({ directory: raceDirectory });
  await pruner.has('abc');
  const vanished = '0000000000000000';
  const fresh = '1122334455667788';
  for (const name of [GENERATION, NEXT, THIRD, vanished]) await mkdir(join(race, name), { recursive: true });
  await utimes(join(race, THIRD), older, older);

  // Change this store's directory immediately after the first listing resolves.
  const realReaddir = readdir;
  let changed = false;
  const listed = mock.method(fs.promises, 'readdir', async (path, ...options) => {
    const entries = await realReaddir(path, ...options);
    if (path !== race || changed) return entries;
    changed = true;
    await rm(join(race, vanished), { recursive: true });
    await mkdir(join(race, fresh));
    return entries.toSorted((a, b) => a.name.localeCompare(b.name));
  });
  syncBuiltinESMExports();
  try {
    deepStrictEqual(await pruner.prune(), [THIRD], 'bundles-4 #19');
  } finally {
    listed.mock.restore();
    syncBuiltinESMExports();
  }
  deepStrictEqual((await readdir(race)).toSorted(), [GENERATION, NEXT, fresh].toSorted(), 'bundles-4 #20');
}
