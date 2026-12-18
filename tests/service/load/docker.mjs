import { randomUUID } from 'node:crypto';
import { withCleanup } from './cleanup.mjs';
import { DOCKER_TIMEOUT_MS, isExpress } from './config.mjs';

const runtimeTag = 'core-js-service-load-runtime';
const expressTag = 'core-js-service-load-express';

const BUILD_TIMEOUT_MS = 20 * 60_000;
const cleanupOptions = { detached: true, nothrow: true };

async function spawnDocker(args, options) {
  const timeout = args[0] === 'build' ? BUILD_TIMEOUT_MS : DOCKER_TIMEOUT_MS;
  try {
    return await $({ quiet: true, timeout, timeoutSignal: 'SIGKILL', ...options })`docker ${ args }`;
  } catch (error) {
    options.signal?.throwIfAborted();
    if (error.signal !== 'SIGKILL') throw error;
    throw new Error(`Docker ${ args[0] } was killed (timeout ${ timeout } ms)`, { cause: error });
  }
}

export async function runDocker(signal, ...args) {
  signal?.throwIfAborted();
  // Let creation and cleanup finish on Ctrl-C. Short --rm helpers must release their volumes first.
  const [command, subcommand] = args;
  const createsContainer = command === 'create' || (command === 'run' && subcommand === '--rm');
  const createsVolume = command === 'volume' && subcommand === 'create';
  const detached = createsContainer || command === 'rm' || command === 'volume';
  // A disconnected client may never receive the ID. A name alone cannot prove ownership.
  const label = (createsContainer || createsVolume) && `core-js.load=${ randomUUID() }`;
  if (createsContainer) args.splice(1, 0, '--name', `core-js-load-${ randomUUID() }`, '--label', label);
  if (createsVolume) args.splice(2, 0, '--label', label);
  try {
    return (await spawnDocker(args, { detached, signal: detached ? undefined : signal })).stdout.trim();
  } catch (error) {
    if (!label) throw error;
    const cleanup = await removeResourceByLabel(label, createsVolume);
    if (cleanup && !cleanup.ok) throw new AggregateError([error, cleanup], 'Docker creation and cleanup failed');
    throw error;
  }
}

async function removeResourceByLabel(label, isVolume) {
  const list = isVolume ? ['volume', 'ls'] : ['container', 'ls', '--all', '--no-trunc'];
  const found = await spawnDocker([...list, '--quiet', '--filter', `label=${ label }`], cleanupOptions);
  if (!found.ok) return found;
  const id = found.stdout.trim();
  if (!id) return;
  if (isVolume) return spawnDocker(['volume', 'rm', '--force', id], cleanupOptions);
  const result = await spawnDocker(['rm', '--force', id], cleanupOptions);
  // A short-lived --rm helper may have exited since the lookup.
  if (result.exitCode === 1 && result.stderr.trim().endsWith(`No such container: ${ id }`)) return;
  return result;
}

export async function readDockerLogs(signal, id, nothrow = false) {
  signal.throwIfAborted();
  const logs = await spawnDocker(['logs', id], { signal, nothrow });
  signal.throwIfAborted();
  return logs;
}

export async function withTemporaryContainer(args, signal, useContainer) {
  const id = await runDocker(signal, 'create', ...args);
  return withCleanup(() => {
    signal.throwIfAborted();
    return useContainer(id);
  }, () => runDocker(undefined, 'rm', '--force', id));
}

export async function prepareImages({ config, plans }, signal) {
  const images = {};
  const architectures = {};
  const runtime = await prepareImage(runtimeTag, 'packages/core-js-service-container/Dockerfile');
  const prepared = { images, architectures, runtimeImageId: runtime.Id };
  if (plans.every(({ mode }) => !isExpress(mode))) return prepared;

  const express = await prepareImage(expressTag, 'tests/service/load/Dockerfile', '--label', `core-js.runtime=${ runtime.Id }`);
  const layers = express.RootFS.Layers;
  const baseLayers = runtime.RootFS.Layers;
  if (express.Config?.Labels?.['core-js.runtime'] !== runtime.Id || layers.length <= baseLayers.length
    || baseLayers.some((layer, index) => layer !== layers[index])) {
    const hint = config['reuse-images'] ? ' Rebuild without --reuse-images.' : '';
    throw new Error(`Express image does not extend the selected runtime.${ hint }`);
  }
  return { ...prepared, expressImageId: express.Id };

  async function prepareImage(tag, dockerfile, ...args) {
    signal.throwIfAborted();
    if (!config['reuse-images']) {
      console.log(`Preparing ${ tag }`);
      await runDocker(signal, 'build', '-f', dockerfile, '-t', tag, ...args, '.');
    }
    const [image] = JSON.parse(await runDocker(signal, 'image', 'inspect', tag));
    signal.throwIfAborted();
    if (!/^sha256:[\da-f]{64}$/.test(image?.Id) || !image.Architecture || !image.RootFS?.Layers?.length) {
      throw new Error(`Missing or invalid Docker image details for ${ tag }`);
    }
    images[tag] = image.Id;
    architectures[tag] = image.Architecture;
    return image;
  }
}
