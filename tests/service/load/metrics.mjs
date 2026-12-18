import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { readOptional } from './resources.mjs';

export function latencyStats(...batches) {
  // Sort a copy so the original samples stay aligned with request numbers.
  const samples = new Float64Array(batches.reduce((count, batch) => count + batch.length, 0));
  let offset = 0;
  for (const batch of batches) {
    samples.set(batch, offset);
    offset += batch.length;
  }
  samples.sort();
  const avg = samples.length ? samples.reduce((sum, duration) => sum + duration, 0) / samples.length : undefined;
  function percentile(quantile) {
    return samples[Math.ceil(quantile * samples.length) - 1];
  }
  return { avg, med: percentile(0.5), 'p(95)': percentile(0.95), 'p(99)': percentile(0.99), max: percentile(1) };
}

function parseCounters(contents) {
  return Object.fromEntries(contents.trim().split('\n').map(line => {
    const [name, value] = line.split(' ', 2);
    return [name, +value];
  }));
}

async function readThreadScheduling(pid) {
  const stats = await readOptional(`/proc/${ pid }/schedstat`);
  if (stats === undefined) return;
  const [busyNs, waitingNs] = stats.split(' ', 2).map(Number);
  return { busyNs, waitingNs };
}

// CPU pressure applies to the kernel. TCP counters apply to the current network namespace.
async function readHostCounters() {
  const [cpu = '', network = ''] = await Promise.all([readOptional('/proc/pressure/cpu'), readOptional('/proc/net/netstat')]);
  const [headers, values] = network.split('\n').filter(line => line.startsWith('TcpExt:'));
  const host = {};
  const pressure = cpu.match(/^some .*total=(?<us>\d+)/)?.groups.us;
  if (pressure) host.cpuPressureUs = Number(pressure);
  if (headers && values) {
    const names = headers.split(' ');
    const counts = values.split(' ');
    for (const name of ['ListenOverflows', 'ListenDrops', 'TCPReqQFullDoCookies']) {
      const index = names.indexOf(name);
      if (index > 0) host[name] = Number(counts[index]);
    }
  }
  return host;
}

// A VM can report a PID that belongs to an unrelated process on the client.
export async function findContainerCgroup(pid, id, read = readFile) {
  const membership = await readOptional(`/proc/${ pid }/cgroup`, read);
  const group = membership?.match(/^0::(?<path>\/[^\n]+)/m)?.groups.path;
  if (group?.split('/').includes('..')) return;
  if (!group?.endsWith(`/${ id }`) && !group?.endsWith(`/docker-${ id }.scope`)) return;
  if (await readOptional(join('/sys/fs/cgroup', group, 'cpu.stat'), read) !== undefined) return group;
}

export async function createContainerSampler(pid, id, readText = readFile) {
  const group = await findContainerCgroup(pid, id, readText);
  if (!group) throw new Error(`Cannot identify the cgroup v2 of container ${ id }`);
  async function read(file, directory = group) {
    try {
      return (await readText(join('/sys/fs/cgroup', directory, file), 'utf8')).trim();
    } catch (error) {
      if (error.code === 'ENOENT' && (directory === '/' || ['memory.peak', 'memory.swap.max'].includes(file))) return;
      throw error;
    }
  }
  const limits = await readContainerLimits(group, read);
  return { counters: readHostCounters, limits, sample };

  async function sample() {
    const [cpu, memory, peak, events, status, mainThread] = await Promise.all([
      read('cpu.stat'),
      read('memory.current'),
      read('memory.peak'),
      read('memory.events'),
      readFile(`/proc/${ pid }/status`, 'utf8'),
      readThreadScheduling(pid),
    ]);
    const rss = status.match(/^VmRSS:\s+(?<kb>\d+) kB$/m)?.groups.kb;
    const peakRss = status.match(/^VmHWM:\s+(?<kb>\d+) kB$/m)?.groups.kb;
    const timeMs = performance.now();
    return {
      timeMs,
      epochMs: performance.timeOrigin + timeMs,
      cpu: parseCounters(cpu),
      memoryBytes: +memory,
      peakMemoryBytes: peak === undefined ? undefined : +peak,
      memoryEvents: parseCounters(events),
      rssBytes: +rss * 1024,
      peakRssBytes: +peakRss * 1024,
      mainThread,
    };
  }
}

async function readContainerLimits(group, read) {
  const files = ['cpuset.cpus.effective', 'cpuset.cpus', 'cpu.max', 'memory.max', 'memory.swap.max'];
  const [cpuset, cpusetConfigured, cpuMax, memoryMax, swapMax] = await Promise.all(files.map(file => read(file)));
  const memoryMaxBytes = memoryMax === 'max' ? memoryMax : +memoryMax;
  const swapMaxBytes = swapMax === undefined || swapMax === 'max' ? swapMax : +swapMax;
  const limits = { cpuset, cpusetConfigured, cpuMax, memoryMaxBytes, swapMaxBytes };
  // A parent can throttle the service even when Docker applied the exact requested limits.
  for (let parent = dirname(group); ; parent = dirname(parent)) {
    const [cpu, memory] = await Promise.all([read('cpu.max', parent), read('memory.max', parent)]);
    const [quota, period] = cpu?.split(' ') ?? [];
    if (quota && quota !== 'max') limits.parentQuota = Math.min(limits.parentQuota ?? Infinity, quota / period);
    if (memory && memory !== 'max') limits.parentMemoryBytes = Math.min(limits.parentMemoryBytes ?? Infinity, +memory);
    if (parent === '/') break;
  }
  return limits;
}

export async function measureLoad(stats, run) {
  const before = await stats.sample();
  const initial = await stats.counters();
  const stopPolling = new AbortController();
  const failure = new AbortController();
  const { signal } = failure;
  const samples = [];
  const errors = new Set();

  const polling = poll();
  let result;
  try {
    result = await run(signal);
  } catch (error) {
    fail(error);
  } finally {
    stopPolling.abort();
    await polling;
  }
  if (errors.size > 1) throw new AggregateError(errors, 'Multiple failures during the traffic step');
  signal.throwIfAborted();

  const after = await stats.sample();
  const delta = counterDeltas(initial, await stats.counters(), stats.portable);
  return { ...result, resources: { before, after, samples, ...delta } };

  async function poll() {
    const timer = stopPolling.signal;
    try {
      while (!timer.aborted) {
        await setTimeout(500, undefined, { signal: timer });
        if (!timer.aborted) samples.push(await stats.sample(signal));
      }
    } catch (error) {
      if (!timer.aborted || error?.cause !== timer.reason) fail(error);
    }
  }

  // The first failure cancels traffic. Log and container cleanup can each wrap that same error.
  function fail(error) {
    if (!signal.aborted) failure.abort(error);
    if (error instanceof AggregateError && error.errors.length) {
      for (const cause of error.errors) fail(cause);
    } else if (error?.name !== 'AbortError' || error.cause !== signal.reason) errors.add(error);
  }
}

function counterDeltas(initial, final, portable) {
  const hostDelta = {};
  for (const [key, value] of Object.entries(initial)) if (key in final) hostDelta[key] = final[key] - value;
  if (!portable) return { hostDelta };
  const { cpuPressureUs, ...networkDelta } = hostDelta;
  return { vmDelta: cpuPressureUs === undefined ? {} : { cpuPressureUs }, networkDelta };
}
