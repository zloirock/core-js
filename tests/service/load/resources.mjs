import { readFile } from 'node:fs/promises';

// Validate ranges before Docker setup. Expand them only against the actual CPU mask.
function parseCpuRanges(value) {
  const ranges = [];
  for (const range of value.split(',')) {
    if (!/^\d+(?:-\d+)?$/.test(range)) throw new Error(`Invalid CPU list ${ value }`);
    const [first, last = first] = range.split('-').map(Number);
    if (!Number.isSafeInteger(last) || first > last) throw new Error(`Invalid CPU range ${ range }`);
    if (ranges.some(([low, high]) => first <= high && last >= low)) throw new Error(`Overlapping CPU ranges ${ value }`);
    ranges.push([first, last]);
  }
  return ranges;
}

function expandCpuRanges(ranges, available) {
  const result = new Set();
  for (const [first, last] of ranges) {
    for (let id = first; id <= last; id++) {
      if (available && !available.has(id)) throw new Error(`CPU ${ id } is unavailable to Docker`);
      result.add(id);
    }
  }
  return result;
}

export async function readOptional(path, read = readFile) {
  try {
    return await read(path, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'EACCES') throw error;
  }
}

export async function readCpuTopology(read = readFile) {
  const status = await read('/proc/self/status', 'utf8');
  const mask = status.match(/^Cpus_allowed_list:\s*(?<ids>[\d,-]+)/m)?.groups.ids;
  if (!mask) throw new Error('Cannot determine CPUs available to Docker');
  const ids = [...expandCpuRanges(parseCpuRanges(mask))];
  const topology = await Promise.all(ids.map(async id => {
    const path = `/sys/devices/system/cpu/cpu${ id }/topology/thread_siblings_list`;
    return (await readOptional(path, read))?.trim();
  }));
  if (topology.includes(undefined)) return { cores: ids.map(id => [id]), unknown: true };
  const groups = Map.groupBy(ids, (id, index) => topology[index]);
  return { cores: groups.values().toArray() };
}

export function parseLimits(config) {
  const { cpus, memory } = config;
  const quota = cpus === undefined ? undefined : Number(cpus);
  if (cpus !== undefined && (!/^\d+(?:\.\d{1,2})?$/.test(cpus) || !Number.isFinite(quota) || quota < 0.01)) {
    throw new Error('--cpus must be at least 0.01 with at most two decimal places');
  }
  let memoryBytes;
  if (memory !== undefined) {
    if (!/^[1-9]\d*[gm]$/i.test(memory)) throw new Error('Use a memory limit such as 512m or 2g');
    memoryBytes = Number.parseInt(memory, 10) * 1024 ** (memory.toLowerCase().endsWith('g') ? 3 : 2);
    if (memoryBytes < 6 * 1024 ** 2 || !Number.isSafeInteger(memoryBytes)) throw new Error('Invalid memory limit');
  }

  const serviceRanges = config['service-cpus'] === undefined ? undefined : parseCpuRanges(config['service-cpus']);
  const loadRanges = config['load-cpus'] === undefined ? undefined : parseCpuRanges(config['load-cpus']);
  if (serviceRanges && serviceRanges.reduce((count, [first, last]) => count + last - first + 1, 0) < (quota ?? 0)) {
    throw new Error('Service CPU list is too small for --cpus');
  }
  return { cpus, memory, quota, memoryBytes, serviceRanges, loadRanges };
}

