import { deepStrictEqual, fail, match, ok, rejects, strictEqual, throws } from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { mock } from 'node:test';
import { MessageChannel, receiveMessageOnPort } from 'node:worker_threads';
import { loadManifest } from '@core-js/service-container/manifest.js';
import { attachResponseChecks, postWorkerResult, prepareRequest, scheduleRequests, summarizeTraffic, waitForWindowEnd } from './generator.mjs';
import { createContainerSampler, findContainerCgroup, latencyStats } from './metrics.mjs';
import { bypassLoopbackProxy, collectRequestFixtures } from './clients.mjs';
import { generatorTimeout, parseConfig } from './config.mjs';
import { parseLimits, readCpuTopology, resolveResources, splitConcurrency, verifyContainerLimits } from './resources.mjs';
import { highestPassingRates, renderReport } from './report.mjs';
import { coversBothReleases, observeReadiness, summarizeRolloutWindows } from './rollout.mjs';
import './check-docker.mjs';

for (const file of ['manifest.json', 'manifest-three.json']) {
  const modules = await loadManifest(path.join(import.meta.dirname, file));
  ok(modules.length, `${ file } must exercise a nonempty scope`);
}

const disk = parseConfig(['--mode=releases', '--scenarios=cold', '--cache=disk']);
deepStrictEqual(disk.plans[0].starts.map(step => step.scenario), ['cold', 'restart']);
strictEqual(generatorTimeout('5m', true), 780_000, 'include both rollout windows and the readiness allowance');
throws(() => parseConfig(['--duration=20000m', '--scenarios=rollout']), /timer range/);
throws(() => parseConfig(['--mode=express-bundle', '--scenarios=200,304']), /supports/, 'reject revalidation on immutable URLs');

for (const [env, expected] of [
  [{}, '127.0.0.1'],
  [{ NO_PROXY: 'localhost' }, 'localhost,127.0.0.1'],
  [{ no_proxy: 'internal', NO_PROXY: 'localhost' }, 'internal,127.0.0.1'],
  [{ NO_PROXY: '*' }, '*'],
]) {
  bypassLoopbackProxy(env);
  strictEqual(env.no_proxy ?? env.NO_PROXY, expected, 'keep existing proxy exclusions for local requests');
}

const { mock: requests } = mock.method(globalThis, 'fetch', fail);
try {
  for (const [path, status] of [['/status/first', 404], ['/status', 502], ['/status', 302]]) {
    const unavailable = new Response('Not ready', { status });
    const ready = Response.json({ baselineReady: true, fullyWarmed: true });
    requests.mockImplementation(() => ready);
    requests.mockImplementationOnce((url, { redirect = 'follow' }) => status === 302 && redirect === 'follow' ? ready : unavailable);
    const result = await observeReadiness('', [path], performance.now(), AbortSignal.timeout(2000));
    const { statusMs } = result[path];
    ok(unavailable.bodyUsed, 'release the failed response before polling again');
    ok(Number.isInteger(statusMs), 'record the first successful status');
    deepStrictEqual(result[path], { statusMs, baselineMs: statusMs, warmedMs: statusMs }, `ignore ${ status } before discovery`);
  }

  const controller = new AbortController();
  requests.resetCalls();
  requests.mockImplementation(() => new Response('<script src="/__core-js/abc.js"></script>'));
  const pending = collectRequestFixtures('', 'express-bundle', [{ scenario: 'html' }, { scenario: '200' }], controller.signal);
  const startedRequests = requests.callCount();
  controller.abort();
  await rejects(pending, { name: 'AbortError' });
  ok(startedRequests, 'start requesting adapter pages');
  ok(requests.calls.every(call => ['/', '/stream'].includes(call.arguments[0])), 'start only adapter pages');
  strictEqual(requests.callCount(), startedRequests, 'stop requesting fixtures after cancellation');

  requests.mockImplementation(() => new Response('x', { headers: { etag: 'v', 'content-encoding': 'gzip' } }));
  await rejects(collectRequestFixtures('', 'container', [{ scenario: '200' }]), /Content-Length/, 'require a known wire size');
} finally {
  requests.restore();
}

// Never collect metrics from an unrelated host process with the same PID.
for (const group of ['0::/', '0::/../docker/service', '0::/docker/service-old', '1:cpu:/docker/service']) {
  strictEqual(await findContainerCgroup(1, 'service', () => group), undefined);
}
const mask = 'Cpus_allowed_list: 0,2,4';
deepStrictEqual(
  await readCpuTopology(path => path === '/proc/self/status' ? mask : path.includes('cpu2/') ? '2,6' : '0,4'),
  { cores: [[0, 4], [2]] },
  'group only SMT threads allowed to Docker',
);

