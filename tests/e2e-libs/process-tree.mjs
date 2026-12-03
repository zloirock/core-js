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

function buildWindowsCleanupScript(root, launchedAt) {
  const launchedAtMs = Math.floor(launchedAt);
  // Windows retains creator PIDs after exit. Filter the WMI snapshot, walk descendants bottom-up,
  // pin each native handle via get_Handle() before checking get_StartTime() truncated to CIM's
  // 1us resolution against CreationDate, kill and wait, and re-snapshot while verified handles
  // stay pinned so late children are caught too.
  return [
    "$ErrorActionPreference = 'Stop'",
    `[int]$rootPid = ${ root }`,
    `[long]$launchedAtTicks = [DateTimeOffset]::FromUnixTimeMilliseconds(${ launchedAtMs }).UtcTicks`,
    "$seen = New-Object 'System.Collections.Generic.HashSet[string]'",
    '$killed = New-Object System.Collections.ArrayList',
    '$nextParents = @{}',
    '$firstError = $null',
    '$initialPass = $true',
    'function Collect-Targets([int]$parentId, [long]$parentCreatedTicks, [bool]$isRoot) {',
    '  if (-not $children.ContainsKey($parentId)) { return }',
    '  foreach ($entry in $children[$parentId]) {',
    '    if ($passVisited.Contains($entry.Id)) { continue }',
    '    if ($entry.CreatedTicks -lt $parentCreatedTicks) { continue }',
    '    if ($isRoot -and $entry.CreatedTicks -ge $rootReplacementTicks) { continue }',
    '    [void]$passVisited.Add($entry.Id)',
    '    Collect-Targets $entry.Id $entry.CreatedTicks $false',
    "    $key = $entry.Id.ToString() + ':' + $entry.CreatedTicks.ToString()",
    '    if ($seen.Add($key)) { [void]$targets.Add($entry) }',
    '  }',
    '}',
    'try {',
    '  while ($true) {',
    '    $children = @{}',
    '    [long]$rootReplacementTicks = [long]::MaxValue',
    '    foreach ($row in @(Get-CimInstance Win32_Process)) {',
    '      if ($null -eq $row -or $null -eq $row.CreationDate -or -not $row.ProcessId) { continue }',
    '      [int]$procId = [int]$row.ProcessId',
    '      [long]$createdTicks = $row.CreationDate.ToUniversalTime().Ticks',
    '      if ($createdTicks -lt $launchedAtTicks) { continue }',
    '      if ($initialPass -and $procId -eq $rootPid) {',
    '        if ($createdTicks -lt $rootReplacementTicks) { $rootReplacementTicks = $createdTicks }',
    '        continue',
    '      }',
    '      if ($procId -eq $PID) {',
    '        if ($initialPass -and ($createdTicks + 1) -lt $rootReplacementTicks) { $rootReplacementTicks = $createdTicks + 1 }',
    '        continue',
    '      }',
    '      [int]$parentId = [int]$row.ParentProcessId',
    '      if (-not $children.ContainsKey($parentId)) {',
    '        $children[$parentId] = New-Object System.Collections.ArrayList',
    '      }',
    '      [void]$children[$parentId].Add([pscustomobject]@{ Id = $procId; CreatedTicks = $createdTicks })',
    '    }',
    "    $passVisited = New-Object 'System.Collections.Generic.HashSet[int]'",
    '    $targets = New-Object System.Collections.ArrayList',
    '    if ($initialPass) {',
    '      [void]$passVisited.Add($rootPid)',
    '      Collect-Targets $rootPid $launchedAtTicks $true',
    '      $initialPass = $false',
    '    } else {',
    '      foreach ($parentId in @($nextParents.Keys)) {',
    '        [void]$passVisited.Add($parentId)',
    '      }',
    '      foreach ($parentId in @($nextParents.Keys)) {',
    '        Collect-Targets $parentId $nextParents[$parentId] $false',
    '      }',
    '      $nextParents.Clear()',
    '    }',
    '    if ($targets.Count -eq 0) { break }',
    '    $waitList = New-Object System.Collections.ArrayList',
    '    foreach ($entry in $targets) {',
    '      $proc = $null',
    '      $kept = $false',
    '      try {',
    '        $proc = [System.Diagnostics.Process]::GetProcessById($entry.Id)',
    '        $null = $proc.get_Handle()',
    '        [long]$startTicks = $proc.get_StartTime().ToUniversalTime().Ticks',
    '        if (($startTicks - ($startTicks % 10)) -ne $entry.CreatedTicks) { continue }',
    '        [void]$killed.Add($proc)',
    '        $kept = $true',
    '        $nextParents[$entry.Id] = $entry.CreatedTicks',
    '        $proc.Kill()',
    '        [void]$waitList.Add($proc)',
    '      } catch [System.ArgumentException] {',
    '        continue',
    '      } catch [System.InvalidOperationException] {',
    '        continue',
    '      } catch [System.ComponentModel.Win32Exception] {',
    '        $err = $_',
    '        $exited = $false',
    '        if ($null -ne $proc) {',
    '          try { $exited = $proc.get_HasExited() -or $proc.WaitForExit(100) } catch { $exited = $false }',
    '        }',
    '        if ($exited) { continue }',
    '        try {',
    "          $live = @(Get-CimInstance Win32_Process -Filter ('ProcessId = ' + $entry.Id))",
    '        } catch {',
    '          if ($null -eq $firstError) { $firstError = $_ }',
    '          continue',
    '        }',
    '        if ($live.Count -eq 0 -or $null -eq $live[0].CreationDate) { continue }',
    '        [long]$liveTicks = $live[0].CreationDate.ToUniversalTime().Ticks',
    '        if ($liveTicks -ne $entry.CreatedTicks) { continue }',
    '        if ($null -eq $firstError) { $firstError = $err }',
    '      } finally {',
    '        if ($null -ne $proc -and -not $kept) { $proc.Dispose() }',
    '      }',
    '    }',
    '    foreach ($proc in $waitList) {',
    '      try { $proc.WaitForExit() } catch [System.InvalidOperationException] {}',
    '    }',
    '    if ($nextParents.Count -eq 0) { break }',
    '  }',
    '} catch {',
    '  if ($null -eq $firstError) { $firstError = $_ }',
    '} finally {',
    '  foreach ($proc in $killed) { $proc.Dispose() }',
    '}',
    'if ($null -ne $firstError) { throw $firstError }',
  ].join('\n');
}

async function stopWindowsProcesses(root, launchedAt, running) {
  // Bound the entire Windows lookup and termination sequence before the caller's watchdog.
  const options = { windowsHide: true, signal: AbortSignal.timeout(CHILD_STOP_TIMEOUT_MS - 5_000), killSignal: 'SIGKILL' };
  if (running && await stopWindowsTree(root, options)) return;
  const script = buildWindowsCleanupScript(root, launchedAt);
  await execFileAsync('powershell.exe', [
    '-NoProfile',
    '-NonInteractive',
    '-EncodedCommand',
    Buffer.from(script, 'utf16le').toString('base64'),
  ], options);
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
