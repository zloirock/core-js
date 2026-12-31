import { randomUUID } from 'node:crypto';
import { lstat, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { sep } from 'node:path';
import { setTimeout } from 'node:timers/promises';

const RETRY_DELAY = 20;
const RETRY_COOLDOWN = 1000;
const REMOVE = { recursive: true, force: true };
const ABSENT = new Set(['ENOENT', 'ENOTDIR', 'EISDIR']);
const BUSY = new Set(['EACCES', 'EBUSY', 'EPERM']);
const GENERATION = /^(?<id>[0-9a-f]{16})\.v5$/;
const REMOVING = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\.removing$/;
const TEMPORARY = /^(?<name>order|[0-9a-f]{16}\.(?:js(?:\.(?:br|gz))?|json))\.[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\.tmp$/;

// Let the filesystem resolve '..' after symlinks in the configured directory.
export function cachePath(parent, name) {
  return `${ parent }${ sep }${ name }`;
}

// A persistent failure should not cost every subsequent write a full retry interval.
export function createRetryDelays() {
  return { reads: { resumeAt: 0 }, renames: { resumeAt: 0 } };
}

async function waitForRetry(delays) {
  if (delays.wait) return delays.wait;
  delays.wait = setTimeout(RETRY_DELAY);
  try {
    await delays.wait;
  } finally {
    delays.wait = undefined;
  }
}

// Windows can briefly deny a rename while another process reads the path.
async function renameWithRetry(source, target, { renames }) {
  for (let attempt = 1; ; attempt++) {
    try {
      await rename(source, target);
      return;
    } catch (error) {
      if (!BUSY.has(error.code) || performance.now() < renames.resumeAt) throw error;
      if (attempt === 5) {
        renames.resumeAt = performance.now() + RETRY_COOLDOWN;
        throw error;
      }
      await waitForRetry(renames);
    }
  }
}

export async function writeFileAtomically(target, bytes, retries) {
  const temporary = `${ target }.${ randomUUID() }.tmp`;
  try {
    await writeFile(temporary, bytes);
    await renameWithRetry(temporary, target, retries);
  } catch (error) {
    try {
      await rm(temporary, { force: true });
    } catch { /* Preserve the original write error if cleanup also fails. */ }
    throw error;
  }
}

async function readOnce(read, path) {
  try {
    return { value: await read(path) };
  } catch (error) {
    return ABSENT.has(error.code) ? {} : { error };
  }
}

function needsDelay(error) {
  return BUSY.has(error.code) || error.code === 'EMFILE' || error.code === 'ENFILE';
}

export async function readWithRetry(read, path, { reads }) {
  const result = await readOnce(read, path);
  if (!result.error) return result;
  if (!needsDelay(result.error) || performance.now() < reads.resumeAt) return readOnce(read, path);
  await waitForRetry(reads);
  const retry = await readOnce(read, path);
  if (retry.error && needsDelay(retry.error)) reads.resumeAt = performance.now() + RETRY_COOLDOWN;
  return retry;
}

// Finish independent reads before waiting once for all the locked files.
export async function * readBatch(read, items, pathFor) {
  const pending = [];
  for (const item of items) {
    const path = pathFor(item);
    const result = await readOnce(read, path);
    if (result.error && needsDelay(result.error)) pending.push([item, path]);
    else yield [item, result.error ? await readOnce(read, path) : result];
  }
  if (pending.length) {
    await setTimeout(RETRY_DELAY);
    for (const [item, path] of pending) yield [item, await readOnce(read, path)];
  }
}

function moveFirst(id, ids) {
  return [id, ...ids.filter(other => other !== id)];
}

export async function recordActivation({ orderPath, id, active, confirmed, recovering }, retries, complete = false) {
  const order = { active, confirmed: complete ? moveFirst(id, confirmed) : confirmed };
  const remaining = complete ? recovering.filter(other => other !== id) : recovering;
  if (remaining.length) order.recovering = remaining;
  await writeFileAtomically(orderPath, JSON.stringify(order), retries);
}

function parseOrder(bytes) {
  let order;
  try {
    order = JSON.parse(bytes);
  } catch {
    return;
  }
  if (!Array.isArray(order?.active) || !Array.isArray(order.confirmed)) return;
  const known = new Set(order.active);
  const confirmed = new Set(order.confirmed);
  if (known.size !== order.active.length || confirmed.size !== order.confirmed.length) return;
  const { recovering = [] } = order;
  if (!Array.isArray(recovering) || new Set(recovering).size !== recovering.length
    || recovering.some(id => !known.has(id) || confirmed.has(id))) return;
  if (order.active.every(id => typeof id == 'string' && /^[0-9a-f]{16}$/.test(id))
    && order.confirmed.every(id => known.has(id))) return order;
}

async function readOrder(path, retries) {
  const file = await readWithRetry(lstat, path, retries);
  if (!file.value?.isFile()) return { error: file.error ?? new Error('Invalid generation order file') };
  const { value, error } = await readWithRetry(readFile, path, retries);
  return { order: parseOrder(value), error };
}

// A missing dist in dist/../cache hides an existing cache until the first mkdir.
// Cancel only missing segments. The OS must still resolve '..' after a symlink.
async function listRoot(root) {
  if (sep === '/' && root.startsWith('/') && root.split('/').includes('..')) {
    const parts = [];
    for (const part of root.split('/')) {
      if (!part || part === '.') continue;
      if (part === '..' && parts.length && parts.at(-1) !== '..') {
        try {
          await lstat(`/${ parts.join('/') }`);
        } catch (error) {
          if (error.code !== 'ENOENT') throw error;
          parts.pop();
          continue;
        }
      }
      parts.push(part);
    }
    root = `/${ parts.join('/') }`;
  }
  try {
    return { root, entries: await readdir(root) };
  } catch (error) {
    if (!ABSENT.has(error.code)) throw error;
    return { root };
  }
}

async function scanGenerations(root, generation, retain) {
  const retries = createRetryDelays();
  const name = `${ generation }.v5`;
  const listing = await readWithRetry(listRoot, root, retries);
  root = listing.value?.root ?? root;
  const names = listing.value?.entries;
  const orderPath = cachePath(root, 'order');
  const { order, error } = names?.includes('order') ? await readOrder(orderPath, retries) : {};
  const current = { folder: cachePath(root, name), id: generation, orderPath, activationError: listing.error ?? error };
  const previous = new Map();
  const interrupted = [];
  const present = new Set();
  let failure = current.activationError;
  let readError;
  let reactivating = false;

  const candidates = [];
  for (const entry of names ?? [name]) {
    const folder = cachePath(root, entry);
    const id = GENERATION.exec(entry)?.groups.id;
    if (id) candidates.push({ id, folder });
    else if (REMOVING.test(entry) || TEMPORARY.exec(entry)?.groups.name === 'order') interrupted.push(folder);
  }

  const directories = [];
  for await (const [candidate, directory] of readBatch(lstat, candidates, row => row.folder)) {
    const { id } = candidate;
    if (directory.error) {
      // Keep the position of a generation that may become readable again.
      present.add(id);
      if (id !== generation) failure ??= directory.error;
      if (id === generation || retain !== 0) readError ??= directory.error;
      if (id === generation) reactivating = !order?.active.includes(id);
      continue;
    }
    if (!directory.value?.isDirectory()) continue;
    if (id !== generation && retain === 0) {
      present.add(id);
      previous.set(id, candidate);
    } else directories.push(candidate);
  }

  for await (const [{ id, folder }, entries] of readBatch(readdir, directories, row => row.folder)) {
    readError ??= entries.error;
    if (retain !== null && entries.value) {
      for (const file of entries.value) {
        const temporary = TEMPORARY.exec(file);
        if (temporary && temporary.groups.name !== 'order') interrupted.push(cachePath(folder, file));
      }
    }
    const files = entries.value?.filter(file => file.endsWith('.json'));
    // A crash before publication can leave an empty directory with a reused ID.
    if (files?.length || entries.error) present.add(id);
    if (id === generation) {
      current.files = files ?? [];
      // An interrupted reactivation cannot establish whether the lost history confirmed this generation.
      reactivating = !order?.active.includes(id) && (current.files.length > 0 || !!entries.error);
    } else if (files) previous.set(id, { id, folder, files });
    else failure ??= entries.error;
  }

  current.recovering = order?.recovering?.filter(id => present.has(id)) ?? [];
  if (reactivating) current.recovering.push(generation);
  current.active = moveFirst(generation, order?.active.filter(id => present.has(id)) ?? []);
  current.confirmed = order?.confirmed.filter(id => present.has(id)) ?? [];
  return { root, current, previous, interrupted, failure, readError };
}

// An interrupted rollback can be the latest activation without being the latest confirmation.
export async function discover(root, generation, retain, readMetadata) {
  const scan = await scanGenerations(root, generation, retain);
  const { current, previous, interrupted } = scan;
  const limit = retain ?? Infinity;
  const selected = new Set();

  // A broken sidecar must not displace the last readable generation in either window.
  async function published(entry) {
    if (!entry?.files.length) return false;
    if (previous.size <= limit || entry.firstMetadata) return true;
    // Resume the same scan when loading the rest of the selected generation.
    entry.remainingMetadata = readMetadata(entry);
    entry.firstMetadata = (await entry.remainingMetadata.next()).value;
    if (entry.firstMetadata) return true;
    scan.failure ??= entry.readError;
    entry.files = [];
    return false;
  }

  async function select(ids) {
    let count = 0;
    for (const id of ids) {
      if (count === limit) break;
      if (!await published(previous.get(id))) continue;
      selected.add(id);
      count++;
    }
    return count;
  }

  await select(current.active);
  const confirmed = await select(current.confirmed);
  const unordered = [];
  if (confirmed < limit) {
    for (const id of current.recovering) {
      if (previous.get(id)?.files?.length && !selected.has(id)) {
        selected.add(id);
        unordered.push(id);
      }
    }
  }
  const retained = current.active.filter(id => selected.has(id)).map(id => previous.get(id));

  // After losing the order, keep unlisted bundles until newer confirmations fill both windows.
  if (confirmed < limit) {
    const known = new Set(current.active);
    for (const id of previous.keys().toArray().sort()) {
      if (previous.get(id)?.files?.length && !known.has(id)) {
        selected.add(id);
        retained.push(previous.get(id));
        unordered.push(id);
      }
    }
  }
  const { root: folder, failure } = scan;
  const obsolete = failure && retain !== 0 ? [] : previous.values().filter(row => !selected.has(row.id)).toArray();
  return { current, retained, readError: scan.readError, cleanup: { root: folder, obsolete, interrupted, failure, unordered } };
}

export async function prune({ root, obsolete, interrupted, failure }, retries) {
  const removed = [];
  for (const { id, folder } of obsolete) {
    // Never rediscover a partially deleted generation after a crash.
    const target = cachePath(root, `${ randomUUID() }.removing`);
    try {
      await renameWithRetry(folder, target, retries);
      await rm(target, REMOVE);
      removed.push(id);
    } catch (error) {
      failure = error;
    }
  }
  for (const entry of interrupted) {
    try {
      if (entry.endsWith('.removing')) await rm(entry, REMOVE);
      else {
        const { value, error } = await readWithRetry(lstat, entry, retries);
        failure ??= error;
        if (value?.isFile()) await rm(entry, { force: true });
      }
    } catch (error) {
      failure = error;
    }
  }
  return { removed, failure };
}
