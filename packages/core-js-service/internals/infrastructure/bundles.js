import { createHash } from 'node:crypto';
import { lstat, mkdir, readFile, readdir } from 'node:fs/promises';
import { promisify } from 'node:util';
import { brotliCompress, gzip } from 'node:zlib';
import {
  cachePath,
  createRetryDelays,
  discover as discoverGenerations,
  prune as pruneGenerations,
  readBatch,
  readWithRetry,
  recordActivation,
  writeFileAtomically,
} from './generations.js';

const REPRESENTATIONS = {
  identity: { extension: '.js' },
  gzip: { extension: '.js.gz', compress: promisify(gzip) },
  br: { extension: '.js.br', compress: promisify(brotliCompress) },
};

const ENCODINGS = Object.keys(REPRESENTATIONS);

function isDigest(value) {
  // The last base64url character of a SHA-256 digest has two padding bits.
  return typeof value == 'string' && /^[\w-]{42}[048AEIMQUYcgkosw]$/.test(value);
}

function copyBytes(bytes) {
  const copy = Buffer.alloc(bytes.length);
  bytes.copy(copy);
  return copy;
}

function representation(bytes) {
  return { bytes, digest: createHash('sha256').update(bytes).digest('base64url') };
}

export default function createBundles({
  directory = null,
  generation,
  compression,
  retain = null,
  plannedModules = new Map(),
  loadRetained = true,
  warn,
}) {
  const memory = new Map();
  const encodings = Object.freeze(Object.keys(compression));
  const root = directory === null ? null : cachePath(directory, 'core-js-service');

  const writeRetries = createRetryDelays();
  let activating;
  let current;
  let cleanup;
  let activated = false;
  let diskWriteFailed = false;

  const loaded = loadFromDisk();

  return {
    encodings,
    getRepresentations,
    generation,

    async has(bundleId) {
      return (await find(bundleId))?.hasAllCurrentEncodings ?? false;
    },

    async get(bundleId, encoding) {
      const stored = (await getRepresentations(bundleId))?.get(encoding);
      if (stored === undefined) return null;
      // Callers can mutate the result without invalidating the stored digest.
      return copyBytes(stored.bytes);
    },

    async modules(bundleId) {
      return (await find(bundleId))?.modules ?? null;
    },

    async put(bundleId, { modules, script }) {
      if (directory !== null && (bundleId.includes('/') || bundleId.includes('\\'))) {
        throw new TypeError('[core-js] A disk bundle ID cannot contain path separators');
      }
      await loaded;

      const source = Buffer.from(script, 'utf8');
      const representations = new Map();

      for (const encoding of encodings) {
        const { compress } = REPRESENTATIONS[encoding];
        const result = compress === undefined ? source : await compress(source, compression[encoding]);
        // With info enabled zlib returns { buffer, engine }.
        const bytes = Buffer.isBuffer(result) ? result : result.buffer;
        // A small compressed script can otherwise keep the whole zlib output buffer alive.
        representations.set(encoding, representation(bytes.buffer.byteLength > bytes.length ? copyBytes(bytes) : bytes));
      }

      const bundle = { modules: Object.freeze([...modules]), representations, hasAllCurrentEncodings: true };
      memory.set(bundleId, bundle);
      await writeBundle(bundleId, bundle);
    },

    async activate() {
      await loaded;
      if (!current) return;
      try {
        await ensureActivated();
      } catch (error) {
        diskWriteFailed = true;
        warn('bundles:no-activation', `the current generation's activation could not be recorded (${ error.message })`);
      }
    },

    async complete(signal) {
      if (!activated || diskWriteFailed) return false;
      try {
        await verifyPlan();
        if (signal?.aborted) return false;
        await recordActivation(current, writeRetries, true);
        return true;
      } catch (error) {
        warnIncomplete(error);
        return false;
      }
    },

    async prune() {
      if (retain === null) return [];
      await loaded;
      if (!current || current.activationError || (!activated && !current.files?.length)) return [];
      const { removed, failure } = await pruneGenerations(cleanup, writeRetries);
      if (failure) {
        warn('bundles:no-prune', `cache cleanup could not finish in ${ directory } (${ failure.message })`);
      }

      return removed;
    },
  };

  function warnIncomplete(error) {
    warn('bundles:no-complete', `the completed generation could not be marked in ${ directory } (${ error.message })`);
  }

  async function verifyPlan() {
    const listing = await readWithRetry(readdir, current.folder, writeRetries);
    if (!listing.value) throw listing.error ?? new Error('Missing generation directory');
    const files = new Set(listing.value);
    for (const id of plannedModules.keys()) {
      if (!files.has(`${ id }.json`) || encodings.some(encoding => !files.has(id + REPRESENTATIONS[encoding].extension))) {
        throw new Error(`Missing bundle ${ id }`);
      }
    }
  }

  async function find(bundleId) {
    await loaded;
    return memory.get(bundleId) ?? null;
  }

  async function getRepresentations(bundleId, isCurrentGenerationRequired = false) {
    const bundle = await find(bundleId);
    if (isCurrentGenerationRequired && !bundle?.hasAllCurrentEncodings) return null;
    return bundle?.representations ?? null;
  }

  async function loadFromDisk() {
    if (root === null) return;
    const snapshot = await discoverGenerations(root, generation, retain, hasMetadata);
    cleanup = snapshot.cleanup;
    if (retain > 0 && cleanup.unordered.length && !snapshot.current.activationError) {
      warn('bundles:no-order', `kept generations with unknown order in ${ directory }: ${ cleanup.unordered.join(', ') }`);
    }
    if (snapshot.readError) {
      warn('bundles:no-read', `a generation could not be read from ${ directory } (${ snapshot.readError.message })`);
    }
    if (!snapshot.current.listingError) {
      current = snapshot.current;
      if (current.files) await loadGeneration(current);
    }
    if (loadRetained) {
      for (const previous of snapshot.retained) await loadGeneration(previous);
    }
  }

  function needsBundle(id) {
    const bundle = memory.get(id);
    if (!bundle) return true;
    if (plannedModules.has(id) && bundle.hasAllCurrentEncodings) return false;
    return bundle.representations.size !== ENCODINGS.length;
  }

  async function hasMetadata(entry) {
    // Resume this scan only if the selected generation is loaded into memory.
    entry.remainingMetadata = readMetadata(entry);
    entry.firstMetadata = (await entry.remainingMetadata.next()).value;
    return !!entry.firstMetadata;
  }

  async function * readMetadata(entry) {
    const ids = entry.files.values().map(file => file.slice(0, -'.json'.length)).filter(needsBundle);
    function pathFor(id) {
      return cachePath(entry.folder, `${ id }.json`);
    }
    for await (const [id, { value, error }] of readBatch(readFile, ids, pathFor)) {
      // A newer generation may have supplied this bundle while the scan was paused.
      if (!needsBundle(id)) continue;
      if (error) {
        entry.readError ??= error;
        warnRead(pathFor(id), error);
      }
      const metadata = value && parseMetadata(value);
      if (!metadata) continue;
      const requireAll = entry === current && plannedModules.has(id);
      if (requireAll && encodings.some(encoding => !isDigest(metadata.digests[encoding]))) continue;
      yield { id, ...metadata, requireAll, representations: new Map() };
    }
  }

  async function loadGeneration(entry) {
    const isCurrent = entry === current;
    const bundles = [];
    if (entry.firstMetadata && needsBundle(entry.firstMetadata.id)) bundles.push(entry.firstMetadata);
    for await (const metadata of entry.remainingMetadata ?? readMetadata(entry)) bundles.push(metadata);

    for (const encoding of isCurrent ? encodings : ENCODINGS) {
      const needed = bundles.values().filter(({ id, digests, broken }) => {
        if (broken || !isDigest(digests[encoding])) return false;
        return !memory.get(id)?.representations.has(encoding);
      });
      function pathFor({ id }) {
        return cachePath(entry.folder, id + REPRESENTATIONS[encoding].extension);
      }
      for await (const [bundle, { value, error }] of readBatch(readFile, needed, pathFor)) {
        if (error) warnRead(pathFor(bundle), error);
        const stored = value && representation(value);
        if (stored?.digest === bundle.digests[encoding]) bundle.representations.set(encoding, stored);
        else if (bundle.requireAll) bundle.broken = true;
      }
    }

    for (const { id, modules, representations, broken } of bundles) {
      if (broken || !representations.size) continue;
      const names = plannedModules.get(id)?.slice() ?? modules;
      const hasAllCurrentEncodings = isCurrent && representations.size === encodings.length;
      mergeStoredBundle(id, { modules: Object.freeze(names), representations, hasAllCurrentEncodings });
    }
  }

  function warnRead(path, error) {
    warn('bundles:no-read', `a cached bundle could not be read from ${ path } (${ error.message })`);
  }

  function parseMetadata(value) {
    let metadata;
    try {
      metadata = JSON.parse(value);
    } catch {
      return;
    }
    const { modules, digests } = metadata ?? {};
    if (!Array.isArray(modules) || modules.some(name => typeof name != 'string')
      || ENCODINGS.every(encoding => !isDigest(digests?.[encoding]))) return;
    return { modules, digests };
  }

  function mergeStoredBundle(bundleId, bundle) {
    const newer = memory.get(bundleId);
    if (!newer) {
      memory.set(bundleId, bundle);
      return;
    }

    // Different deployments can share a bundle ID but store different encodings.
    for (const [encoding, stored] of bundle.representations) {
      if (!newer.representations.has(encoding)) newer.representations.set(encoding, stored);
    }
  }

  async function ensureActivated() {
    while (!activated) {
      if (current.activationError) throw current.activationError;
      if (activating) {
        try {
          await activating;
        } catch { /* Only the initiating writer reports the failure. */ }
        continue;
      }
      activating = activateGeneration();
      try {
        await activating;
        activated = true;
      } finally {
        activating = undefined;
      }
    }
  }

  async function activateGeneration() {
    if (!current.files) await mkdir(current.folder, { recursive: true });
    const { value, error } = await readWithRetry(lstat, current.folder, writeRetries);
    if (!value?.isDirectory()) throw error ?? new Error('Invalid generation directory');

    // A failed lstat during discovery may have hidden an empty directory with a reused ID.
    if (current.needsListing) {
      const listing = await readWithRetry(readdir, current.folder, writeRetries);
      if (!listing.value) {
        current.activationError = listing.error ?? new Error('Missing generation directory');
        throw current.activationError;
      }
      current.needsListing = false;
      if (listing.value.every(file => !file.endsWith('.json'))) {
        current.confirmed = current.confirmed.filter(id => id !== generation);
        current.recovering = current.recovering.filter(id => id !== generation);
      }
    }
    await recordActivation(current, writeRetries);
  }

  async function writeBundle(bundleId, { modules, representations }) {
    if (!current) return;
    try {
      await ensureActivated();
      const { folder } = current;
      const digests = {};
      for (const [encoding, { bytes, digest }] of representations) {
        await writeFileAtomically(cachePath(folder, bundleId + REPRESENTATIONS[encoding].extension), bytes, writeRetries);
        digests[encoding] = digest;
      }
      await writeFileAtomically(cachePath(folder, `${ bundleId }.json`), JSON.stringify({ modules, digests }), writeRetries);
    } catch (error) {
      diskWriteFailed = true;
      warn('bundles:no-disk', `a bundle could not be written to ${ directory } (${ error.message }), it is available in memory only`);
    }
  }
}
