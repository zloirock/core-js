import { rename } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';
import { READY_TIMEOUT_MS, releaseNames, releasePath } from './config.mjs';
import { latencyStats } from './metrics.mjs';

async function readStatus(url) {
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(500) });
  if (response.ok) return response.json();
  await response.body?.cancel();
}

export async function observeReadiness(url, paths, start, signal) {
  const readiness = Object.fromEntries(paths.map(path => [path, {}]));
  while (performance.now() - start < READY_TIMEOUT_MS) {
    signal.throwIfAborted();
    await Promise.all(paths.map(async path => {
      const metrics = readiness[path];
      if (metrics.warmedMs !== undefined) return;
      let status;
      try {
        status = await readStatus(url + path);
      } catch {
        return; // The listener may not be open or may be busy starting.
      }
      if (!status) return;
      const elapsed = Math.round(performance.now() - start);
      metrics.statusMs ??= elapsed;
      if (status.state === 'error') throw new Error(`${ path } reported ${ status.errorCode ?? status.state }`);
      if (status.baselineReady) metrics.baselineMs ??= elapsed;
      if (status.fullyWarmed) metrics.warmedMs = elapsed;
    }));
    if (Object.values(readiness).every(metrics => metrics.warmedMs !== undefined)) return readiness;
    await setTimeout(50, undefined, { signal });
  }
  throw new Error(`Warm-up timed out at ${ url }: ${ JSON.stringify(readiness) }`);
}

export async function publishRelease(url, start, durationMs, signal) {
  await setTimeout(start + durationMs - performance.now(), undefined, { signal });
  await rename('/releases/third.tmp', '/releases/third.json');
  const publishedAt = performance.now();
  const path = '/status/third';
  const readiness = await observeReadiness(url, [path], publishedAt, signal);
  // Status milestones start at publication. The phase boundaries start at the first traffic window.
  const warmedAt = performance.now();
  return { ...readiness[path], publishedAtMs: performance.timeOrigin + publishedAt, publishedMs: publishedAt - start, readyMs: warmedAt - start };
}

// Assign even late or failed requests to the window in which they were due.
export function summarizeRolloutWindows(results, rate, { publishedMs, readyMs }, scheduled, clients) {
  const publicationIndex = Math.ceil(publishedMs * rate / 1000);
  const readyIndex = Math.ceil(readyMs * rate / 1000);
  function createPhase() {
    return { byPath: {}, latency: [], scheduledLatency: [], schedulerMiss: 0, failed: 0 };
  }
  const before = createPhase();
  const during = createPhase();
  const after = createPhase();
  function phaseForRequest(requestIndex) {
    if (!Number.isInteger(requestIndex) || requestIndex < 0 || requestIndex >= scheduled) throw new Error('Request outside the rollout schedule');
    return requestIndex < publicationIndex ? before : requestIndex < readyIndex ? during : after;
  }

  for (const result of results) {
    for (const requestIndex of result.missedDeadlines) phaseForRequest(requestIndex).schedulerMiss++;
    for (const requestIndex of result.failedRequests) phaseForRequest(requestIndex).failed++;
    for (let i = 0; i < result.requestIndices.length; i++) {
      const requestIndex = result.requestIndices[i];
      const target = phaseForRequest(requestIndex);
      const { path } = clients[requestIndex % clients.length];
      target.byPath[path] = (target.byPath[path] ?? 0) + 1;
      target.latency.push(result.latency[i]);
      target.scheduledLatency.push(result.scheduledLatency[i]);
    }
  }

  return {
    before: summarizePhase(before, publicationIndex, publishedMs),
    during: summarizePhase(during, readyIndex - publicationIndex, readyMs - publishedMs),
    after: summarizePhase(after, scheduled - readyIndex, (scheduled - readyIndex) * 1000 / rate),
  };
}

function summarizePhase({ byPath, latency, scheduledLatency, schedulerMiss, failed }, count, durationMs) {
  const iterations = latency.length;
  const correct = iterations - failed;
  const dropped = count - iterations;
  if (dropped < schedulerMiss || correct < 0) throw new Error('Inconsistent rollout counts');
  return {
    durationMs,
    byPath,
    scheduled: count,
    iterations,
    correct,
    dropped,
    schedulerMiss,
    concurrencyMiss: dropped - schedulerMiss,
    correctRate: correct * 1000 / durationMs,
    scriptMs: latencyStats(latency),
    scheduledMs: latencyStats(scheduledLatency),
  };
}

export function countRequestsByPath(results) {
  const totals = {};
  for (const { byPath } of results) {
    for (const [path, count] of Object.entries(byPath)) totals[path] = (totals[path] ?? 0) + count;
  }
  return totals;
}

const [first, second] = releaseNames.map(releasePath);

export function coversBothReleases(run) {
  if (run.mode !== 'releases') return true;
  const phases = run.scenario.startsWith('rollout')
    ? [run.windows?.before, run.windows?.during, run.windows?.after]
    : [run];
  return phases.every(step => {
    const counts = step?.byPath;
    return counts?.[first] > 0 && counts[second] > 0 && Object.keys(counts).length === 2
      && counts[first] + counts[second] === step.iterations;
  });
}
