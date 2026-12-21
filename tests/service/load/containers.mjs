import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createInterface } from 'node:readline';
import { withCleanup } from './cleanup.mjs';
import { generatorTimeout, isExpress, releaseNames } from './config.mjs';
import { readDockerLogs, runDocker, withTemporaryContainer } from './docker.mjs';
import { createContainerSampler, findContainerCgroup } from './metrics.mjs';
import { verifyContainerLimits } from './resources.mjs';
import { observeReadiness } from './rollout.mjs';

const { readFile, writeFile } = fs.promises;
const { join } = path;

const fixtureDir = import.meta.dirname;
const containerPort = 3000;
const cacheDir = '/var/cache/core-js';

export async function probeDockerHost(runtimeImageId, signal) {
  const args = ['--network', 'none', '--entrypoint', 'sleep', '--volume', `${ fixtureDir }:/fixture:ro`, runtimeImageId, 'infinity'];
  return withTemporaryContainer(args, signal, async id => {
    await runDocker(signal, 'start', id);
    const pid = Number(await runDocker(signal, 'inspect', '--format', '{{.State.Pid}}', id));
    const topology = JSON.parse(await runDocker(signal, 'exec', id, 'node', '/fixture/probe.mjs'));
    const portable = process.platform !== 'linux' || !await findContainerCgroup(pid, id);
    signal.throwIfAborted();
    return { ...topology, portable };
  });
}

async function findFreePort() {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise(resolve => server.close(resolve));
  return port;
}

// Only the driver uses the published port. The generator stays on container loopback.
function parsePublishedPort(address) {
  const port = Number(address.match(/^127\.0\.0\.1:(?<port>\d+)$/)?.groups.port);
  if (!port || port > 65535) throw new Error(`Expected one localhost port, got ${ address }`);
  return port;
}

function serviceArgs({ mode, input, resources: { portable, limits }, runtimeImageId, expressImageId, volume, rollout }, port) {
  const express = isExpress(mode);
  // The metrics probe reads PID 1, even on daemons configured to insert an init process.
  const args = [...limits, '--init=false'];
  if (portable) args.push('--publish', `127.0.0.1::${ port }`);
  else args.push('--network', 'host');
  if (volume) args.push('--volume', `${ volume }:${ cacheDir }`, '--env', `CORE_JS_CACHE_DIR=${ cacheDir }`);
  if (rollout) args.push('--volume', `${ fixtureDir }/time-plan.mjs:/app/time-plan.mjs:ro`, '--env', 'NODE_OPTIONS=--import=/app/time-plan.mjs');
  args.push('--env', portable ? 'HOST=0.0.0.0' : 'HOST=127.0.0.1', '--env', `PORT=${ port }`, '--volume', `${ input }:/input:ro`);
  if (express) args.push('--env', `DELIVERY=${ mode.slice('express-'.length) }`);
  args.push('--env', mode === 'releases' ? 'CORE_JS_RELEASES_DIR=/input/releases' : 'CORE_JS_MANIFEST_PATH=/input/manifest.json');
  return [...args, express ? expressImageId : runtimeImageId];
}

export async function runWithReadyService(instance, useService) {
  const { mode, resources, signal } = instance;
  signal.throwIfAborted();
  const { portable } = resources;
  const port = portable ? containerPort : await findFreePort();
  const statusPaths = mode === 'releases' ? releaseNames.map(release => `/status/${ release }`) : ['/status'];

  return withTemporaryContainer(serviceArgs(instance, port), signal, async id => {
    let readiness;
    let state;
    try {
      const startedAt = performance.now();
      await runDocker(signal, 'start', id);
      signal.throwIfAborted();
      const hostPort = portable ? parsePublishedPort(await runDocker(signal, 'port', id, `${ port }/tcp`)) : port;
      const url = `http://127.0.0.1:${ hostPort }`;
      readiness = await observeReadiness(url, statusPaths, startedAt, signal);
      state = await inspectService(id, signal);
      if (!state.Running) throw new Error('Service exited');
      return await withServiceMetrics(instance, id, state.Pid, stats => {
        verifyContainerLimits(resources, stats.limits);
        return useService({ readiness, url, id }, stats);
      });
    } catch (error) {
      if (signal.aborted) throw error;
      const detail = await serviceFailureDetails(id, signal, state, readiness);
      if (!detail) throw error;
      throw new Error(`${ error.message } (${ detail })`, { cause: error });
    }
  });
}

async function serviceFailureDetails(id, signal, state, readiness) {
  // A previously running service may have been killed during the measurement.
  try {
    if (!state || state.Running) state = await inspectService(id, signal);
  } catch { /* Keep the original failure if Docker is unavailable. */ }
  const { stdall } = await readDockerLogs(signal, id, true);
  if (stdall) console.error(stdall);
  if (!state || (readiness && state.Running)) return;
  return `state: ${ state.Status }, exit: ${ state.ExitCode }, OOM killed: ${ state.OOMKilled }`;
}

async function inspectService(id, signal) {
  return JSON.parse(await runDocker(signal, 'inspect', '--format', '{{json .State}}', id));
}

async function withServiceMetrics({ resources, runtimeImageId, signal }, id, pid, run) {
  if (!resources.portable) return run(await createContainerSampler(pid, id));

  const affinity = resources.loadCpus.length ? ['--cpuset-cpus', resources.loadCpus.join(',')] : [];
  const namespace = `container:${ id }`;
  const args = ['--interactive', '--user', 'node', ...affinity, '--pid', namespace, '--network', namespace, '--cgroupns', 'host'];
  args.push('--volume', `${ fixtureDir }:/fixture:ro`, '--entrypoint', 'node', runtimeImageId, '/fixture/probe.mjs', id);
  return withTemporaryContainer(args, signal, probeId => {
    // eslint-disable-next-line node/require-child-process-timeout -- withMetricsProbe handles cancellation and bounds cleanup after draining the pipes.
    const child = spawn('docker', ['start', '--attach', '--interactive', probeId]);
    return withMetricsProbe(child, signal, run);
  });
}

