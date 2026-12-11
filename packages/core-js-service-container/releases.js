import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import report from './report.js';

const RELEASE_FILE = /^(?<release>[0-9a-z][-0-9a-z]{0,63})\.(?:json|retired\.(?<timestamp>0|[1-9]\d{0,11}))$/;
const POLL_INTERVAL = 1000;

function schedulePoll(poll) {
  const timer = setTimeout(poll, POLL_INTERVAL).unref();
  return () => clearTimeout(timer);
}

export default function createReleases({ directory, retentionSeconds, createLifecycle, log, now = Date.now, schedule = schedulePoll }) {
  const entries = new Map();
  const pending = { baseline: new Map(), buckets: new Map() };
  const deferredReads = new Set();
  let knownFiles = new Set();
  let unconfirmedRetirements = new Map();
  let unreadable = null;
  let state = 'started';
  let stopped = false;
  let cancelPoll;
  let warming = false;

  function expired(retiredAt) {
    return now() / 1000 - retiredAt >= retentionSeconds;
  }

  function withinRetention(release, retiredAt) {
    return !expired(Math.min(retiredAt, unconfirmedRetirements.get(release) ?? Infinity));
  }

  function canWarm(release, entry) {
    return !unreadable.has(release) && withinRetention(release, entry.retiredAt);
  }

  function takePreparedRelease(buckets) {
    // An exhausted Map iterator would miss entries appended by the next batch.
    while (pending.buckets.size) {
      const [release, entry] = buckets.next().value;
      pending.buckets.delete(release);
      if (canWarm(release, entry)) return entry;
    }
  }

  async function warm() {
    warming = true;
    const buckets = pending.buckets.entries();
    try {
      // Finish the baselines waiting at the start of each batch before starting another
      // release's buckets. New arrivals cannot keep an existing batch open indefinitely.
      while (pending.baseline.size || pending.buckets.size) {
        const baselineBatch = [...pending.baseline];
        for (const [release, entry] of baselineBatch) {
          if (stopped || unreadable === null) return;
          if (pending.baseline.get(release) !== entry) continue;
          pending.baseline.delete(release);
          if (!canWarm(release, entry)) continue;
          entry.phase = 'running';
          const prepared = await entry.lifecycle.prepareBaseline();
          if (entries.get(release) !== entry) continue;
          if (prepared === false) {
            entry.phase = 'retry';
            deferredReads.add(entry);
          } else if (prepared) {
            entry.phase = 'buckets';
            pending.buckets.set(release, entry);
          } else entry.phase = 'done';
        }
        if (stopped || unreadable === null) break;
        const entry = takePreparedRelease(buckets);
        deferredReads.clear();
        if (entry) {
          entry.phase = 'running';
          await entry.lifecycle.start();
          entry.phase = 'done';
        }
      }
    } finally {
      deferredReads.clear();
      warming = false;
    }
  }

  function failScan(error) {
    if (stopped || state === 'error') return;
    state = 'error';
    report(() => log('releases_unavailable', error), 'service container releases_unavailable', error);
  }

  function updateEntries(manifests, retired) {
    for (const [release, entry] of entries) {
      entry.retiredAt = Math.min(entry.retiredAt, retired.get(release) ?? Infinity);
      // The next scan can append a retry behind the baselines already waiting.
      const phase = entry.phase === 'retry' && !deferredReads.has(entry) ? 'baseline' : entry.phase;
      const queue = pending[phase];
      if (!manifests.has(release) || expired(entry.retiredAt)) {
        entries.delete(release);
        deferredReads.delete(entry);
        queue?.delete(release);
      } else if (queue && !unreadable.has(release)) queue.set(release, entry);
    }
    for (const release of manifests) {
      if (entries.has(release) || unreadable.has(release)) continue;
      const retiredAt = retired.get(release) ?? Infinity;
      if (withinRetention(release, retiredAt)) {
        const path = join(directory, `${ release }.json`);
        const entry = { retiredAt, phase: 'baseline', lifecycle: createLifecycle(path, release) };
        entries.set(release, entry);
        pending.baseline.set(release, entry);
      }
    }
  }

  async function refresh() {
    let files;
    try {
      files = await readdir(directory, { withFileTypes: true });
    } catch (error) {
      unreadable = null;
      failScan(error);
      return;
    }
    if (stopped) return;
    const retired = new Map();
    const nextUnconfirmedRetirements = new Map();
    const manifests = new Set();
    const seenFiles = new Set();
    const nextUnreadable = new Set();
    let failure;
    for (const file of files) {
      const match = RELEASE_FILE.exec(file.name);
      if (!match) continue;
      const { release, timestamp } = match.groups;
      const retiredAt = timestamp === undefined ? Infinity : Number(timestamp);
      let retirements = retired;
      if (!file.isFile()) {
        if (!file.isSymbolicLink()) continue;
        try {
          if (!(await stat(join(directory, file.name))).isFile()) continue;
        } catch (error) {
          // A published filename can outlive its target during a projected volume update.
          const known = knownFiles.has(file.name);
          if (!known && error.code === 'ELOOP') continue;
          if (known) seenFiles.add(file.name);
          const missing = error.code === 'ENOENT' || error.code === 'ENOTDIR';
          if (known || !missing || expired(retiredAt)) {
            nextUnreadable.add(release);
            if (timestamp === undefined) manifests.add(release);
            failure ??= error;
          }
          if (timestamp === undefined) continue;
          retirements = nextUnconfirmedRetirements;
        }
      }
      if (retirements === retired) seenFiles.add(file.name);
      if (timestamp === undefined) manifests.add(release);
      else retirements.set(release, Math.min(retirements.get(release) ?? Infinity, retiredAt));
    }
    if (stopped) return;
    knownFiles = seenFiles;
    unconfirmedRetirements = nextUnconfirmedRetirements;
    unreadable = nextUnreadable;

    updateEntries(manifests, retired);
    if (failure) failScan(failure);
    else state = 'ready';
    if (!warming && (pending.baseline.size || pending.buckets.size)) warm();
  }

  async function poll() {
    cancelPoll = undefined;
    await refresh();
    if (!stopped) cancelPoll = schedule(poll);
  }

  return {
    get(release) {
      const entry = entries.get(release);
      if (entry && withinRetention(release, entry.retiredAt)) return entry.lifecycle;
    },
    status() {
      return { state, ...state === 'error' ? { errorCode: 'releases_unavailable' } : {} };
    },
    start: poll,
    stop() {
      stopped = true;
      cancelPoll?.();
      cancelPoll = undefined;
    },
  };
}
