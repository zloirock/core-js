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

async function readActivationTimes(folder) {
  try {
    const { active, confirmed } = JSON.parse(await readFile(join(folder, 'state'))) ?? {};
    if (Number.isSafeInteger(active) && Number.isSafeInteger(confirmed) && active >= confirmed && confirmed >= 0
      && active < Number.MAX_SAFE_INTEGER) {
      return { active, confirmed };
    }
  } catch (error) {
    if (!(error instanceof SyntaxError) && error.code !== 'EISDIR') throw error;
  }
}

export function recordActivation(folder, active, confirmed) {
  return writeFileAtomically(join(folder, 'state'), JSON.stringify({ active, confirmed }));
}

async function readWithRetry(read, path) {
  let retryCause;
  try {
    return { value: await read(path) };
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return {};
    retryCause = error;
  }
  try {
    return { value: await read(path), retryCause };
  } catch (error) {
    return { error };
  }
}

async function scanGenerations(root, generation, retain) {
  const currentName = `${ generation }.v4`;
  const listing = await readWithRetry(readdir, root);
  const current = { folder: join(root, currentName), confirmed: 0, activationError: listing.error };
  const previous = [];
  const interrupted = [];
  let { error: failure, retryCause } = listing;
  let latestActivation = 0;

  async function readGenerationMetadata(folder, isCurrent) {
    const directory = await readWithRetry(lstat, folder);
    const isDirectory = directory.value?.isDirectory();
    const state = isDirectory ? await readWithRetry(readActivationTimes, folder) : {};
    const error = directory.error ?? state.error;

    // Overwriting unreadable state could erase the last successful rollback target.
    if (error && (isCurrent || retain !== 0)) current.activationError = error;
    if (!isCurrent) {
      // At retain: 0, an older generation can be deleted without knowing its age.
      failure ??= retain === 0 ? directory.error : error;
      if (retain !== 0) retryCause ??= directory.retryCause ?? state.retryCause;
    }
    if (isDirectory) return state.value ?? { active: -Infinity, confirmed: 0 };
  }

  async function collectGeneration(id, folder) {
    const isCurrent = id === generation;
    const state = await readGenerationMetadata(folder, isCurrent);
    if (!state) return;

    latestActivation = Math.max(latestActivation, state.active);
    if (isCurrent) current.confirmed = state.confirmed;
    try {
      const files = (await readdir(folder)).filter(file => file.endsWith('.json'));
      if (isCurrent) current.files = files;
      else previous.push({ id, folder, files, ...state });
    } catch (error) {
      if (!isCurrent && error.code !== 'ENOENT') failure ??= error;
    }
  }

  for (const name of listing.value ?? [currentName]) {
    const folder = join(root, name);
    const id = GENERATION.exec(name)?.groups.id;
    if (id) await collectGeneration(id, folder);
    else if (REMOVING.test(name)) interrupted.push(folder);
  }

  // Keep activation order even if the clock moves back between restarts.
  current.active = Math.max(Date.now(), latestActivation + 1);
  return { current, previous, interrupted, failure, retryCause };
}

// An interrupted rollback can be the most recent activation without being the last successful one.
function selectRetainedGenerations(published, retain) {
  if (retain === null || published.length <= retain) return new Set(published);
  const recent = published.slice(0, retain);
  const confirmed = published.filter(row => row.confirmed).sort((a, b) => b.confirmed - a.confirmed).slice(0, retain);
  const undated = published.filter(row => row.active === -Infinity);
  return new Set([...recent, ...confirmed, ...undated]);
}

// Exclusive ownership lets cleanup reuse the startup snapshot.
export async function discover(root, generation, retain) {
  const { current, previous, interrupted, failure, retryCause } = await scanGenerations(root, generation, retain);
  // An interrupted first write can leave a state file but no published bundle.
  const published = retain === 0 ? [] : previous.filter(row => row.files.length);
  published.sort((a, b) => b.active - a.active || b.id.localeCompare(a.id, 'en'));
  const selected = selectRetainedGenerations(published, retain);
  const retained = published.filter(row => selected.has(row));
  const obsolete = previous.filter(row => !selected.has(row)).map(({ id, folder }) => ({ id, folder }));

  const cleanup = { obsolete, interrupted, failure };
  if (obsolete.length) cleanup.failure ??= retryCause;
  if (retain && published.length > retain && published.at(-1).active === -Infinity) {
    cleanup.failure ??= new Error('Unknown generation order');
  }
  if (cleanup.failure && (retain !== 0 || retryCause)) cleanup.obsolete = [];
  return { current, retained, cleanup };
}

export async function prune(root, { obsolete, interrupted, failure }) {
  const removed = [];
  for (const { id, folder } of obsolete) {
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
