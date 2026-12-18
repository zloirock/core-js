import { deepStrictEqual, ok, rejects, strictEqual, throws } from 'node:assert/strict';
import fs, { mkdir, mkdtemp, readdir, readFile, rename, rm, utimes, writeFile } from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mock } from 'node:test';
import { promisify } from 'node:util';
import { brotliDecompress, gunzip } from 'node:zlib';
import createService from '@core-js/service';
import createBundles from '../../packages/core-js-service/internals/infrastructure/bundles.js';
import { COMPRESSION_DEFAULT } from '../../packages/core-js-service/config.js';

const decompress = promisify(gunzip);
const decoder = new TextDecoder('utf-8', { ignoreBOM: true });
const SCRIPT = '!function () { \'use strict\'; var polyfilled = true; }();\n';

function warnings() {
  const reported = [];
  return { reported, warn: (condition, message) => reported.push([condition, message]) };
}

// bytes only, never a path, and asynchronous even where the store is not. a path would pin the
// store to a local disk forever - not because Redis or S3 are hard to write, but because every
// caller would already be built around a file
const memory = createBundles({ generation: 'a1b2c3d4e5f60718', compression: COMPRESSION_DEFAULT, warn: warnings().warn });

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
// the module list is handed out frozen: it is the store's own memory, and the store outlives
// every caller that reads it
ok(Object.isFrozen(await memory.modules('abc')), 'bundles-1 #11');

deepStrictEqual(memory.encodings, ['identity', 'gzip'], 'bundles-1 #14');
strictEqual((await decompress(await memory.get('abc', 'gzip'))).toString('utf8'), SCRIPT, 'the gzip representation decodes to the source script');
strictEqual(await memory.get('abc', 'br'), null, 'bundles-1 #12');

const withBrotli = createBundles({ generation: 'a1b2c3d4e5f60718',
  compression: { ...COMPRESSION_DEFAULT, br: {} }, warn: warnings().warn });

// and what is not asked for is not held: a representation kept in memory but never written would
// make a restart serve less than the process that stored it
const compressedOnly = createBundles({ generation: 'a1b2c3d4e5f60718', compression: { gzip: {} }, warn: warnings().warn });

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
const GENERATION = 'a1b2c3d4e5f60718';
const NEXT = '00112233445566aa';
const THIRD = 'ffeeddccbbaa9988';
function store(options = {}) {
  return createBundles({ directory, generation: GENERATION, compression: COMPRESSION_DEFAULT, retain: 1, warn: warnings().warn, ...options });
}