const host = { cores: [[0, 4], [1, 5], [2, 6], [3, 7]] };
const single = resolveResources(parseLimits({}), { cores: [[0, 4]] });
const startup = resolveResources(parseLimits({}), host, parseConfig(['--scenarios=cold']).hasTraffic);
const pinned = resolveResources(parseLimits({ 'service-cpus': '7,5-6' }), host);
deepStrictEqual(pinned.serviceCpus, [7, 5, 6], 'respect explicit CPU order');
for (const [{ cores, serviceCpus, loadCpus }, service, load, physical] of [
  [resolveResources(parseLimits({ cpus: '2' }), host), 2, 4, 2],
  [resolveResources(parseLimits({ cpus: '3' }), { cores: [[0], [1], [2, 3]] }), 3, 1, 2],
  [single, 1, 1, 1],
  [startup, 8, 0, 4],
  [pinned, 3, 2, 3],
]) {
  const assigned = new Set([...serviceCpus, ...loadCpus]);
  deepStrictEqual([serviceCpus.length, loadCpus.length, assigned.size], [service, load, service + load], 'assign distinct CPU threads');
  ok(assigned.isSubsetOf(new Set(cores.flat())), 'use only CPUs available to Docker');
  const serviceCores = cores.filter(core => core.some(id => serviceCpus.includes(id)));
  strictEqual(serviceCores.length, physical, 'prefer distinct physical cores for the service');
  if (cores.length > 1) ok(serviceCores.flat().every(id => !loadCpus.includes(id)), 'reserve separate cores for traffic');
}
match(single.warnings.join(' '), /share CPU/, 'warn about shared SMT siblings');
deepStrictEqual(splitConcurrency(128, 6), [22, 22, 21, 21, 21, 21], 'distribute the entire concurrency budget');
deepStrictEqual(splitConcurrency(3, 8), [1, 1, 1], 'never start an idle worker');

// Docker can report the requested limits while the parent slice imposes a tighter quota.
const limited = resolveResources(parseLimits({ 'service-cpus': '0-1', cpus: '2', memory: '512m' }), host);
const leaf = { 'cpuset.cpus.effective': '0-1', 'cpu.max': '200000 100000', 'memory.max': '536870912', 'memory.swap.max': '0' };
for (const [cpu, memory, restricted] of [
  ['100000 50000', '536870912', false],
  ['50000 100000', 'max', true],
  ['max 100000', '268435456', true],
]) {
  const { limits } = await createContainerSampler(1, 'service', file => {
    if (file === '/proc/1/cgroup') return '0::/slice/docker/service';
    if (file === '/sys/fs/cgroup/slice/cpu.max') return cpu;
    if (file === '/sys/fs/cgroup/slice/memory.max') return memory;
    return file.includes('/service/') ? leaf[path.basename(file)] ?? '' : 'max';
  });
  if (restricted) throws(() => verifyContainerLimits(limited, limits), /Container limits/);
  else verifyContainerLimits(limited, limits);
}
const effective = { cpuset: '1,0', cpuMax: '200000 100000', memoryMaxBytes: 536870912, swapMaxBytes: 0 };
verifyContainerLimits(limited, effective);
for (const change of [{ cpuMax: 'max 100000' }, { cpuset: '0,4' }, { memoryMaxBytes: 'max' }, { swapMaxBytes: undefined }]) {
  throws(() => verifyContainerLimits(limited, { ...effective, ...change }), /Container limits/, 'verify each Docker constraint');
}

// Inspect each schedule independently, including synchronous completion and pending timers.
function schedule(options, now, stall = 0) {
  const done = Promise.withResolvers();
  const result = { now, sent: [], schedulerMiss: 0, finishes: 0, done: done.promise };
  if (options.rollout) result.missedDeadlines = [];
  result.setRequestLimit = scheduleRequests(options, 0, result, (requestIndex, dueAt, sentAt) => {
    if (!result.sent.length) result.now += stall;
    result.sent.push([requestIndex, sentAt - dueAt]);
  }, () => {
    result.finishes++;
    done.resolve();
  }, { now: () => result.now });
  return result;
}