// Requests are serial. Keep the observer outside the service's CPU and memory limits.
export async function withMetricsProbe(child, signal, run) {
  const lines = createInterface({ input: child.stdout });
  const closed = new AbortController();
  const probeExit = new Promise(resolve => child.once('close', resolve));
  let diagnostic = '';
  let pending = false;
  child.stderr.setEncoding('utf8').on('data', chunk => { diagnostic += chunk; });
  for (const stream of [child, child.stdin, child.stderr, lines]) stream.on('error', error => closed.abort(error));
  lines.once('close', () => closed.abort(new Error('Docker metrics probe stopped')));

  async function request(command, cancel = signal) {
    if (pending) throw new Error('Concurrent metrics requests');
    const active = AbortSignal.any([signal, closed.signal, cancel, AbortSignal.timeout(10_000)]);
    active.throwIfAborted();
    pending = true;
    try {
      const response = once(lines, 'line', { signal: active });
      child.stdin.write(`${ command }\n`);
      const [line] = await response;
      return JSON.parse(line);
    } catch (error) {
      throw active.reason ?? error;
    } finally {
      pending = false;
    }
  }

  try {
    return await withCleanup(async () => {
      const limits = await request('limits');
      return run({ limits, portable: true, sample: cancel => request('sample', cancel), counters: () => request('counters') });
    }, async () => {
      // Give the probe EOF and drain both pipes before removing its container.
      const timer = setTimeout(() => child.kill('SIGKILL'), 1000);
      child.stdin.end();
      await probeExit;
      clearTimeout(timer);
      lines.close();
    });
  } catch (error) {
    if (error === closed.signal.reason && diagnostic.trim()) throw new Error(diagnostic.trim(), { cause: error });
    throw error;
  }
}

export async function withCacheVolume({ cache, signal, runtimeImageId }, run) {
  signal.throwIfAborted();
  if (cache !== 'disk') return run();
  const volume = `core-js-load-${ randomUUID() }`;
  await runDocker(signal, 'volume', 'create', volume);
  return withCleanup(async () => {
    await runDocker(signal, 'run', '--rm', '--network', 'none', '--user', 'root', '--volume', `${ volume }:${ cacheDir }`, runtimeImageId, 'chown', 'node:node', cacheDir);
    signal.throwIfAborted();
    return run(volume);
  }, () => runDocker(undefined, 'volume', 'rm', volume));
}

export async function checkServiceLogs({ signal, volume }, id) {
  const { stdout, stderr } = await readDockerLogs(signal, id);
  if (volume && stderr.includes('the bundles cannot be written')) throw new Error('Service fell back to memory-only caching');
  return stdout;
}

function generatorArgs({ vus, resources, input, duration, runtimeImageId }, { id, url, directory, scenario, rate }, label) {
  const network = resources.portable ? `container:${ id }` : 'host';
  const baseUrl = resources.portable ? `http://127.0.0.1:${ containerPort }` : url;
  const args = ['--network', network, '--cpuset-cpus', resources.loadCpus.join(','), '--user', `${ process.getuid() }:${ process.getgid() }`];
  args.push('--volume', `${ fixtureDir }:/fixture:ro`, '--volume', `${ directory }:/results`);
  if (scenario.startsWith('rollout')) args.push('--volume', `${ input }/releases:/releases`);
  return [
    ...args,
    '--env',
    `BASE_URL=${ baseUrl }`,
    '--env',
    `SUMMARY=${ label }.json`,
    '--env',
    `SCENARIO=${ scenario }`,
    '--env',
    `VUS=${ vus }`,
    '--env',
    `RATE=${ rate }`,
    '--env',
    `DURATION=${ duration }`,
    runtimeImageId,
    'node',
    '/fixture/node-traffic.mjs',
  ];
}

export async function runGenerator(benchmark, step, spawnClient = spawn) {
  const { signal, duration } = benchmark;
  const { directory, scenario, rate } = step;
  signal.throwIfAborted();
  const label = `${ scenario }-${ rate }`;
  const args = generatorArgs(benchmark, step, label);
  await withTemporaryContainer(args, signal, startGenerator);
  signal.throwIfAborted();
  return JSON.parse(await readFile(join(directory, `${ label }.json`), { signal }));

  async function startGenerator(id) {
    const timeout = generatorTimeout(duration, scenario.startsWith('rollout'));
    const child = spawnClient('docker', ['start', '--attach', id], {
      signal,
      timeout,
      killSignal: 'SIGKILL',
      stdio: ['ignore', 'ignore', 'pipe'],
    });
    let stderr = '';
    let failure;
    child.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
    // Abort emits error before close. Drain stderr before reporting either failure.
    child.once('error', error => { failure = error; });
    const code = await new Promise(resolve => child.once('close', resolve));
    await withCleanup(() => {
      if (failure?.name === 'AbortError') signal.throwIfAborted();
      if (failure) throw failure;
      if (child.signalCode === 'SIGKILL') throw new Error(`Generator ${ label } was killed (timeout ${ timeout } ms)`);
      if (code !== 0) throw new Error(`Generator ${ label } failed: ${ stderr.slice(0, 1800) || child.signalCode || code }`);
    }, () => stderr && writeFile(join(directory, `${ label }.log`), stderr));
  }
}
