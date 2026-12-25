import { lstat, readdir, stat } from 'node:fs/promises';
import { sep } from 'node:path';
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

  function isExpired(retiredAt) {
    return now() / 1000 - retiredAt >= retentionSeconds;
  }

  function withinRetention(release, retiredAt) {
    return !isExpired(Math.min(retiredAt, unconfirmedRetirements.get(release) ?? Infinity));
  }

  function canWarm(release, entry) {
    return !unreadable.has(release) && withinRetention(release, entry.retiredAt);
  }

  function takePreparedRelease() {
    for (const [release, entry] of pending.buckets) {
      pending.buckets.delete(release);
      if (canWarm(release, entry)) return entry;
    }
  }

  async function warmReleases() {
    warming = true;
    try {
      // A continuous stream of new releases must not starve prepared releases.
      while (pending.baseline.size || pending.buckets.size) {
        const baselineBatch = [...pending.baseline];
        for (const [release, entry] of baselineBatch) {
          if (stopped || unreadable === null) return;
          if (pending.baseline.get(release) !== entry) continue;
          pending.baseline.delete(release);
          if (!canWarm(release, entry)) continue;
          await prepareRelease(release, entry);
        }
        if (stopped || unreadable === null) break;
        const entry = takePreparedRelease();
        deferredReads.clear();
        if (entry) {
          entry.phase = 'running';
          entry.cancelWarmup = undefined;
          await entry.lifecycle.start();
          entry.phase = 'done';
        }
      }
    } finally {
      deferredReads.clear();
      warming = false;
    }
  }

  async function prepareRelease(release, entry) {
    entry.phase = 'running';
    const withdrawal = new AbortController();
    entry.cancelWarmup = () => withdrawal.abort();
    const prepared = await entry.lifecycle.prepareBaseline(withdrawal.signal);
    if (prepared) {
      entry.cancelWarmup = () => {
        withdrawal.abort();
        return prepared.warmOutcome;
      };
      // A scan may have replaced this registration during the build.
      if (entries.get(release) !== entry) return entry.cancelWarmup();
      entry.phase = 'buckets';
      pending.buckets.set(release, entry);
    } else if (prepared === false && entries.get(release) === entry) {
      entry.phase = 'retry';
      deferredReads.add(entry);
    } else entry.phase = 'done';
  }

  function failScan(error) {
    if (stopped || state === 'error') return;
    state = 'error';
    report(() => log('releases_unavailable', error), 'service container releases_unavailable', error);
  }

  function updateEntries(manifests, retired) {
    const withdrawn = [];
    for (const [release, entry] of entries) {
      entry.retiredAt = retired.get(release) ?? Infinity;
      if (!manifests.has(release) || isExpired(entry.retiredAt)) {
        entries.delete(release);
        deferredReads.delete(entry);
        pending.baseline.delete(release);
        pending.buckets.delete(release);
        // The next scan could register the same ID and reuse its cache.
        if (entry.cancelWarmup) withdrawn.push(entry.cancelWarmup());
        continue;
      }
      if (unreadable.has(release)) continue;
      if (entry.phase === 'retry' && !deferredReads.has(entry)) entry.phase = 'baseline';
      pending[entry.phase]?.set(release, entry);
    }
    registerNewReleases(manifests, retired);
    return Promise.all(withdrawn);
  }

  // Let the filesystem resolve '..' after symlinks, as it does for readdir(directory).
  function entryPath(name) {
    return `${ directory }${ sep }${ name }`;
  }

  function registerNewReleases(manifests, retired) {
    for (const release of manifests) {
      if (entries.has(release) || unreadable.has(release)) continue;
      const retiredAt = retired.get(release) ?? Infinity;
      if (!withinRetention(release, retiredAt)) continue;
      const path = entryPath(`${ release }.json`);
      const lifecycle = createLifecycle(path, release);
      const entry = { lifecycle, retiredAt, phase: 'baseline' };
      entries.set(release, entry);
      pending.baseline.set(release, entry);
    }
  }

  async function refresh() {
    let scan;
    try {
      const names = await readdir(directory);
      if (stopped) return;
      scan = await scanFiles(names);
    } catch (error) {
      unreadable = null;
      failScan(error);
      return;
    }
    if (stopped) return;
    knownFiles = scan.seenFiles;
    unconfirmedRetirements = scan.unconfirmed;
    unreadable = scan.unreadable;

    await updateEntries(scan.manifests, scan.retired);
    if (stopped) return;
    if (scan.failure) failScan(scan.failure);
    else state = 'ready';
    if (!warming && (pending.baseline.size || pending.buckets.size)) warmReleases();
  }

  async function scanFiles(names) {
    const manifests = new Set();
    const seenFiles = new Set();
    const retired = new Map();
    const unconfirmed = new Map();
    const blocked = new Set();
    let failure;

    // A published name can outlive its target during a projected volume update.
    function recordEntryError(name, release, retiredAt, error) {
      const known = knownFiles.has(name);
      if (!known && error.code === 'ELOOP') return;
      if (known) seenFiles.add(name);

      if (retiredAt !== Infinity) recordRetirement(unconfirmed, release, retiredAt);
      const missing = error.code === 'ENOENT' || error.code === 'ENOTDIR';
      if (!known && missing && !isExpired(retiredAt)) return;

      blocked.add(release);
      if (retiredAt === Infinity) manifests.add(release);
      failure ??= error;
    }

    // Cleanup removes the manifest before its retirement marker. Read them in reverse order.
    const markers = names.filter(name => name.includes('.retired.'));
    for (const name of markers.concat(names.filter(file => file.endsWith('.json')))) {
      if (stopped) return;
      const match = RELEASE_FILE.exec(name);
      if (!match) continue;
      const { release, timestamp } = match.groups;
      const retiredAt = timestamp === undefined ? Infinity : Number(timestamp);

      const path = entryPath(name);
      let entry;
      try {
        entry = await lstat(path);
        if (stopped) return;
        if (entry.isSymbolicLink()) entry = await stat(path);
      } catch (error) {
        if (stopped) return;
        // Losing the whole mount must not withdraw every registration.
        if (!entry && error.code === 'ENOTDIR') throw error;
        if (!entry && error.code === 'ENOENT') {
          if (!(await stat(directory)).isDirectory()) throw error;
          continue;
        }
        recordEntryError(name, release, retiredAt, error);
        continue;
      }
      if (!entry.isFile()) continue;

      seenFiles.add(name);
      if (retiredAt === Infinity) manifests.add(release);
      else recordRetirement(retired, release, retiredAt);
    }
    return { manifests, seenFiles, retired, unconfirmed, unreadable: blocked, failure };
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

function recordRetirement(retirements, release, retiredAt) {
  retirements.set(release, Math.min(retirements.get(release) ?? Infinity, retiredAt));
}