function placeCpus({ serviceRanges, loadRanges, quota }, cores, hasTraffic) {
  const available = new Set(cores.flat());
  const requiredCpus = Math.ceil(quota ?? 0);
  if (requiredCpus > available.size) throw new Error(`Docker only has ${ available.size } available CPUs`);

  const requestedServiceCpus = serviceRanges && expandCpuRanges(serviceRanges, available);
  const reservedLoadCpus = hasTraffic && loadRanges ? expandCpuRanges(loadRanges, available) : undefined;
  const serviceCpus = requestedServiceCpus ?? selectServiceCpus();
  const loadCpus = hasTraffic ? reservedLoadCpus ?? remainingCpus(serviceCpus) : new Set();
  const shared = cores.some(core => core.some(id => serviceCpus.has(id)) && core.some(id => loadCpus.has(id)));
  return { serviceCpus: [...serviceCpus], loadCpus: [...loadCpus], shared };

  function unusedCores(used) {
    return cores.filter(core => core.every(id => !used.has(id)));
  }

  function remainingCpus(used) {
    const separate = unusedCores(used).flat();
    if (separate.length) return new Set(separate);
    const unused = available.difference(used);
    return unused.size ? unused : available;
  }

  function selectServiceCpus() {
    if (!requiredCpus) {
      if (!hasTraffic) return available;
      if (reservedLoadCpus) return remainingCpus(reservedLoadCpus);
      if (cores.length === 1) return new Set([cores[0][0]]);
      return new Set(cores.slice(0, Math.ceil(cores.length / 2)).flat());
    }

    // Leave whole cores for traffic when the quota fits on the others.
    const spare = hasTraffic && !reservedLoadCpus ? cores.findLast(core => available.size - core.length >= requiredCpus) : undefined;
    const reserved = reservedLoadCpus ?? new Set(spare);
    const separate = unusedCores(reserved);
    const pool = separate.flat().length >= requiredCpus ? separate : cores;

    // Take one thread per core before using siblings, and shared CPUs last.
    const order = pool.map(core => core[0]).concat(pool.flatMap(core => core.slice(1)));
    const unshared = order.filter(id => !reserved.has(id));
    return new Set([...unshared, ...reserved].slice(0, requiredCpus));
  }
}

export function resolveResources(requested, topology, hasTraffic = true) {
  const { cpus, memory, quota, memoryBytes } = requested;
  const { cores, unknown, dockerMemoryBytes, portable = false } = topology;
  const { serviceCpus, loadCpus, shared } = placeCpus(requested, cores, hasTraffic);
  const warnings = [];
  if (portable) warnings.push('Docker CPU placement does not guarantee physical core isolation on the host.');
  if (unknown) warnings.push('Physical CPU topology unavailable. Check SMT placement manually.');
  if (shared) warnings.push('Service and load generator share CPU resources. Generator contention can affect capacity.');

  const limits = ['--cpuset-cpus', serviceCpus.join(',')];
  if (cpus !== undefined) limits.push('--cpus', cpus);
  if (memory !== undefined) limits.push('--memory', memory, '--memory-swap', memory);
  return { cores, dockerMemoryBytes, portable, serviceCpus, loadCpus, limits, memoryBytes, quota, warnings };
}

export function verifyContainerLimits({ serviceCpus, memoryBytes, quota }, limits) {
  const [max, period] = limits.cpuMax.split(' ', 2);
  const actual = expandCpuRanges(parseCpuRanges(limits.cpuset));
  const affinityMatches = actual.size === serviceCpus.length && serviceCpus.every(id => actual.has(id));
  const quotaMatches = quota === undefined || (Number(max) === Math.round(quota * Number(period))
    && quota <= (limits.parentQuota ?? Infinity));
  const memoryMatches = memoryBytes === undefined || (limits.memoryMaxBytes === memoryBytes && limits.swapMaxBytes === 0
    && memoryBytes <= (limits.parentMemoryBytes ?? Infinity));
  if (!affinityMatches || !quotaMatches || !memoryMatches) {
    throw new Error(`Container limits differ from requested resources: ${ JSON.stringify(limits) }`);
  }
}

export function splitConcurrency(vus, parallelism) {
  const workers = Math.min(vus, parallelism);
  const slotsPerWorker = Math.floor(vus / workers);
  return Array.from({ length: workers }, (_, index) => index < vus % workers ? slotsPerWorker + 1 : slotsPerWorker);
}
