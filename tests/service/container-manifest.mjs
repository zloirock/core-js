import { deepStrictEqual, rejects } from 'node:assert/strict';
import { loadManifest } from '../../packages/core-js-service-container/manifest.js';

const { mkdtemp, rm, writeFile } = fs.promises;
const { join } = path;
const { tmpdir } = os;

const directory = await mkdtemp(join(tmpdir(), 'core-js-container-manifest-'));
const file = join(directory, 'manifest.json');

async function load(value) {
  await writeFile(file, JSON.stringify(value));
  return loadManifest(file);
}

try {
  deepStrictEqual(await load({ modules: [] }), [], 'container-manifest-1 #1');
  deepStrictEqual(await load({ modules: ['es.array.at', 'es.promise.all', 'es.array.at'] }), ['es.array.at', 'es.promise.all'], 'container-manifest-1 #2');
  deepStrictEqual(await load({ modules: ['es.promise.all', 'es.array.at', 'es.promise.all'] }), ['es.promise.all', 'es.array.at'], 'container-manifest-1 #3');

  await writeFile(file, JSON.stringify({ modules: ['unknown'.repeat(1000)] }));
  function bounded(error) {
    return error.message.startsWith('unknown manifest module: unknown') && error.message.length < 200;
  }
  await rejects(loadManifest(file), bounded, 'container-manifest-2: bound the diagnostic for an invalid name');
  await rejects(loadManifest(join(directory, 'missing.json')), 'container-manifest-2 #1');
  await rejects(loadManifest(directory), 'container-manifest-2 #2');
  await writeFile(file, '{ bad json');
  await rejects(loadManifest(file), 'container-manifest-2 #3');

  for (const name of ['actual', 'es', 'es.array', 'es.array.*', 'core-js/actual/array/at', '__proto__', 'constructor', 'toString']) {
    await writeFile(file, JSON.stringify({ modules: ['es.array.at', name] }));
    await rejects(loadManifest(file), TypeError, `container-manifest-2: reject ${ name } after a valid module`);
  }
  const invalid = [
    null,
    [],
    'modules',
    {},
    { modules: null },
    { modules: 'es.array.at' },
    { modules: [], other: true },
    { modules: [null] },
    { modules: [1] },
    { modules: ['not.a.core-js.module'] },
  ];
  for (const [index, value] of invalid.entries()) {
    await writeFile(file, JSON.stringify(value));
    await rejects(loadManifest(file), `container-manifest-2 #${ index + 4 }`);
  }
} finally {
  try {
    await rm(directory, { recursive: true, force: true });
  } catch (error) {
    console.warn(`could not remove ${ directory }: ${ error.message }`);
  }
}