try {
  const initialWarnings = warnings();
  const disk = store({ warn: initialWarnings.warn });
  deepStrictEqual(await disk.prune(), [], 'bundles-4 #71');
  deepStrictEqual(initialWarnings.reported, [], 'bundles-4 #72: nothing to prune before the first write');

  await disk.put('abc', { modules: ['es.array.at'], script: SCRIPT });

  // one directory per generation of the plan, and a bundle lands in the generation being served
  deepStrictEqual(await readdir(generations), [GENERATION], 'bundles-4 #1');
  // a reader never sees a half-written bundle. the temporary name is renamed WITHIN THE SAME
  // DIRECTORY - a rename across a device boundary is not atomic and throws, so the OS temporary
  // directory cannot be used - and nothing temporary is left behind
  deepStrictEqual((await readdir(join(generations, GENERATION))).toSorted(),
    ['abc.js', 'abc.js.gz', 'abc.json'], 'bundles-3 #1');

  // a restart finds what the previous process built, which is the whole point of the disk
  const restarted = store();

  strictEqual(await restarted.has('abc'), true, 'bundles-4 #53');
  strictEqual(decoder.decode(await restarted.get('abc', 'identity')), SCRIPT, 'bundles-2 #1');
  deepStrictEqual(await restarted.modules('abc'), ['es.array.at'], 'bundles-2 #2');
  for (const encoding of disk.encodings) {
    deepStrictEqual((await restarted.getRepresentations('abc')).get(encoding), (await disk.getRepresentations('abc')).get(encoding),
      'bundles-5 #1');
  }
  strictEqual(await restarted.has('missing'), false, 'bundles-4 #54');

  // a second bundle that only ever exists in the generation being replaced
  await disk.put('ghi', { modules: [], script: SCRIPT });

  // the NEXT generation answers a request for that bundle - the page which named it is already in
  // a browser - but does not count it as its own
  const next = store({ generation: NEXT });

  strictEqual(decoder.decode(await next.get('abc', 'identity')), SCRIPT, 'bundles-4 #2');
  deepStrictEqual(await next.modules('abc'), ['es.array.at'], 'bundles-4 #3');
  strictEqual(await next.has('abc'), false, 'bundles-4 #4');

  // so the warm-up builds it again, into the generation being served: a generation holds every
  // bundle of its plan, which is what makes pruning an older one cost nothing
  await next.put('abc', { modules: ['es.array.at'], script: SCRIPT });

  strictEqual(await next.has('abc'), true, 'bundles-4 #5');
  deepStrictEqual((await readdir(join(generations, NEXT))).toSorted(),
    ['abc.js', 'abc.js.gz', 'abc.json'], 'bundles-4 #6');

  // a sidecar that parses but carries no module list is as unusable as one that does not parse: a
  // bundle taken from it would answer `has` for ever and `modules` never, and the warm-up would keep
  // skipping the rebuild that repairs it
  for (const metadata of ['{', '{"written":"by something else"}', '{"modules":[{}]}']) {
    await writeFile(join(generations, NEXT, 'abc.json'), metadata);
    const recovered = store({ generation: NEXT });
    strictEqual(await recovered.has('abc'), false, 'bundles-4 #6a');
    strictEqual(decoder.decode(await recovered.get('abc', 'identity')), SCRIPT, 'bundles-4 #38');
  }
  await writeFile(join(generations, NEXT, 'abc.json'), JSON.stringify({ modules: ['es.array.at'] }));
  strictEqual(await store({ generation: NEXT }).has('abc'), true, 'bundles-4 #6b');

  // the generation being served stays, and so do the `retain` newest of the rest. the age is set
  // rather than taken from the clock: two directories written in the same millisecond order by luck
  const older = new Date(Date.now() - 60_000);

  await mkdir(join(generations, THIRD));
  await utimes(join(generations, THIRD), older, older);
  // Only directories named after generations participate in retention.
  await mkdir(join(generations, 'somebody-elses-directory'));
  await utimes(join(generations, 'somebody-elses-directory'), older, older);

  deepStrictEqual(await store({ generation: NEXT }).prune(), [THIRD], 'bundles-4 #7');
  deepStrictEqual((await readdir(generations)).toSorted(),
    [GENERATION, NEXT, 'somebody-elses-directory'].toSorted(), 'bundles-4 #8');

  // `null` keeps every generation, `0` keeps only the one being served
  deepStrictEqual(await store({ generation: NEXT, retain: null }).prune(), [], 'bundles-4 #9');

  // `0` answers for memory as well as for the disk: a store keeping no other generation does not
  // read one either, so `ghi` - which only ever existed in the one being replaced - is not served
  const alone = store({ generation: NEXT, retain: 0 });

  strictEqual(await alone.get('ghi', 'identity'), null, 'bundles-4 #10');
  await writeFile(join(generations, GENERATION, '.activated'), 'unknown');
  deepStrictEqual(await alone.prune(), [GENERATION], 'bundles-4 #11');
  deepStrictEqual((await readdir(generations)).toSorted(), [NEXT, 'somebody-elses-directory'].toSorted(), 'bundles-4 #42');
  // and what was pruned is missed by nobody else: the plan is complete in the generation being served
  strictEqual(decoder.decode(await store({ generation: NEXT }).get('abc', 'identity')), SCRIPT, 'bundles-4 #12');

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
  deepStrictEqual(await store({ directory: cache, retain: 0 }).prune(), [NEXT], 'bundles-4 #64');
  deepStrictEqual(await readdir(join(cache, 'core-js-service')), [GENERATION], 'bundles-4 #65');
  strictEqual(await store({ directory: cache, generation: NEXT }).has('abc'), false, 'bundles-4 #66');

  for (const compression of [{ gzip: {} }, { br: {} }, { gzip: {}, br: {} }]) {
    const compressedDirectory = join(directory, Object.keys(compression).join('-'));
    const compressed = store({ directory: compressedDirectory, compression });
    await compressed.put('abc', { modules: [], script: SCRIPT });
    const reloaded = store({ directory: compressedDirectory, compression });
    strictEqual(await reloaded.has('abc'), true, 'bundles-4 #15');
    for (const encoding of compressed.encodings) {
      deepStrictEqual((await reloaded.getRepresentations('abc')).get(encoding),
        (await compressed.getRepresentations('abc')).get(encoding), 'bundles-5 #2');
    }
  }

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

  const activationMarker = join(variants.directory, 'core-js-service', NEXT, '.activated');
  await rm(activationMarker);
  for (const invalidMarker of ['unknown', null]) {
    if (invalidMarker === null) await mkdir(activationMarker);
    else await writeFile(activationMarker, invalidMarker);
    const kept = warnings();
    const withinLimit = store({ ...variants, generation: THIRD, warn: kept.warn });
    deepStrictEqual(await withinLimit.prune(), [], 'bundles-4 #43');
    deepStrictEqual(kept.reported, [], 'bundles-4 #44');
    const overLimit = warnings();
    const afterMarkerFailure = store({ ...variants, generation: THIRD, retain: 1, warn: overLimit.warn });
    strictEqual(decoder.decode(await afterMarkerFailure.get('abc', 'identity')), SCRIPT, 'bundles-4 #39');
    deepStrictEqual(await afterMarkerFailure.prune(), [], 'bundles-4 #40');
    deepStrictEqual(overLimit.reported.map(([condition]) => condition), ['bundles:no-prune'], 'bundles-4 #45');
    deepStrictEqual((await readdir(join(variants.directory, 'core-js-service'))).toSorted(), [GENERATION, NEXT].toSorted(), 'bundles-4 #41');
    await rm(activationMarker, { recursive: true });
  }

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

  const sharedDirectory = join(directory, 'shared');
  const sharedWarn = warnings();
  const shared = { directory: sharedDirectory, warn: sharedWarn.warn };
  const bundle = { modules: ['es.array.at'], script: SCRIPT };
  await Promise.all([store(shared).put('abc', bundle), store(shared).put('abc', bundle)]);
  deepStrictEqual(sharedWarn.reported, [], 'bundles-3 #2');
  deepStrictEqual((await readdir(join(sharedDirectory, 'core-js-service', GENERATION))).toSorted(),
    ['abc.js', 'abc.js.gz', 'abc.json'], 'bundles-3 #3');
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

  // an unusable store falls back to memory. a file in its parent path makes every platform
  // reject writes even when the test runs with elevated privileges
  const parentFile = join(directory, 'file');
  await writeFile(parentFile, '');
  const readOnly = warnings();
  const blocked = createBundles({
    directory: join(parentFile, 'nested'), generation: GENERATION, compression: COMPRESSION_DEFAULT, warn: readOnly.warn,
  });

  await blocked.put('def', { modules: [], script: SCRIPT });

  deepStrictEqual(readOnly.reported.map(([condition]) => condition), ['bundles:no-disk'], 'bundles-2 #3');
  strictEqual(decoder.decode(await blocked.get('def', 'identity')), SCRIPT, 'bundles-2 #4');

  // and it does not keep trying: the warning is reported once, whatever the traffic
  await blocked.put('ghi', { modules: [], script: SCRIPT });
  strictEqual(readOnly.reported.length, 1, 'bundles-2 #5');
  // a store with no disk left has nothing to prune and says nothing more
  deepStrictEqual(await blocked.prune(), [], 'bundles-4 #13');
  strictEqual(readOnly.reported.length, 1, 'bundles-4 #14');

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

  const reopened = createService(activationOptions);
  const { ready, warmed } = reopened.start();
  strictEqual(await ready, false, 'bundles-4 #29');
  strictEqual(messages.length, 1, 'bundles-4 #30');
  ok(messages[0].includes('activation time'), 'bundles-4 #31');
  await warmed;
  await reopened.bundles.put('def', { modules: [], script: SCRIPT });
  strictEqual(await readFile(join(folder, 'def.js'), 'utf8'), SCRIPT, 'bundles-4 #32');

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
  const listed = mock.method(fs, 'readdir', async (path, ...options) => {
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
} finally {
  try {
    await rm(directory, { force: true, recursive: true });
  } catch (error) {
    // a leftover temporary directory cannot break a run, and a failure to remove it must not
    // speak for the assertions above
    console.warn(`could not remove ${ directory }: ${ error.message }`);
  }
}
