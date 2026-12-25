import { createHash } from 'node:crypto';
import { lstat, mkdir, readFile, readdir, rm } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, gzip } from 'node:zlib';
import {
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

function representation(bytes) {
  return { bytes, digest: createHash('sha256').update(bytes).digest('base64url') };
}

export default function createBundles({ directory = null, generation, compression, retain = null, plannedIds = new Set(), warn }) {
  const memory = new Map();
  const encodings = Object.freeze(Object.keys(compression));
  const root = directory === null ? null : join(directory, 'core-js-service');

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
      const bytes = Buffer.alloc(stored.bytes.length);
      stored.bytes.copy(bytes);
      return bytes;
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
        representations.set(encoding, representation(Buffer.isBuffer(result) ? result : result.buffer));
      }

      const bundle = { modules: Object.freeze([...modules]), representations, hasAllCurrentEncodings: true };
      const previous = memory.get(bundleId);
      if (previous && !plannedIds.has(bundleId)) {
        const available = new Map([...previous.representations, ...representations]);
        memory.set(bundleId, { ...bundle, representations: available });
      } else memory.set(bundleId, bundle);
      await writeBundle(bundleId, bundle);
    },

    async activate() {
      if (root === null) return;
      await loaded;
      try {
        await ensureActivated();
      } catch (error) {
        diskWriteFailed = true;
        warn('bundles:no-activation-time', `the current generation's activation time could not be recorded (${ error.message })`);
      }
    },

    async complete(signal) {
      if (!activated || diskWriteFailed) return false;
      try {
        await verifyPlan();
        if (signal?.aborted) return false;
        // A surviving generation may be ahead of our clock. Leave this one undated until cleanup succeeds.
        if (current.orderUnknown) await rm(join(current.folder, 'state'), { force: true });
        else await recordActivation(current.folder, current.active, current.active);
        current.confirmed = current.active;
        return true;
      } catch (error) {
        warnIncomplete(error);
        return false;
      }
    },

    async prune() {
      if (root === null || retain === null) return [];

      await loaded;
      if (!activated && !current.files?.length) return [];
      if (cleanup.undated) {
        warn('bundles:undated', `previous generations without an activation time in ${ directory } were kept outside the retention limit`);
      }
      const { removed, failure } = await pruneGenerations(root, cleanup);
      if (failure) {
        warn('bundles:no-prune', `the bundles of the previous generations could not be removed from ${
          directory } (${ failure.message }), they are taking up space until something else clears them`);
      } else if (current.orderUnknown && current.confirmed === current.active) {
        try {
          await recordActivation(current.folder, current.active, current.confirmed);
        } catch (error) {
          warnIncomplete(error);
        }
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
    for (const id of plannedIds) {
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
    const snapshot = await discoverGenerations(root, generation, retain);
    current = snapshot.current;
    cleanup = snapshot.cleanup;
    if (retain === null && cleanup.failure && !current.activationError) {
      warn('bundles:no-read', `a previous generation could not be read from ${ directory } (${ cleanup.failure.message })`);
    }
    if (current.files) await loadGeneration(current);
    for (const previous of snapshot.retained) await loadGeneration(previous);
  }

  async function loadGeneration(entry) {
    const { folder, files } = entry;
    for (const file of files) {
      const id = basename(file, '.json');
      if (plannedIds.has(id) && memory.get(id)?.hasAllCurrentEncodings) continue;
      const bundle = await readStoredBundle(folder, id, entry === current);
      if (bundle) mergeStoredBundle(id, bundle);
    }
  }

  async function readCachedFile(path) {
    const { value, error } = await readWithRetry(readFile, path);
    if (error) warn('bundles:no-read', `a cached bundle could not be read from ${ directory } (${ error.message })`);
    return value;
  }

  async function readStoredBundle(folder, bundleId, isCurrent) {
    const bytes = await readCachedFile(join(folder, `${ bundleId }.json`));
    if (!bytes) return null;
    let metadata;
    try {
      metadata = JSON.parse(bytes);
    } catch {
      return null;
    }
    const { modules, digests } = metadata ?? {};
    if (!Array.isArray(modules) || modules.some(name => typeof name != 'string')) return null;

    const candidates = isCurrent ? encodings : Object.keys(REPRESENTATIONS);
    const representations = new Map();
    for (const encoding of candidates) {
      const digest = digests?.[encoding];
      if (typeof digest != 'string') continue;
      const data = await readCachedFile(join(folder, bundleId + REPRESENTATIONS[encoding].extension));
      if (!data) continue;
      const stored = representation(data);
      if (digest === stored.digest) representations.set(encoding, stored);
    }

    if (!representations.size) return null;
    const hasAllCurrentEncodings = isCurrent && representations.size === encodings.length;
    if (isCurrent && plannedIds.has(bundleId) && !hasAllCurrentEncodings) return null;
    return { modules: Object.freeze(modules), representations, hasAllCurrentEncodings };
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
    if (!current.files) {
      await mkdir(current.folder, { recursive: true });
      const { value, error } = await readWithRetry(lstat, current.folder);
      if (!value?.isDirectory()) throw error ?? new Error('Invalid generation directory');
    }
    if (!current.orderUnknown) await recordActivation(current.folder, current.active, current.confirmed);
    activated = true;
  }

  async function writeBundle(bundleId, { modules, representations }) {
    if (root === null) return;
    try {
      if (!current.files?.length) await ensureActivated();
      const { folder } = current;
      const digests = {};
      for (const [encoding, { bytes, digest }] of representations) {
        await writeFileAtomically(join(folder, bundleId + REPRESENTATIONS[encoding].extension), bytes);
        digests[encoding] = digest;
      }
      await writeFileAtomically(join(folder, `${ bundleId }.json`), JSON.stringify({ modules, digests }));
    } catch (error) {
      diskWriteFailed = true;
      warn('bundles:no-disk', `a bundle could not be written to ${ directory } (${ error.message }), it is available in memory only`);
    }
  }
}
