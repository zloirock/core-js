import { createHash, randomUUID } from 'node:crypto';
import { constants, copyFile, link, mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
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
  const root = directory === null ? null : join(directory, 'core-js-service');

  let hasSeenFolder = false;
  let pendingActivation;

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
      const time = String(performance.timeOrigin + performance.now());
      try {
        await writeFileAtomically(join(root, generation, '.activated'), time);
        hasSeenFolder = true;
        pendingActivation = undefined;
      } catch (error) {
        pendingActivation = time;
        warn('bundles:no-activation-time', `the current generation's activation time could not be recorded (${ error.message })`);
      }
    },

    async prune() {
      if (root === null || retain === null) return [];

      const removed = [];
      let failure;

      try {
        // Use one snapshot. A newer deployment may have finished while this one was warming.
        const entries = await readdir(root, { withFileTypes: true });
        const ordered = await listGenerationsByActivationTime(entries, { forPruning: true });
        for (const entry of entries) {
          if (entry.isDirectory() && /^[\da-f]{16}\.removing$/.test(entry.name)) await remove(entry.name);
        }
        for (const [name] of ordered.slice(retain + 1)) {
          if (name !== generation) await remove(name, true);
        }
      } catch (error) {
        if (error.code !== 'ENOENT') failure = error;
      }

      if (failure) {
        warn('bundles:no-prune', `the bundles of the previous generations could not be removed from ${
          directory } (${ failure.message }), they are taking up space until something else clears them`);
      }

      return removed;

      async function remove(name, isGeneration = false) {
        try {
          // Hide the generation before deleting any files. A partial removal changes its mtime.
          const target = join(root, isGeneration ? `${ name }.removing` : name);
          if (isGeneration) await rename(join(root, name), target);
          await rm(target, { recursive: true, force: true });
          if (isGeneration) removed.push(name);
        } catch (error) {
          if (error.code !== 'ENOENT') failure = error;
        }
      }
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
      if (retain !== 0) {
        const entries = await readdir(root, { withFileTypes: true });
        const ordered = await listGenerationsByActivationTime(entries);
        const others = ordered.filter(([name]) => name !== generation);
        // Generations of unknown age come last and do not use up the limit.
        names.push(...others.filter(([, time], index) => index < (retain ?? Infinity) || time === -Infinity).map(([name]) => name));
      }
    } catch { /* Continue with the current generation if discovery fails. */ }

    for (const name of names) {
      const folder = join(root, name);
      let files;
      try {
        files = await readdir(folder);
        if (name === generation) hasSeenFolder = true;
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
      // Once seen, a missing folder may have been pruned by a newer deployment.
      if (!hasSeenFolder) {
        await mkdir(folder, { recursive: true });
        hasSeenFolder = true;
      }
      if (pendingActivation !== undefined) {
        await restoreActivation(folder, pendingActivation);
        pendingActivation = undefined;
      }
      const digests = {};
      for (const [encoding, { bytes, digest }] of representations) {
        await writeFileAtomically(join(folder, bundleId + REPRESENTATIONS[encoding].extension), bytes);
        digests[encoding] = digest;
      }
      await writeFileAtomically(join(folder, `${ bundleId }.json`), JSON.stringify({ modules, digests }));
    } catch (error) {
      warn('bundles:no-disk', `a bundle could not be written to ${ directory } (${ error.message }), it is available in memory only`);
    }
  }

  async function listGenerationsByActivationTime(entries, { forPruning = false } = {}) {
    const names = entries.filter(entry => entry.isDirectory() && GENERATION_LIKE.test(entry.name))
      .map(entry => entry.name);
    if (forPruning && names.length <= retain + 1) return [];

    const generations = [];
    for (const name of names) {
      try {
        generations.push([name, await activationTime(join(root, name))]);
      } catch (error) {
        if (error.code === 'ENOENT') continue;
        if (forPruning && retain !== 0) throw error;
        // Read undated generations last. Deletion requires a reliable order.
        generations.push([name, -Infinity]);
      }
    }

    return generations.sort(([, a], [, b]) => b - a);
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

// Prepare the full marker before publishing it. A later activation by another instance takes precedence.
async function restoreActivation(folder, time) {
  const marker = join(folder, '.activated');
  const temporary = `${ marker }.${ randomUUID() }.tmp`;
  try {
    await writeFile(temporary, time);
    try {
      await link(temporary, marker);
    } catch (error) {
      if (!['ENOSYS', 'ENOTSUP', 'EPERM', 'EACCES'].includes(error.code)) throw error;
      await copyFile(temporary, marker, constants.COPYFILE_EXCL);
    }
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  } finally {
    await rm(temporary, { force: true });
  }
}

// Rename within the destination directory to publish each file atomically.
async function writeFileAtomically(target, bytes) {
  // Use unique temporary names for concurrent writers, including stores in one process.
  const temporary = `${ target }.${ randomUUID() }.tmp`;

  try {
    await writeFile(temporary, bytes);
    for (let attempt = 1; ; attempt++) {
      try {
        await rename(temporary, target);
        break;
      } catch (error) {
        // Windows rejects a rename while another process replaces or reads the target.
        if (attempt === 5 || !['EACCES', 'EBUSY', 'EPERM'].includes(error.code)) throw error;
        await setTimeout(20);
      }
    }
  } catch (error) {
    try {
      await rm(temporary, { force: true });
    } catch { /* Preserve the original write error if cleanup also fails. */ }
    throw error;
  }
}