const stalledBatch = schedule({ index: 0, workerCount: 1, rate: 1000, rollout: true }, 99, 40);
stalledBatch.setRequestLimit(100);
deepStrictEqual(stalledBatch.sent.slice(0, 2), [[0, 99], [39, 100]], 'check each deadline after a stall, allowing exactly 100 ms');
deepStrictEqual(stalledBatch.missedDeadlines, Array.from({ length: 38 }, (_, i) => i + 1), 'attribute overdue sends to their rollout phase');
strictEqual(stalledBatch.sent.length + stalledBatch.schedulerMiss, 100, 'account for every scheduled request');
strictEqual(stalledBatch.finishes, 1, 'stop at the final limit');
const idle = schedule({ index: 7, workerCount: 8, rate: 2, rollout: true }, 0);
idle.setRequestLimit(6);
deepStrictEqual([idle.finishes, idle.sent], [1, []], 'release an idle worker without waiting for a timer');
const fixed = schedule({ index: 1, workerCount: 2, rate: 50, scheduled: 7 }, 140);
deepStrictEqual([fixed.sent, fixed.schedulerMiss, fixed.finishes], [[[3, 80], [5, 40]], 1, 1], 'respect worker stride and fixed limit');
const pending = schedule({ index: 1, workerCount: 2, rate: 1000, rollout: true }, 0);
pending.setRequestLimit(2);
pending.now = 1;
await pending.done;
deepStrictEqual(pending.sent, [[1, 0]], 'keep the next timer when a rollout still has a request to dispatch');

const sharedRequestLimit = new BigInt64Array(new SharedArrayBuffer(8));
Atomics.store(sharedRequestLimit, 0, 20n);
const delayed = schedule({ index: 0, workerCount: 1, rate: 1000, rollout: true, sharedRequestLimit }, 23);
delayed.setRequestLimit(20);
deepStrictEqual([delayed.sent.length, delayed.sent.at(-1)[0], delayed.finishes], [20, 19, 1], 'observe the published limit before a late wake-up message and finish once');
const overrun = schedule({ index: 0, workerCount: 1, rate: 1000, rollout: true }, 23);
overrun.setRequestLimit(20);
throws(() => summarizeTraffic({ results: [overrun], scheduled: 20 }), /exceeded the rollout schedule/, 'diagnose a late publication limit');
const started = performance.now();
await waitForWindowEnd(started + 10);
ok(performance.now() >= started + 10, 'wait until the whole offered interval has elapsed');

const samples = new Float64Array([10, 1]);
deepStrictEqual(latencyStats(samples, [], [2, 3]), { avg: 4, med: 2, 'p(95)': 10, 'p(99)': 10, max: 10 }, 'use nearest-rank percentiles for Node response times');
deepStrictEqual([...samples], [10, 1], 'keep samples aligned with their request numbers');
deepStrictEqual(latencyStats([]), { avg: undefined, med: undefined, 'p(95)': undefined, 'p(99)': undefined, max: undefined }, 'leave empty phases without latency values');

const clients = [{ path: '/polyfills/first.js' }, { path: '/polyfills/second.js' }];
const publication = { publishedMs: 300, readyMs: 700, statusMs: 100, workerMs: 12, baselineMs: 220, warmedMs: 400 };
// Completion order differs from dispatch order. Miss 2 is late and miss 4 hits the concurrency limit.
const { port1, port2 } = new MessageChannel();
const batches = [];
for (const batch of [
  { requestIndices: [0, 6, 8], missedDeadlines: [2], failedRequests: [], latency: [4, 1, 2], scheduledLatency: [5, 2, 3], concurrencyMiss: 1 },
  { requestIndices: [3, 1, 5, 7, 9], missedDeadlines: [], failedRequests: [5], latency: [7, 8, 15, 3, 4], scheduledLatency: [8, 9, 22, 4, 5], concurrencyMiss: 0 },
]) {
  postWorkerResult(port1, {
    ...batch,
    correct: batch.requestIndices.length - batch.failedRequests.length,
    schedulerMiss: batch.missedDeadlines.length,
    dispatch: batch.latency.map((ms, i) => batch.scheduledLatency[i] - ms),
    lastCompletedAt: 950,
    receivedBytes: 0,
    errors: new Set(batch.failedRequests.length ? ['timeout'] : []),
  });
  batches.push(receiveMessageOnPort(port2).message);
}
port1.close();
port2.close();
const measurement = {
  results: batches,
  rate: 10,
  start: 0,
  scheduled: 10,
  windowMs: 1000,
  publication,
  clients,
  cpu: { user: 900_000, system: 200_000 },
  cpuElapsedMs: 1100,
};
const summary = summarizeTraffic(measurement);
strictEqual(summary.generator.workers, 2, 'report the number of workers that generated traffic');
strictEqual(summary.generator.cpuCores, 1, 'average CPU usage over the interval between CPU samples');
const betweenTicks = summarizeTraffic({ ...measurement, publication: { ...publication, readyMs: 675 }, windowMs: 975 });
strictEqual(betweenTicks.correctRate, 7000 / 975, 'round the rollout request count only, keeping the exact recovery interval');
throws(() => summarizeTraffic({ ...measurement, scheduled: 9 }), /lost track/, 'reject inconsistent counters even with a published limit');
const drained = summarizeTraffic({ ...measurement, results: [batches[0], { ...batches[1], lastCompletedAt: 1250 }] });
strictEqual(drained.correctRate, 7 / 1.25, 'include responses after the offered window in the overall rate');
strictEqual(drained.finishedAtMs, performance.timeOrigin + 1250, 'end the measurement at the last late response');
deepStrictEqual(summary.errors, ['timeout'], 'preserve worker errors in the JSON summary');
deepStrictEqual([summary.correct, summary.scriptMs.max, summary.scheduledMs.max, summary.dispatchMs.max], [7, 15, 22, 7], 'combine transferred samples from all workers');
const phases = summary.windows;
deepStrictEqual(
  Object.values(phases).map(step => [step.scheduled, step.correct, step.schedulerMiss, step.concurrencyMiss]),
  [[3, 2, 1, 0], [4, 2, 0, 1], [3, 3, 0, 0]],
  'charge each failure and drop to its scheduled phase',
);
strictEqual(phases.before.scriptMs.max, 8, 'a delayed response still belongs to the first phase');
strictEqual(phases.during.scheduledMs['p(99)'], 22, 'include failed responses and dispatch delay');
strictEqual(phases.after.scriptMs.max, 4, 'include the first request due at readiness in recovery');
strictEqual(coversBothReleases({ mode: 'releases', scenario: 'rollout', windows: phases }), true, 'both old releases are exercised throughout the rollout');

