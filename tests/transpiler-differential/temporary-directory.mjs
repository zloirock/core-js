const { ensureDir, mkdtemp, readdir, remove } = fs;
const { join } = path;

// Only run-PID directories belong to the coordinator. Other tests share this root.
export async function removeDeadRuns(root) {
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const match = entry.isDirectory() && /^run-(?<pid>[1-9]\d*)$/u.exec(entry.name);
    if (!match || Number(match.groups.pid) > 2 ** 31 - 1) continue;
    try {
      process.kill(Number(match.groups.pid), 0);
    } catch (error) {
      if (error.code === 'ESRCH') {
        try {
          await remove(join(root, entry.name));
        } catch (removeError) {
          console.error(removeError);
        }
      } else if (error.code !== 'EPERM') throw error;
    }
  }
}

// Isolated test modules live under this workspace to resolve its dependencies.
export async function createTestDirectory(prefix) {
  const root = join(import.meta.dirname, 'tmp');
  await ensureDir(root);
  return mkdtemp(join(root, prefix));
}
