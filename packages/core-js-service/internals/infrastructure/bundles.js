import { createHash } from 'node:crypto';
import { lstat, mkdir, readFile, readdir } from 'node:fs/promises';
import { basename } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, gzip } from 'node:zlib';
import {
  cachePath,
  discover as discoverGenerations,
  prune as pruneGenerations,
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
        await recordActivation(current, true);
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
      const { removed, failure } = await pruneGenerations(cleanup);
      if (failure) {
        warn('bundles:no-prune', `the bundles of the previous generations could not be removed from ${
          directory } (${ failure.message }), they are taking up space until something else clears them`);
      }

      return removed;
    },
  };

  function warnIncomplete(error) {
    warn('bundles:no-complete', `the completed generation could not be marked in ${ directory } (${ error.message })`);
  }

  async function verifyPlan() {
    const listing = await readWithRetry(readdir, current.folder);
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

  async function loadGeneration(entry) {
    const { folder, files } = entry;
    for (const file of files) {
      const id = basename(file, '.json');
      const loadedBundle = memory.get(id);
      if (loadedBundle?.representations.size === ENCODINGS.length
        || (plannedModules.has(id) && loadedBundle?.hasAllCurrentEncodings)) continue;
      const metadata = file === files[0] && entry.firstMetadata
        ? entry.firstMetadata
        : (await readMetadata(cachePath(folder, file))).metadata;
      if (!metadata) continue;
      const bundle = await readStoredBundle(folder, id, entry === current, metadata);
      if (bundle) mergeStoredBundle(id, bundle);
    }
  }

  async function readCachedFile(path) {
    const { value, error } = await readWithRetry(readFile, path);
    if (error) warn('bundles:no-read', `a cached bundle could not be read from ${ path } (${ error.message })`);
    return { value, error };
  }

  async function readMetadata(path) {
    const { value, error } = await readCachedFile(path);
    if (!value) return { error };
    let metadata;
    try {
      metadata = JSON.parse(value);
    } catch {
      return {};
    }
    const { modules, digests } = metadata ?? {};
    if (!Array.isArray(modules) || modules.some(name => typeof name != 'string')
      || ENCODINGS.every(encoding => !isDigest(digests?.[encoding]))) return {};
    return { metadata };
  }

  async function readStoredBundle(folder, bundleId, isCurrent, { modules, digests }) {
    const requireAllEncodings = isCurrent && plannedModules.has(bundleId);
    if (requireAllEncodings && encodings.some(encoding => !isDigest(digests[encoding]))) return null;
    const newerRepresentations = memory.get(bundleId)?.representations;
    const representations = new Map();
    for (const encoding of isCurrent ? encodings : ENCODINGS) {
      if (newerRepresentations?.has(encoding)) continue;
      const digest = digests[encoding];
      if (isDigest(digest)) {
        const { value: data } = await readCachedFile(cachePath(folder, bundleId + REPRESENTATIONS[encoding].extension));
        const stored = data && representation(data);
        if (stored?.digest === digest) representations.set(encoding, stored);
      }
      if (requireAllEncodings && !representations.has(encoding)) return null;
    }

    if (!representations.size) return null;
    const hasAllCurrentEncodings = isCurrent && representations.size === encodings.length;
    const names = plannedModules.get(bundleId)?.slice() ?? modules;
    return { modules: Object.freeze(names), representations, hasAllCurrentEncodings };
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
    if (activated) return;
    if (current.activationError) throw current.activationError;
    if (!current.files) await mkdir(current.folder, { recursive: true });
    const { value, error } = await readWithRetry(lstat, current.folder);
    if (!value?.isDirectory()) throw error ?? new Error('Invalid generation directory');
    await recordActivation(current);
    activated = true;
  }

  async function writeBundle(bundleId, { modules, representations }) {
    if (root === null) return;
    try {
      await ensureActivated();
      const { folder } = current;
      const digests = {};
      for (const [encoding, { bytes, digest }] of representations) {
        await writeFileAtomically(cachePath(folder, bundleId + REPRESENTATIONS[encoding].extension), bytes);
        digests[encoding] = digest;
      }
      await writeFileAtomically(cachePath(folder, `${ bundleId }.json`), JSON.stringify({ modules, digests }));
    } catch (error) {
      diskWriteFailed = true;
      warn('bundles:no-disk', `a bundle could not be written to ${ directory } (${ error.message }), it is available in memory only`);
    }
  }
}
