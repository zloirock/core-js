import { mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';

// Only run-PID directories belong to the coordinator. Other tests share this root.
export async function removeDeadRuns(root) {
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const match = entry.isDirectory() && /^run-(?<pid>[1-9]\d*)$/u.exec(entry.name);
    if (!match || Number(match.groups.pid) > 2 ** 31 - 1) continue;
    try {
      process.kill(Number(match.groups.pid), 0);
    } catch (error) {
      if (error.code === 'ESRCH') await rm(join(root, entry.name), { recursive: true, force: true });
      else if (error.code !== 'EPERM') throw error;
    }
  }
}

// Isolated test modules live under this workspace to resolve its dependencies.
export async function createTestDirectory(prefix) {
  const root = join(import.meta.dirname, 'tmp');
  await mkdir(root, { recursive: true });
  return mkdtemp(join(root, prefix));
}

export async function removeTestDirectory(directory) {
  try {
    await rm(directory, { recursive: true, force: true });
  } catch (error) {
    console.warn(`could not remove ${ directory }: ${ error.message }`);
  }
}