for (const number of [-1, 10, 0.5, NaN]) {
  throws(() => summarizeRolloutWindows([{ requestIndices: [], missedDeadlines: [number], failedRequests: [] }], 10, publication, 10, clients), /outside the rollout schedule/, 'never assign an out-of-range request to the first or last phase');
}

const short = summarizeRolloutWindows([
  { requestIndices: [0, 1, 2, 3], missedDeadlines: [], failedRequests: [], latency: [2, 2, 2, 2], scheduledLatency: [3, 3, 3, 3] },
], 10, { publishedMs: 101, readyMs: 199 }, 4, clients);
strictEqual(short.during.scheduled, 0, 'do not round a short rollout up to a synthetic request');
strictEqual(coversBothReleases({ mode: 'releases', scenario: 'rollout', windows: short }), false, 'an empty rollout cannot establish delivery under load');

// Rank only complete trials, with throughput over the whole run and latency in every phase.
const deployment = parseConfig(['--scenarios=rollout', '--rates=10', '--repeat=2']);
const windows = summarizeRolloutWindows([{
  requestIndices: Array.from({ length: 10 }, (_, i) => i),
  missedDeadlines: [],
  failedRequests: [],
  latency: Array(10).fill(50),
  scheduledLatency: Array(10).fill(51),
}], 10, publication, 10, clients);
const rollout = {
  mode: 'releases',
  scenario: 'rollout',
  trial: 1,
  rate: 10,
  correctRate: 9.9,
  scheduled: 10,
  iterations: 10,
  correct: 10,
  dropped: 0,
  fullDelivery: true,
  publication,
  windows,
};
const second = { ...rollout, trial: 2 };
deepStrictEqual(
  highestPassingRates([second, rollout], deployment),
  [{ group: 'releases/rollout', highest: 10 }],
  'accept complete trials at the 99% throughput and 50 ms p99 boundaries',
);
throws(() => highestPassingRates([rollout, rollout], deployment), /Duplicate/);
throws(() => highestPassingRates([rollout], deployment), /Missing/);
throws(() => highestPassingRates([rollout, second, { ...rollout, rate: 20 }], deployment), /Unexpected/);

const slowDrain = { ...second, correctRate: 9.8 };
for (const other of [slowDrain, { ...second, fullDelivery: false }]) {
  strictEqual(highestPassingRates([rollout, other], deployment)[0].highest, null, 'require full delivery and throughput including drain time');
}
for (const change of [{ byPath: { [clients[0].path]: 4 } }, { iterations: 0 }, { scriptMs: { 'p(99)': 51 } }]) {
  const during = { ...windows.during, ...change };
  const other = { ...second, windows: { ...windows, during } };
  strictEqual(highestPassingRates([rollout, other], deployment)[0].highest, null, 'the whole run cannot mask a missing or slow phase');
}

