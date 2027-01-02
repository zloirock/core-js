import { lstat, readdir, stat } from 'node:fs/promises';
import { sep } from 'node:path';
import report from './report.js';

const RELEASE_FILE = /^(?<release>[0-9a-z][-0-9a-z]{0,63})\.(?:json|retired\.(?<timestamp>0|[1-9]\d{0,11}))$/;
const POLL_INTERVAL = 1000;

function sameError(previous, error) {
  return previous && previous.code === error.code && previous.syscall === error.syscall && previous.message === error.message;
}

// A failed lstat tells us nothing new. A failed stat at least identifies a symlink.
function keepNonFileKind(previousKind, fromLinkTarget, missing) {
  if (previousKind === 'other') return !fromLinkTarget;
  if (previousKind === 'link-other') return !fromLinkTarget || !missing;
  return false;
}

function schedulePoll(poll) {
  const timer = setTimeout(poll, POLL_INTERVAL).unref();
  return () => clearTimeout(timer);
}

export default function createReleases({ directory, retentionSeconds, createLifecycle, log, now = Date.now, schedule = schedulePoll }) {
  const entries = new Map();
  const pending = { baseline: new Map(), buckets: new Map() };
  const deferredReads = new Set();
  let knownEntries = new Map();
  let unconfirmedRetirements = new Map();
  // A failed directory scan pauses all releases. An entry failure pauses only that release.
  let unreadableReleases = null;
  let scanFailures;
  let stopped = false;
  let cancelPoll;
  let warming = false;
  let baselineBatch;

  function isExpired(retiredAt) {
    return now() / 1000 - retiredAt >= retentionSeconds;
  }

  function withinRetention(release, retiredAt) {
    return !isExpired(Math.min(retiredAt, unconfirmedRetirements.get(release) ?? Infinity));
  }

  function canWarm(release, entry) {
    return !unreadableReleases.has(release) && withinRetention(release, entry.retiredAt);
  }

  function takePreparedRelease() {
    for (const [release, entry] of pending.buckets) {
      pending.buckets.delete(release);
      if (canWarm(release, entry)) return entry;
    }
  }

  function hasPendingWork() {
    // After an outage even an empty batch must resume to warm buckets or unblock retries.
    return baselineBatch !== undefined || pending.baseline.size > 0 || pending.buckets.size > 0;
  }

  async function warmReleases() {
    warming = true;
    try {
      // A continuous stream of new releases must not starve prepared releases.
      while (hasPendingWork()) {
        if (stopped || unreadableReleases === null) return;
        baselineBatch ??= new Map(pending.baseline);
        for (const [release, entry] of baselineBatch) {
          baselineBatch.delete(release);
          pending.baseline.delete(release);
          if (!canWarm(release, entry)) continue;
          await prepareRelease(release, entry);
          if (stopped || unreadableReleases === null) return;
        }
        baselineBatch = undefined;
        const entry = takePreparedRelease();
        deferredReads.clear();
        if (entry) {
          entry.phase = 'running';
          await entry.lifecycle.start();
          entry.cancelWarmup = undefined;
          entry.phase = 'done';
        }
      }
    } finally {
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

  function reportFailures(failures) {
    for (const [name, error] of failures) {
      if (sameError(scanFailures?.get(name), error)) continue;
      report(() => log('releases_unavailable', error), 'service container releases_unavailable', error);
    }
    scanFailures = failures;
  }

  function updateEntries(manifests, retired) {
    const withdrawn = [];
    for (const [release, entry] of entries) {
      entry.retiredAt = retired.get(release) ?? Infinity;
      if (!manifests.has(release) || isExpired(entry.retiredAt)) {
        entries.delete(release);
        deferredReads.delete(entry);
        baselineBatch?.delete(release);
        pending.baseline.delete(release);
        pending.buckets.delete(release);
        // The next scan could register the same ID and reuse its cache.
        if (entry.cancelWarmup) {
          const outcome = entry.cancelWarmup();
          // The serial warm-up loop already waits for running builds before handing off the cache.
          if (entry.phase === 'buckets') withdrawn.push(outcome);
        }
        // A baseline batch can outlive the registration and retain its entire cache.
        entry.lifecycle = undefined;
        continue;
      }
      if (unreadableReleases.has(release)) continue;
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
      if (entries.has(release) || unreadableReleases.has(release)) continue;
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
      unreadableReleases = null;
      if (!stopped) reportFailures(new Map([[null, error]]));
      return;
    }
    if (stopped) return;
    knownEntries = scan.seenEntries;
    unconfirmedRetirements = scan.unconfirmed;
    unreadableReleases = scan.unreadable;

    await updateEntries(scan.manifests, scan.retired);
    if (stopped) return;
    reportFailures(scan.failures);
    if (!warming && hasPendingWork()) warmReleases();
  }

  async function scanFiles(names, retry = true) {
    const unresolved = [];
    const manifests = new Set();
    const seenEntries = new Map();
    const retired = new Map();
    const unconfirmed = new Map();
    const unreadable = new Set();
    const failures = new Map();

    // A published name can outlive its target during a projected volume update.
    function recordEntryError(name, release, retiredAt, error, fromLinkTarget = false) {
      const missing = error.code === 'ENOENT' || error.code === 'ENOTDIR' || error.code === 'ELOOP';
      const previousKind = knownEntries.get(name);
      // A directory name alone cannot establish a retirement deadline.
      if (keepNonFileKind(previousKind, fromLinkTarget, missing)) {
        seenEntries.set(name, previousKind);
        failures.set(name, error);
        return;
      }
      const known = previousKind === 'file';
      if (known) seenEntries.set(name, 'file');

      if (retiredAt !== Infinity) recordRetirement(unconfirmed, release, retiredAt);
      if (fromLinkTarget && !known && missing && !isExpired(retiredAt)) return;

      unreadable.add(release);
      if (retiredAt === Infinity) {
        manifests.add(release);
        // A missing marker alone cannot confirm a rollback while the manifest is unreadable.
        const previous = Math.min(entries.get(release)?.retiredAt ?? Infinity, unconfirmedRetirements.get(release) ?? Infinity);
        if (previous !== Infinity) recordRetirement(unconfirmed, release, previous);
      }
      failures.set(name, error);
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
      let link;
      try {
        entry = await lstat(path);
        if (stopped) return;
        link = entry.isSymbolicLink();
        if (link) entry = await stat(path);
      } catch (error) {
        if (stopped) return;
        // Losing the whole mount must not withdraw every registration.
        if (!entry && error.code === 'ENOTDIR') throw error;
        if (!entry && error.code === 'ENOENT') {
          // A mount update can briefly hide a name that is still registered.
          if (retry) return scanFiles(await readdir(directory), false);
          unresolved.push({ name, release, retiredAt, error });
          continue;
        }
        recordEntryError(name, release, retiredAt, error, link);
        continue;
      }
      if (!entry.isFile()) {
        if (link && knownEntries.get(name) === 'file') {
          recordEntryError(name, release, retiredAt, new Error(`expected a regular file: ${ path }`));
        } else seenEntries.set(name, link ? 'link-other' : 'other');
        continue;
      }

      seenEntries.set(name, 'file');
      if (retiredAt === Infinity) manifests.add(release);
      else recordRetirement(retired, release, retiredAt);
    }
    if (unresolved.length) {
      if (stopped) return;
      const listed = new Set(await readdir(directory));
      for (const name of seenEntries.keys()) {
        if (!listed.has(name)) seenEntries.delete(name);
      }
      for (const release of manifests) {
        if (!listed.has(`${ release }.json`)) manifests.delete(release);
      }
      for (const { name, release, retiredAt, error } of unresolved) {
        if (listed.has(name)) recordEntryError(name, release, retiredAt, error);
      }
    }
    return { manifests, seenEntries, retired, unconfirmed, unreadable, failures };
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
      if (scanFailures?.size) return { state: 'error', errorCode: 'releases_unavailable' };
      return { state: scanFailures ? 'ready' : 'started' };
    },
    start: poll,
    stop() {
      stopped = true;
      baselineBatch = undefined;
      deferredReads.clear();
      cancelPoll?.();
      cancelPoll = undefined;
    },
  };
}

function recordRetirement(retirements, release, retiredAt) {
  retirements.set(release, Math.min(retirements.get(release) ?? Infinity, retiredAt));
}
