import { once } from 'node:events';
import { readFile, writeFile } from 'node:fs/promises';
import { Agent, request } from 'node:http';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { durationSeconds } from './config.mjs';
import { attachResponseChecks, postWorkerResult, prepareRequest, scheduleRequests, summarizeTraffic, waitForWindowEnd } from './generator.mjs';
import { splitConcurrency } from './resources.mjs';
import { publishRelease } from './rollout.mjs';

const REQUEST_TIMEOUT_MS = 3000;

if (isMainThread) await generateTraffic();
else await runWorker();

async function generateTraffic() {
  const workload = await readWorkload();
  const { rate, clients, html } = workload;
  const slots = splitConcurrency(+process.env.VUS, availableParallelism());
  const workers = slots.map((concurrency, index) => new Worker(new URL(import.meta.url), {
    workerData: { ...workload, index, workerCount: slots.length, concurrency },
  }));
  const measurement = await measureTraffic(workers, workload);
  const summary = summarizeTraffic({ ...measurement, rate, clients, html });
  await writeFile(`/results/${ process.env.SUMMARY }`, JSON.stringify(summary));
}

async function readWorkload() {
  const { BASE_URL, SCENARIO, RATE, DURATION } = process.env;
  const { protocol, hostname } = new URL(BASE_URL);
  const rollout = SCENARIO === 'rollout' || SCENARIO === 'rollout-304';
  const html = SCENARIO === 'html' || SCENARIO === 'html-control';
  if (protocol !== 'http:' || hostname !== '127.0.0.1' || !(rollout || html || ['200', '304'].includes(SCENARIO))) {
    throw new Error('The Node generator requires a loopback HTTP target and a supported scenario');
  }
  const duration = durationSeconds(DURATION);
  const rate = +RATE;
  const scheduled = rate * duration;
  if (!Number.isSafeInteger(scheduled) || scheduled < 1) throw new Error('The scheduled request count must be a positive safe integer');
  const clients = JSON.parse(await readFile(html ? `/results/${ SCENARIO }.json` : '/results/cases.json'));
  const expectedStatus = SCENARIO.endsWith('304') ? 304 : 200;
  const sharedRequestLimit = rollout ? new BigInt64Array(new SharedArrayBuffer(8)) : undefined;
  return { baseUrl: BASE_URL, rate, durationMs: duration * 1000, scheduled, clients, expectedStatus, html, rollout, sharedRequestLimit };
}

async function measureTraffic(workers, { baseUrl, durationMs, scheduled, rate, rollout, sharedRequestLimit }) {
  const controller = new AbortController();
  try {
    // Each worker sends readiness first, then its samples after the last response.
    await Promise.all(workers.map(worker => once(worker, 'message')));
    const workerResults = Promise.all(workers.map(worker => once(worker, 'message')));
    const cpuStartedAt = performance.now();
    const initialCpuUsage = process.cpuUsage();
    const start = cpuStartedAt + 100;
    for (const worker of workers) worker.postMessage(start, []);

    const schedule = rollout ? publishAndSetLimit(start) : { scheduled, windowMs: durationMs };
    const [messages, timing] = await Promise.all([workerResults, schedule]);
    const results = messages.flat();
    await waitForWindowEnd(start + timing.windowMs);
    const cpu = process.cpuUsage(initialCpuUsage);
    return { start, ...timing, cpu, cpuElapsedMs: performance.now() - cpuStartedAt, results };
  } catch (error) {
    controller.abort();
    await Promise.all(workers.map(worker => worker.terminate()));
    throw error;
  }

  async function publishAndSetLimit(start) {
    const publication = await publishRelease(baseUrl, start, durationMs, controller.signal);
    // readyMs is relative to the traffic start. Allow one full interval after readiness.
    const limit = Math.ceil(publication.readyMs * rate / 1000) + scheduled;
    Atomics.store(sharedRequestLimit, 0, BigInt(limit));
    for (const worker of workers) worker.postMessage(limit, []);
    return { publication, scheduled: limit, windowMs: publication.readyMs + durationMs };
  }
}

async function runWorker() {
  const { clients, index, workerCount, baseUrl, rollout, expectedStatus, concurrency } = workerData;
  const agent = new Agent({ keepAlive: true, maxSockets: concurrency, maxFreeSockets: concurrency });
  const fixtures = clients.map(client => prepareRequest(client, baseUrl, expectedStatus));
  let scheduleFinished = false;
  let inFlight = 0;
  const result = {
    correct: 0,
    receivedBytes: 0,
    schedulerMiss: 0,
    concurrencyMiss: 0,
    lastCompletedAt: 0,
    latency: [],
    dispatch: [],
    scheduledLatency: [],
    errors: new Set(),
  };

  if (rollout) Object.assign(result, { requestIndices: [], missedDeadlines: [], failedRequests: [] });
  else if (clients[0].release) result.byPath = {};

  // Open keep-alive sockets before timing the offered traffic.
  await Promise.all(Array.from({ length: Math.min(16, concurrency) }, (_, i) => warmUpConnection(i * workerCount + index)));
  const startMessage = once(parentPort, 'message');
  parentPort.postMessage('ready', []);
  const [start] = await startMessage;

  const setRequestLimit = scheduleRequests(workerData, start, result, dispatchRequest, () => {
    scheduleFinished = true;
    finishIfIdle();
  });
  if (rollout) parentPort.once('message', setRequestLimit);

  function warmUpConnection(requestIndex) {
    return new Promise((resolve, reject) => {
      sendRequest(fixtures[requestIndex % fixtures.length], message => {
        if (message) reject(new Error(message));
        else resolve();
      });
    });
  }

  function sendRequest(fixture, finish) {
    const { url, headers } = fixture;
    const outgoing = request(url, { headers, agent });
    attachResponseChecks(outgoing, fixture, expectedStatus, finish);
    outgoing.setTimeout(REQUEST_TIMEOUT_MS, () => outgoing.destroy(new Error('response timeout')));
    outgoing.end();
  }

  function finishIfIdle() {
    if (!scheduleFinished || inFlight) return;
    agent.destroy();
    postWorkerResult(parentPort, result);
  }

  function dispatchRequest(requestIndex, dueAt, sentAt) {
    if (inFlight >= concurrency) {
      result.concurrencyMiss++;
      return;
    }
    inFlight++;
    const clientIndex = requestIndex % fixtures.length;
    if (result.byPath) {
      const { path } = clients[clientIndex];
      result.byPath[path] = (result.byPath[path] ?? 0) + 1;
    }
    sendRequest(fixtures[clientIndex], onResponse);

    function onResponse(error, received) {
      inFlight--;
      const completedAt = performance.now();
      if (rollout) {
        result.requestIndices.push(requestIndex);
        if (error) result.failedRequests.push(requestIndex);
      }
      result.lastCompletedAt = completedAt;
      result.receivedBytes += received;
      result.latency.push(completedAt - sentAt);
      result.dispatch.push(sentAt - dueAt);
      result.scheduledLatency.push(completedAt - dueAt);
      if (!error) result.correct++;
      else result.errors.add(error);
      finishIfIdle();
    }
  }
}
