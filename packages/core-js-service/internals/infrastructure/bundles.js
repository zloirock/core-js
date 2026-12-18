import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, gzip } from 'node:zlib';

const REPRESENTATIONS = {
  identity: { extension: '.js' },
  gzip: { extension: '.js.gz', compress: promisify(gzip) },
  br: { extension: '.js.br', compress: promisify(brotliCompress) },
};

const GENERATION_LIKE = /^[\da-f]{16}$/;

function representation(bytes) {
  return { bytes, digest: createHash('sha256').update(bytes).digest('base64url') };
}

export default function createBundles({ directory = null, generation, compression, retain = null, plannedIds = new Set(), warn }) {
  const memory = new Map();
  const encodings = Object.freeze(Object.keys(compression));
  let root = directory === null ? null : join(directory, 'core-js-service');

  const loaded = loadFromDisk();

  return {
    encodings,
    getRepresentations,
    generation,

    // Warm-up requires a complete record in the current generation.
    async has(bundleId) {
      const bundle = await find(bundleId);

      return bundle?.hasAllCurrentEncodings ?? false;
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
      try {
        await writeFileAtomically(join(root, generation, '.activated'), String(performance.timeOrigin + performance.now()));
      } catch (error) {
        warn('bundles:no-activation-time', `the current generation's activation time could not be recorded (${ error.message })`);
      }
    },

    async prune() {
      if (root === null || retain === null) return [];

      const removed = [];

      try {
        // A later directory listing could include a generation created by another instance.
        for (const name of (await otherGenerations({ isPruning: true })).slice(retain)) {
          await rm(join(root, name), { recursive: true, force: true });
          removed.push(name);
        }
      } catch (error) {
        if (error.code === 'ENOENT') return removed;
        warn('bundles:no-prune', `the bundles of the previous generations could not be removed from ${
          directory } (${ error.message }), they are taking up space until something else clears them`);
      }

      return removed;
    },
  };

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

    const names = [generation];
    try {
      if (retain !== 0) names.push(...(await otherGenerations()).slice(0, retain ?? undefined));
    } catch { /* Continue with the current generation if discovery fails. */ }

    for (const name of names) {
      const folder = join(root, name);
      let files;
      try {
        files = await readdir(folder);
      } catch {
        continue; // A missing or unreadable generation must not stop discovery.
      }
      for (const file of files) {
        // A sidecar is published after its representation files.
        if (!file.endsWith('.json')) continue;
        const bundleId = file.slice(0, -5);
        if (plannedIds.has(bundleId) && memory.get(bundleId)?.hasAllCurrentEncodings) continue;
        const bundle = await readStoredBundle(folder, bundleId, name === generation);
        if (bundle) mergeStoredBundle(bundleId, bundle);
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

    // Retained bundles may use other encodings. Without digests, probe the known extensions.
    const candidates = isCurrent ? encodings : Object.keys(REPRESENTATIONS);
    const representations = new Map();
    for (const encoding of candidates) {
      if (!isCurrent && digests !== undefined && !Object.hasOwn(digests ?? {}, encoding)) continue;
      const stored = await readRepresentation(folder, bundleId, encoding, digests);
      if (stored) representations.set(encoding, stored);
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

    // Discovery visits retained generations newest first. An older copy fills only missing encodings.
    for (const [encoding, stored] of bundle.representations) {
      if (!newer.representations.has(encoding)) newer.representations.set(encoding, stored);
    }
  }

  async function writeBundle(bundleId, { modules, representations }) {
    if (root === null) return;

    const folder = join(root, generation);
    try {
      await mkdir(folder, { recursive: true });
      const digests = {};
      for (const [encoding, { bytes, digest }] of representations) {
        await writeFileAtomically(join(folder, bundleId + REPRESENTATIONS[encoding].extension), bytes);
        digests[encoding] = digest;
      }
      await writeFileAtomically(join(folder, `${ bundleId }.json`), JSON.stringify({ modules, digests }));
    } catch (error) {
      if (root === null) return;
      root = null;
      warn('bundles:no-disk', `the bundles cannot be written to ${ directory } (${ error.message }), `
        + 'they are kept in memory only - every restart will warm up again');
    }
  }

  async function otherGenerations({ isPruning = false } = {}) {
    const entries = await readdir(root, { withFileTypes: true });
    const names = entries.filter(entry => entry.isDirectory() && GENERATION_LIKE.test(entry.name) && entry.name !== generation)
      .map(entry => entry.name);
    if (isPruning && (retain === 0 || names.length <= retain)) return names;

    const others = [];
    for (const name of names) {
      try {
        others.push([name, await activationTime(join(root, name))]);
      } catch (error) {
        if (error.code === 'ENOENT') continue;
        if (isPruning) throw error;
        // Read undated generations last. Deletion requires a reliable order.
        others.push([name, -Infinity]);
      }
    }

    others.sort(([, a], [, b]) => b - a);

    return others.map(([name]) => name);
  }
}

async function readRepresentation(folder, bundleId, encoding, digests) {
  try {
    const path = join(folder, bundleId + REPRESENTATIONS[encoding].extension);
    const stored = representation(await readFile(path));
    if (digests === undefined || digests?.[encoding] === stored.digest) return stored;
  } catch { /* Other representations may still be readable. */ }
}

async function activationTime(folder) {
  try {
    const marker = (await readFile(join(folder, '.activated'), 'utf8')).trim();
    const time = Number(marker);
    if (!marker || !Number.isFinite(time)) throw new Error(`Invalid activation time in ${ folder }`);
    return time;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return (await stat(folder)).mtimeMs;
  }
}

// Rename within the destination directory to publish each file atomically.
async function writeFileAtomically(target, bytes) {
  // Use unique temporary names for concurrent writers, including stores in one process.
  const temporary = `${ target }.${ randomUUID() }.tmp`;

  try {
    await writeFile(temporary, bytes);
    await rename(temporary, target);
  } catch (error) {
    try {
      await rm(temporary, { force: true });
    } catch { /* Preserve the original write error if cleanup also fails. */ }
    throw error;
  }
}
