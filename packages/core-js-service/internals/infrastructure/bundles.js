import { createHash } from 'node:crypto';
import { lstat, mkdir, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, gzip } from 'node:zlib';
import { discover, prune, recordActivation, writeFileAtomically } from './generations.js';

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

    // Warm-up requires a complete record in the current generation.
    async has(bundleId) {
      return (await find(bundleId))?.hasAllCurrentEncodings ?? false;
    },

    async get(bundleId, encoding) {
      const stored = (await getRepresentations(bundleId))?.get(encoding);
      if (stored === undefined) return null;
      // Copy the bytes to keep the stored representation and its digest in sync.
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
        await activate();
      } catch (error) {
        diskWriteFailed = true;
        warn('bundles:no-activation-time', `the current generation's activation time could not be recorded (${ error.message })`);
      }
    },

    async complete() {
      if (!activated || diskWriteFailed) return false;
      try {
        await verifyPlan();
        await recordActivation(current.folder, current.active, current.active);
        return true;
      } catch (error) {
        warn('bundles:no-complete', `the completed generation could not be marked in ${ directory } (${ error.message })`);
        return false;
      }
    },

    async prune() {
      if (root === null || retain === null) return [];

      await loaded;
      if (!activated && !current.files?.length) return [];
      const { removed, failure } = await prune(root, cleanup);
      if (failure) {
        warn('bundles:no-prune', `the bundles of the previous generations could not be removed from ${
          directory } (${ failure.message }), they are taking up space until something else clears them`);
      }

      return removed;
    },
  };

  async function verifyPlan() {
    const files = new Set(await readdir(current.folder));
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
    const snapshot = await discover(root, generation, retain);
    current = snapshot.current;
    cleanup = snapshot.cleanup;
    for (const row of [current, ...snapshot.retained]) {
      if (!row.files) continue;
      for (const file of row.files) {
        const id = file.slice(0, -5);
        if (plannedIds.has(id) && memory.get(id)?.hasAllCurrentEncodings) continue;
        const bundle = await readStoredBundle(row.folder, id, row === current);
        if (bundle) mergeStoredBundle(memory, id, bundle);
      }
    }
  }

  async function readStoredBundle(folder, bundleId, isCurrent) {
    let metadata;
    try {
      metadata = JSON.parse(await readFile(join(folder, `${ bundleId }.json`)));
    } catch {
      return null;
    }
    const { modules, digests } = metadata ?? {};
    if (!Array.isArray(modules) || modules.some(name => typeof name != 'string')) return null;

    // Retained bundles may use other encodings.
    const candidates = isCurrent ? encodings : Object.keys(REPRESENTATIONS);
    const representations = new Map();
    for (const encoding of candidates) {
      const stored = await readRepresentation(folder, bundleId, encoding, digests?.[encoding]);
      if (stored) representations.set(encoding, stored);
    }

    if (!representations.size) return null;
    const hasAllCurrentEncodings = isCurrent && representations.size === encodings.length;
    if (isCurrent && plannedIds.has(bundleId) && !hasAllCurrentEncodings) return null;
    return { modules: Object.freeze(modules), representations, hasAllCurrentEncodings };
  }

  function mergeStoredBundle(bundles, bundleId, bundle) {
    const newer = bundles.get(bundleId);
    if (!newer) {
      bundles.set(bundleId, bundle);
      return;
    }

    // Discovery visits retained generations newest first. An older copy fills only missing encodings.
    for (const [encoding, stored] of bundle.representations) {
      if (!newer.representations.has(encoding)) newer.representations.set(encoding, stored);
    }
  }

  // The first write records the activation before publishing a sidecar. A warm
  // restart also activates its plan, even when it has nothing to build.
  async function activate() {
    if (activated) return;
    if (!current.files) {
      await mkdir(current.folder, { recursive: true });
      if (!(await lstat(current.folder)).isDirectory()) throw new Error('Invalid generation directory');
    }
    await recordActivation(current.folder, current.active, current.confirmed);
    activated = true;
  }

  async function writeBundle(bundleId, { modules, representations }) {
    if (root === null) return;
    try {
      if (!current.files?.length) await activate();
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

async function readRepresentation(folder, bundleId, encoding, digest) {
  if (typeof digest != 'string') return;
  try {
    const path = join(folder, bundleId + REPRESENTATIONS[encoding].extension);
    const stored = representation(await readFile(path));
    if (digest === stored.digest) return stored;
  } catch { /* Other representations may still be readable. */ }
}
