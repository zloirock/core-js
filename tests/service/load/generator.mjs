import { setTimeout as sleep } from 'node:timers/promises';
import { latencyStats } from './metrics.mjs';
import { countRequestsByPath, summarizeRolloutWindows } from './rollout.mjs';

const MAX_DISPATCH_DELAY_MS = 100;

// Workers dispatch every Nth request, where N is the worker count. Rollouts learn the final count during the run.
export function scheduleRequests(options, start, result, send, finish, clock = performance) {
  const { index, workerCount, rate, rollout, scheduled, sharedRequestLimit } = options;
  let nextRequest = index;
  let limit = rollout ? Infinity : scheduled;
  let timer;

  function setRequestLimit(count) {
    if (nextRequest - workerCount >= count) result.scheduleExceeded = true;
    limit = count;
  }

  function tick() {
    const batchStartedAt = clock.now();
    // After a stall, timers can run before the wake-up message from the publisher.
    if (sharedRequestLimit && limit === Infinity) {
      const count = Atomics.load(sharedRequestLimit, 0);
      if (count) setRequestLimit(Number(count));
    }
    while (nextRequest < limit) {
      const dueAt = start + nextRequest * 1000 / rate;
      if (dueAt > batchStartedAt) {
        timer = setTimeout(tick, Math.max(0, dueAt - clock.now()));
        return;
      }
      const requestIndex = nextRequest;
      nextRequest += workerCount;
      // Sending an earlier request in this batch may itself have taken us past the deadline.
      const sentAt = clock.now();
      if (sentAt - dueAt > MAX_DISPATCH_DELAY_MS) {
        result.schedulerMiss++;
        if (rollout) result.missedDeadlines.push(requestIndex);
      } else send(requestIndex, dueAt, sentAt);
    }
    finish();
  }

  tick();
  return count => {
    if (limit !== Infinity) return;
    setRequestLimit(count);
    if (nextRequest >= limit) {
      clearTimeout(timer);
      finish();
    }
  };
}

// The last scheduled response may arrive almost a full request interval before the end.
export async function waitForWindowEnd(end) {
  while (performance.now() < end) await sleep(Math.ceil(end - performance.now()));
}

export function prepareRequest(client, baseUrl, expectedStatus) {
  const url = new URL(client.path, baseUrl);
  if (url.origin !== baseUrl) throw new Error('Unexpected polyfill origin');
  if (client.body !== undefined) {
    const body = Buffer.from(client.body);
    return { url, headers: client.headers, body, bytes: body.length };
  }
  const { etag, contentEncoding } = client;
  const headers = expectedStatus === 304 ? { ...client.headers, 'If-None-Match': etag } : client.headers;
  return { url, etag, contentEncoding, bytes: expectedStatus === 200 ? client.bytes : 0, headers };
}

// A socket error may reach both the request and the response after a partial body.
export function attachResponseChecks(request, { body, bytes, etag, contentEncoding }, expectedStatus, finish) {
  let received = 0;
  let ended = false;
  function complete(error) {
    if (ended) return;
    ended = true;
    finish(error, received);
  }
  function fail(error) {
    complete(error.code ?? error.message);
  }
  request.once('error', fail);
  request.once('response', response => {
    let valid = response.statusCode === expectedStatus && response.headers.etag === etag;
    if (response.headers['content-encoding'] !== (contentEncoding ?? undefined)) valid = false;
    response.on('data', chunk => {
      if (body && !body.subarray(received, received + chunk.length).equals(chunk)) valid = false;
      received += chunk.length;
    });
    response.once('error', fail);
    response.once('end', () => complete(valid && received === bytes
      ? undefined : `unexpected response (${ response.statusCode }, ${ received } bytes)`));
  });
}

export function summarizeTraffic({ results, rate, start, scheduled, windowMs, cpu, cpuElapsedMs, publication, clients, html }) {
  function sum(field) {
    return results.reduce((total, result) => total + result[field], 0);
  }

  if (results.some(result => result.scheduleExceeded)) throw new Error('A worker exceeded the rollout schedule before receiving its limit');
  const iterations = results.reduce((total, result) => total + result.latency.length, 0);
  const correct = sum('correct');
  const schedulerMiss = sum('schedulerMiss');
  const concurrencyMiss = sum('concurrencyMiss');
  const dropped = schedulerMiss + concurrencyMiss;
  if (iterations + dropped !== scheduled) throw new Error('The load generator lost track of scheduled requests');
  const elapsedMs = Math.max(windowMs, Math.max(...results.map(result => result.lastCompletedAt)) - start);
  return {
    startedAtMs: performance.timeOrigin + start,
    finishedAtMs: performance.timeOrigin + start + elapsedMs,
    scheduled,
    iterations,
    correct,
    dropped,
    schedulerMiss,
    concurrencyMiss,
    fullDelivery: correct === scheduled,
    iterationRate: iterations * 1000 / elapsedMs,
    correctRate: correct * 1000 / elapsedMs,
    unexpectedRate: (iterations - correct) / Math.max(iterations, 1),
    requests: iterations,
    receivedBytes: sum('receivedBytes'),
    [html ? 'htmlMs' : 'scriptMs']: latencyStats(...results.map(result => result.latency)),
    dispatchMs: latencyStats(...results.map(result => result.dispatch)),
    scheduledMs: latencyStats(...results.map(result => result.scheduledLatency)),
    byPath: !publication && clients[0].release ? countRequestsByPath(results) : undefined,
    publication,
    windows: publication ? summarizeRolloutWindows(results, rate, publication, scheduled, clients) : undefined,
    generator: { workers: results.length, cpuCores: (cpu.user + cpu.system) / cpuElapsedMs / 1000 },
    errors: [...new Set(results.flatMap(result => result.errors))],
  };
}

export function postWorkerResult(port, result) {
  const transferList = [];
  for (const field of ['latency', 'dispatch', 'scheduledLatency', 'requestIndices', 'missedDeadlines', 'failedRequests']) {
    if (!result[field]) continue;
    result[field] = new Float64Array(result[field]);
    transferList.push(result[field].buffer);
  }
  port.postMessage({ ...result, errors: [...result.errors] }, transferList);
}