const pages = parseConfig(['--mode=express-fixed', '--scenarios=html', '--rates=20,10', '--repeat=2']);
const pageRuns = [];
const [{ mode, warm }] = pages.plans;
for (const { scenario, rate } of warm) {
  for (const trial of [1, 2]) {
    const slow = scenario === 'html' && rate === 20 && trial === 2;
    pageRuns.push({ mode, scenario, rate, trial, correctRate: rate, fullDelivery: true, iterations: rate, htmlMs: { 'p(99)': slow ? 51 : 50 } });
  }
}
deepStrictEqual(highestPassingRates(pageRuns, pages), [
  { group: 'express-fixed/html-control', highest: 20 },
  { group: 'express-fixed/html', highest: 10 },
], 'one slow HTML trial lowers only the adapter rate');

const html = renderReport({
  methodVersion: 2,
  commit: 'test',
  config: deployment.config,
  manifest: { modules: 2 },
  host: { platform: 'linux', arch: 'x64' },
  architectures: { runtime: 'amd64' },
  resources: { ...single, dockerMemoryBytes: 2 ** 32 },
  runs: [rollout, slowDrain],
  repeated: highestPassingRates([rollout, slowDrain], deployment),
}).replaceAll(/<[^>]+>/g, ' ').replaceAll(/\s+/g, ' ');
match(html, /requested cpu[^&]*none .*requested memory[^&]*none/i, 'distinguish requested limits from inherited limits');
match(html, /\b99%.*p99.+\b50 ms/, 'show the throughput and latency thresholds');
match(html, /releases\/rollout - /, 'show when no rate passed');
match(html, /after 10\.0 .*all 9\.8 /, 'show throughput including drain time');
match(html, /before .*actual publication.*after .* \d+[ms]\b/i, 'distinguish the publication boundary from the fixed recovery interval');

const base = 'http://127.0.0.1:3000';
throws(() => prepareRequest({ path: '//other/page' }, base, 200), /origin/, 'keep every request on the service origin');

function simulateResponse(fixture, chunks, statusCode = 200, headers = {}, abort = false) {
  const request = new PassThrough();
  const response = Object.assign(new PassThrough(), { statusCode, headers });
  const finish = mock.fn();
  attachResponseChecks(request, fixture, fixture.bytes ? 200 : 304, finish);
  request.emit('response', response);
  for (const chunk of chunks) response.write(chunk);
  if (abort) {
    request.emit('error', new Error('reset'));
    response.emit('error', new Error('aborted'));
  }
  response.emit('end');
  strictEqual(finish.mock.callCount(), 1, 'count each dispatched request once');
  return finish.mock.calls[0].arguments;
}
const page = prepareRequest({ path: '/', body: 'abcd' }, base, 200);
deepStrictEqual(simulateResponse(page, ['a', 'bc', 'd']), [undefined, 4], 'match HTML across arbitrary response chunks');
deepStrictEqual(simulateResponse(page, ['ab'], 200, {}, true), ['reset', 2], 'count partial bytes even when the request fails first');
match(simulateResponse(page, ['abcd'], 500)[0], /unexpected/, 'check the HTML status even with a matching body');
match(simulateResponse(page, ['abcd'], 200, { 'content-encoding': 'gzip' })[0], /unexpected/, 'reject unexpected HTML compression');
for (const chunks of [[], ['abc'], ['abcde'], ['a', 'xc', 'd']]) {
  match(simulateResponse(page, chunks)[0], /unexpected/, 'detect missing, truncated, extended and corrupt HTML');
}
match(simulateResponse({ bytes: 1, etag: 'v' }, ['x'], 200, { etag: 'w' })[0], /unexpected/, 'check script ETags even when lengths match');

for (const status of [200, 304]) {
  const chunks = status === 200 ? ['x'] : [];
  const identity = prepareRequest({ path: '/polyfills.js', bytes: 1, etag: 'v', contentEncoding: null, headers: {} }, base, status);
  deepStrictEqual(identity.headers, status === 304 ? { 'If-None-Match': 'v' } : {}, 'revalidate only conditional requests');
  deepStrictEqual(simulateResponse(identity, chunks, status, { etag: 'v' }), [undefined, chunks.length], 'accept the calibrated identity representation');
  match(simulateResponse(identity, chunks, status, { etag: 'v', 'content-encoding': 'gzip' })[0], /unexpected/, 'reject compressed identity responses');
  const gzip = { ...identity, contentEncoding: 'gzip' };
  match(simulateResponse(gzip, chunks, status, { etag: 'v' })[0], /unexpected/, 'require the calibrated script encoding');
  strictEqual(simulateResponse(gzip, chunks, status, { etag: 'v', 'content-encoding': 'gzip' })[0], undefined, 'accept a matching compressed representation');
}
