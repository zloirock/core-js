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
  let previousPublication;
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
      if (root === null) return;
      await loaded;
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
      if (root === null || retain === null) return [];

      await loaded;
      if (current.activationError || (!activated && !current.files?.length)) return [];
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
    const snapshot = await discoverGenerations(root, generation, retain, readMetadata);
    current = snapshot.current;
    cleanup = snapshot.cleanup;
    if (retain > 0 && cleanup.unordered.length && !current.activationError) {
      warn('bundles:no-order', `kept generations with unknown order in ${ directory }: ${ cleanup.unordered.join(', ') }`);
    }
    if (snapshot.readError) {
      warn('bundles:no-read', `a generation could not be read from ${ directory } (${ snapshot.readError.message })`);
    }
    if (current.files) await loadGeneration(current);
    if (loadRetained) {
      for (const previous of snapshot.retained) await loadGeneration(previous);
    }
  }

  function needsBundle(id) {
    const bundle = memory.get(id);
    if (plannedModules.has(id) && bundle?.hasAllCurrentEncodings) return false;
    return bundle?.representations.size !== ENCODINGS.length;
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
        return !broken && isDigest(digests[encoding]) && !memory.get(id)?.representations.has(encoding);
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

  async function checkPublication() {
    const listing = await readWithRetry(readdir, current.folder, writeRetries);
    if (listing.value) return listing.value.some(file => file.endsWith('.json'));

    // A directory without read permission can still allow repairs by file name.
    // Until activation nothing writes here, so later attempts can skip known misses.
    current.uncheckedIds ??= new Set(plannedModules.keys());
    for (const id of current.uncheckedIds) {
      const metadata = await readWithRetry(lstat, cachePath(current.folder, `${ id }.json`), writeRetries);
      if (metadata.error) throw metadata.error;
      if (metadata.value?.isFile()) return true;
      current.uncheckedIds.delete(id);
    }
    throw listing.error ?? new Error('Missing generation directory');
  }

  async function ensureActivated() {
    if (current.activationError) throw current.activationError;
    if (activated) return;
    if (activating) {
      try {
        return await activating;
      } catch {
        // The initiating writer reports the failure. Let another writer try again.
        return ensureActivated();
      }
    }
    activating = activateGeneration();
    try {
      await activating;
    } finally {
      activating = undefined;
    }
  }

  async function activateGeneration() {
    if (!current.files) await mkdir(current.folder, { recursive: true });
    const { value, error } = await readWithRetry(lstat, current.folder, writeRetries);
    if (!value?.isDirectory()) throw error ?? new Error('Invalid generation directory');

    // A failed scan can leave a reused ID in the history even if its directory is empty.
    const hasHistory = current.confirmed.includes(generation) || current.recovering.includes(generation);
    if (hasHistory && !current.files?.length) {
      previousPublication ??= await checkPublication();
      if (!previousPublication) {
        current.confirmed = current.confirmed.filter(id => id !== generation);
        current.recovering = current.recovering.filter(id => id !== generation);
      }
    }
    await recordActivation(current, writeRetries);
    activated = true;
  }

  async function writeBundle(bundleId, { modules, representations }) {
    if (root === null) return;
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
