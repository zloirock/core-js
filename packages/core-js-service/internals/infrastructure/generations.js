import { randomUUID } from 'node:crypto';
import { lstat, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { sep } from 'node:path';
import { setTimeout } from 'node:timers/promises';

const REMOVE = { recursive: true, force: true, maxRetries: 4, retryDelay: 20 };
const BUSY = new Set(['EACCES', 'EBUSY', 'EPERM']);
const GENERATION = /^(?<id>[0-9a-f]{16})\.v5$/;
const INTERRUPTED = /^(?:[-0-9a-f]{36}\.removing|order\.[-0-9a-f]{36}\.tmp)$/;

// Let the filesystem resolve '..' after symlinks in the configured directory.
export function cachePath(parent, name) {
  return `${ parent }${ sep }${ name }`;
}

// Windows can briefly deny a rename while another process reads the path.
async function renameWithRetry(source, target) {
  for (let attempt = 1; ; attempt++) {
    try {
      await rename(source, target);
      return;
    } catch (error) {
      if (attempt === 5 || !BUSY.has(error.code)) throw error;
      await setTimeout(20);
    }
  }
}

export async function writeFileAtomically(target, bytes) {
  const temporary = `${ target }.${ randomUUID() }.tmp`;
  try {
    await writeFile(temporary, bytes);
    await renameWithRetry(temporary, target);
  } catch (error) {
    try {
      await rm(temporary, { force: true });
    } catch { /* Preserve the original write error if cleanup also fails. */ }
    throw error;
  }
}

export async function readWithRetry(read, path) {
  for (let attempt = 1; ; attempt++) {
    try {
      return { value: await read(path) };
    } catch (error) {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR' || error.code === 'EISDIR') return {};
      if (attempt === 2) return { error };
      if (BUSY.has(error.code)) await setTimeout(20);
    }
  }
}

function moveFirst(id, ids) {
  return [id, ...ids.filter(other => other !== id)];
}

export async function recordActivation({ orderPath, id, active, confirmed, recovering }, complete = false) {
  const order = { active, confirmed: complete ? moveFirst(id, confirmed) : confirmed };
  const remaining = complete ? recovering.filter(other => other !== id) : recovering;
  if (remaining.length) order.recovering = remaining;
  await writeFileAtomically(orderPath, JSON.stringify(order));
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

async function readOrder(path) {
  const file = await readWithRetry(lstat, path);
  if (!file.value?.isFile()) return { error: file.error ?? new Error('Invalid generation order file') };
  const { value, error } = await readWithRetry(readFile, path);
  return { order: parseOrder(value), error };
}

async function scanGenerations(root, generation, retain) {
  const name = `${ generation }.v5`;
  const listing = await readWithRetry(readdir, root);
  const orderPath = cachePath(root, 'order');
  const { order, error } = listing.value?.includes('order') ? await readOrder(orderPath) : {};
  const current = { folder: cachePath(root, name), id: generation, orderPath, activationError: listing.error ?? error };
  const previous = new Map();
  const interrupted = [];
  const present = new Set();
  let failure = current.activationError;
  let reactivating = false;

  for (const entry of listing.value ?? [name]) {
    const folder = cachePath(root, entry);
    const id = GENERATION.exec(entry)?.groups.id;
    if (!id) {
      if (INTERRUPTED.test(entry)) interrupted.push(folder);
      continue;
    }
    const directory = await readWithRetry(lstat, folder);
    if (directory.error) {
      // Keep the position of a generation that may become readable again.
      present.add(id);
      failure ??= directory.error;
      if (id === generation) current.activationError ??= directory.error;
      continue;
    }
    if (!directory.value?.isDirectory()) continue;
    present.add(id);
    if (id !== generation && retain === 0) {
      previous.set(id, { id, folder });
      continue;
    }
    const entries = await readWithRetry(readdir, folder);
    const files = entries.value?.filter(file => file.endsWith('.json'));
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
  return { current, previous, interrupted, failure };
}

// An interrupted rollback can be the latest activation without being the latest confirmation.
export async function discover(root, generation, retain) {
  const { current, previous, interrupted, failure } = await scanGenerations(root, generation, retain);

  function published(id) {
    return previous.get(id)?.files?.length;
  }

  const limit = retain ?? Infinity;
  const recent = current.active.filter(published);
  const confirmed = current.confirmed.filter(published).slice(0, limit);
  const selected = new Set([...recent.slice(0, limit), ...confirmed]);
  const unordered = [];
  if (confirmed.length < limit) {
    for (const id of current.recovering) {
      if (published(id) && !selected.has(id)) {
        selected.add(id);
        unordered.push(id);
      }
    }
  }
  const retained = recent.filter(id => selected.has(id)).map(id => previous.get(id));

  // After losing the order, keep unlisted bundles until newer confirmations fill both windows.
  if (confirmed.length < limit) {
    const known = new Set(current.active);
    for (const [id, row] of previous) {
      if (published(id) && !known.has(id)) {
        selected.add(id);
        retained.push(row);
        unordered.push(id);
      }
    }
  }
  const obsolete = failure && retain !== 0 ? [] : previous.values().filter(row => !selected.has(row.id)).toArray();
  return { current, retained, cleanup: { obsolete, interrupted, failure, unordered } };
}

export async function prune(root, { obsolete, interrupted, failure }) {
  const removed = [];
  for (const { id, folder } of obsolete) {
    // Never rediscover a partially deleted generation after a crash.
    const target = cachePath(root, `${ randomUUID() }.removing`);
    try {
      await renameWithRetry(folder, target);
      await rm(target, REMOVE);
      removed.push(id);
    } catch (error) {
      failure = error;
    }
  }
  for (const entry of interrupted) {
    try {
      await rm(entry, REMOVE);
    } catch (error) {
      failure = error;
    }
  }
  return { removed, failure };
}
