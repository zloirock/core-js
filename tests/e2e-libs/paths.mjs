// Where this suite keeps things. No dependencies, so the raw tier can ask without loading a bundler.
import { access } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve } from 'node:path';

export const HERE = import.meta.dirname;
export const ROOT = join(HERE, '..', '..');
export const PACKAGE_JSON = join(HERE, 'package.json');
export const ARTIFACTS = join(HERE, 'artifacts');
export const SNAPSHOTS = join(HERE, 'snapshots');
export const NODE_MODULES = join(HERE, 'node_modules');

const CHECKER = join(HERE, 'exercises', 'checks.mjs');

export function isExerciseChecker(id) {
  return typeof id === 'string' && !id.startsWith('\0') && !/[/\\]$/.test(id) && isAbsolute(id) && relative(CHECKER, id) === '';
}

const PACKAGE = /^(?:core-js(?:-pure)?|@core-js\/[^/]+)\//;

export function isCoreJsModule(id) {
  const path = toPosix(id.replace(/^\0/, ''));
  const local = toPosix(relative(ROOT, path));
  // Outside the workspace the installed package's absolute path still identifies its owner.
  const file = local.startsWith('../') || isAbsolute(local) ? path : `/${ local }`;
  const normalized = process.platform === 'win32' ? file.toLowerCase() : file;
  const nested = normalized.lastIndexOf('/node_modules/');
  if (nested !== -1) {
    return PACKAGE.test(normalized.slice(nested + '/node_modules/'.length));
  }
  const localNormalized = process.platform === 'win32' ? local.toLowerCase() : local;
  return localNormalized.startsWith('packages/') && PACKAGE.test(localNormalized.slice('packages/'.length));
}

// ids arrive from several plugins and from rollup; on windows one already-normalized id makes a
// `startsWith` answer `false` in silence, and then every intra-package import resolves to nothing
export function toPosix(filePath) {
  return filePath.replaceAll('\\', '/');
}

async function pathExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

// Resolve a CLI exercise path from the repository root first, with a suite-local fallback.
export async function resolveExercisePath(target) {
  if (isAbsolute(target)) return resolve(target);
  const fromRoot = resolve(ROOT, target);
  if (await pathExists(fromRoot)) return fromRoot;
  const fromHere = resolve(HERE, target);
  return await pathExists(fromHere) ? fromHere : fromRoot;
}
