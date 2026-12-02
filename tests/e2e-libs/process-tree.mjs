import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { CHILD_STOP_TIMEOUT_MS } from './deadline.mjs';

const execFileAsync = promisify(execFile);

function killPid(pid) {
  try {
    process.kill(pid, 'SIGKILL');
  } catch (error) {
    if (error.code !== 'ESRCH') throw error;
  }
}

async function stopPosixDescendants(root) {
  // Limit the lookup before the caller's watchdog releases the supervisor.
  // Only process IDs are needed. Reading command lines also scans executable paths.
  const { stdout } = await execFileAsync('ps', ['-A', '-o', 'pid=', '-o', 'ppid='], {
    signal: AbortSignal.timeout(CHILD_STOP_TIMEOUT_MS / 2),
    killSignal: 'SIGKILL',
  });
  const children = new Map();
  for (const row of stdout.trim().split('\n')) {
    const [pid, parent] = row.trim().split(/\s+/u).map(Number);
    if (!pid || !parent) continue;
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent).push(pid);
  }
  const family = new Set([root]);
  for (const pid of family) for (const child of children.get(pid) || []) family.add(child);
  family.delete(root);
  for (const pid of [...family].reverse()) killPid(pid);
}

async function stopWindowsTree(pid, options) {
  try {
    await execFileAsync('taskkill.exe', ['/pid', String(pid), '/t', '/f'], options);
    return true;
  } catch (error) {
    if (options.signal.aborted) throw error;
    try {
      process.kill(pid, 0);
    } catch (probeError) {
      if (probeError.code === 'ESRCH') return false;
    }
    throw error;
  }
}

async function stopWindowsProcesses(root, launchedAt, running) {
  // Bound the entire Windows lookup and termination sequence before the caller's watchdog.
  const options = { windowsHide: true, signal: AbortSignal.timeout(CHILD_STOP_TIMEOUT_MS - 5_000), killSignal: 'SIGKILL' };
  if (running && await stopWindowsTree(root, options)) return;
  // Windows retains creator PIDs after exit. Keep the links in case a
  // branch root disappears between this snapshot and taskkill.
  const { stdout } = await execFileAsync('powershell.exe', [
    '-NoProfile',
    '-NonInteractive',
    '-Command',
    "$ErrorActionPreference = 'Stop'; Get-CimInstance Win32_Process | Where-Object { $_.CreationDate }"
      + " | ForEach-Object { '{0} {1} {2}' -f $_.ParentProcessId, $_.ProcessId, ([DateTimeOffset]$_.CreationDate).ToUnixTimeMilliseconds() }",
  ], options);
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
      if (!await stopWindowsTree(pid, options)) await stopBranches(pid, createdAt);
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
    if (running) await stopPosixDescendants(pid);
  } finally {
    // A POSIX group can still exist after its leader has exited.
    killPid(-pid);
  }
}
