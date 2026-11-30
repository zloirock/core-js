import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ps } from 'zx';

const execFileAsync = promisify(execFile);

function killPid(pid) {
  try {
    process.kill(pid, 'SIGKILL');
  } catch (error) {
    if (error.code !== 'ESRCH') throw error;
  }
}

export function stopPosixProcessGroup(pid) {
  // A POSIX group can still exist after its leader has exited.
  killPid(-pid);
}

async function stopWindowsTree(pid) {
  try {
    await execFileAsync('taskkill.exe', ['/pid', String(pid), '/t', '/f'], { windowsHide: true });
    return true;
  } catch (error) {
    try {
      process.kill(pid, 0);
    } catch (probeError) {
      if (probeError.code === 'ESRCH') return false;
    }
    throw error;
  }
}

async function stopWindowsProcesses(root, launchedAt, running) {
  if (running && await stopWindowsTree(root)) return;
  // Windows retains creator PIDs after exit. Keep the links in case a
  // branch root disappears between this snapshot and taskkill.
  const { stdout } = await execFileAsync('powershell.exe', [
    '-NoProfile', '-NonInteractive', '-Command',
    "$ErrorActionPreference = 'Stop'; Get-CimInstance Win32_Process | Where-Object { $_.CreationDate }"
      + " | ForEach-Object { '{0} {1} {2}' -f $_.ParentProcessId, $_.ProcessId, ([DateTimeOffset]$_.CreationDate).ToUnixTimeMilliseconds() }",
  ], { windowsHide: true });
  const children = new Map();
  let rootReplacement = Infinity;
  for (const line of stdout.trim().split(/\r?\n/u)) {
    const [parent, pid, createdAt] = line.trim().split(/\s+/u).map(Number);
    if (!pid || !(createdAt >= launchedAt)) continue;
    // The original root is gone. This row, if present, belongs to a new process.
    if (pid === root) {
      rootReplacement = createdAt;
      continue;
    }
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent).push({ pid, createdAt });
  }
  const visited = new Set([root]);
  async function stopBranches(parent, parentCreatedAt) {
    await Promise.all((children.get(parent) || []).map(async ({ pid, createdAt }) => {
      // A creator PID may have been reused. An older child cannot belong to a newer parent.
      if (visited.has(pid) || createdAt < parentCreatedAt || (parent === root && createdAt >= rootReplacement)) return;
      visited.add(pid);
      if (!await stopWindowsTree(pid)) await stopBranches(pid, createdAt);
    }));
  }
  await stopBranches(root, launchedAt);
}

export async function stopProcessTree(pid, launchedAt, running) {
  if (process.platform === 'win32') {
    await stopWindowsProcesses(pid, launchedAt, running);
    return;
  }
  try {
    // A detached descendant leaves the group. Find it while its parent lives.
    if (running) {
      const descendants = await ps.tree({ pid, recursive: true });
      for (const descendant of descendants.reverse()) killPid(Number(descendant.pid));
    }
  } finally {
    stopPosixProcessGroup(pid);
  }
}
