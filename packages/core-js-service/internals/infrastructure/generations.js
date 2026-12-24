import { randomUUID } from 'node:crypto';
import { lstat, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';

const REMOVE = { recursive: true, force: true, maxRetries: 4, retryDelay: 20 };
const GENERATION = /^(?<id>[0-9a-f]{16})\.v4$/;
const REMOVING = /^[-0-9a-f]{36}\.removing$/;

// Windows can briefly deny a rename while another process reads the path.
async function renameWithRetry(source, target) {
  for (let attempt = 1; ; attempt++) {
    try {
      await rename(source, target);
      return;
    } catch (error) {
      if (attempt === 5 || !['EACCES', 'EBUSY', 'EPERM'].includes(error.code)) throw error;
      await setTimeout(20);
    }
  }
}

// Parallel builds within a warm-up each need their own temporary file.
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

async function readState(folder) {
  try {
    const { active, confirmed } = JSON.parse(await readFile(join(folder, 'state')));
    if (Number.isSafeInteger(active) && Number.isSafeInteger(confirmed) && active >= confirmed && confirmed >= 0
      && active < Number.MAX_SAFE_INTEGER) {
      return { active, confirmed };
    }
  } catch { /* Bundles with unreadable dates can still serve cached pages. */ }
  return { active: -Infinity, confirmed: 0 };
}

export function recordActivation(folder, active, confirmed) {
  return writeFileAtomically(join(folder, 'state'), JSON.stringify({ active, confirmed }));
}

async function listGenerations(root, generation) {
  const previous = [];
  const interrupted = [];
  const nameOfCurrent = `${ generation }.v4`;
  const current = { folder: join(root, nameOfCurrent), confirmed: 0 };
  let entries;
  let failure;
  let latest = 0;
  try {
    entries = await readdir(root);
  } catch (error) {
    if (error.code !== 'ENOENT') failure = error;
    entries = [nameOfCurrent];
  }

  for (const name of entries) {
    const folder = join(root, name);
    if (REMOVING.test(name)) interrupted.push(folder);
    const id = GENERATION.exec(name)?.groups.id;
    if (!id) continue;
    try {
      if (!(await lstat(folder)).isDirectory()) continue;
      const { active, confirmed } = await readState(folder);
      latest = Math.max(latest, active);
      const files = (await readdir(folder)).filter(file => file.endsWith('.json'));
      if (id === generation) {
        current.files = files;
        current.confirmed = confirmed;
      } else previous.push({ id, folder, files, active, confirmed });
    } catch (error) {
      if (error.code !== 'ENOENT') failure = error;
    }
  }

  // Keep activation order even if the clock moves back between restarts.
  current.active = Math.max(Date.now(), latest + 1);
  return { current, previous, interrupted, failure };
}

// An interrupted rollback can be the most recent activation without being the last successful one.
function selectGenerations(previous, retain) {
  if (retain === null) return new Set(previous);
  const recent = previous.slice(0, retain);
  const complete = previous.filter(row => row.confirmed).sort((a, b) => b.confirmed - a.confirmed).slice(0, retain);
  return new Set([...recent, ...complete]);
}

// One service owns the directory from discovery through warm-up. After a successful
// publication its own generation leads both groups, so the same selection drives cleanup.
export async function discover(root, generation, retain) {
  const { current, previous, interrupted, failure } = await listGenerations(root, generation);
  // An interrupted first write can leave a state file but no published bundle.
  const published = previous.filter(row => row.files.length);
  published.sort((a, b) => b.active - a.active || b.id.localeCompare(a.id, 'en'));
  const selected = selectGenerations(published, retain);
  if (retain !== 0) {
    for (const row of published) {
      if (row.active === -Infinity) selected.add(row);
    }
  }

  const retained = published.filter(row => selected.has(row));
  const obsolete = previous.filter(row => !selected.has(row)).map(({ id, folder }) => ({ id, folder }));
  const cleanup = { obsolete, interrupted, failure };
  if (retain && published.length > retain && published.at(-1).active === -Infinity) {
    cleanup.failure ??= new Error('Unknown generation order');
  }
  return { current, retained, cleanup };
}

export async function prune(root, { obsolete, interrupted, failure }) {
  const removed = [];
  const candidates = failure ? [] : obsolete;
  for (const { id, folder } of candidates) {
    // Never rediscover a partially deleted generation after a crash.
    const target = join(root, `${ randomUUID() }.removing`);
    try {
      await renameWithRetry(folder, target);
      await rm(target, REMOVE);
      removed.push(id);
    } catch (error) {
      failure = error;
    }
  }
  for (const folder of interrupted) {
    try {
      await rm(folder, REMOVE);
    } catch (error) {
      failure = error;
    }
  }
  return { removed, failure };
}
