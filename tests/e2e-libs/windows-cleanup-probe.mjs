import { deepEqual, doesNotMatch, match, rejects, strictEqual } from 'node:assert/strict';
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { setTimeout as delay } from 'node:timers/promises';
import { promisify } from 'node:util';

const realWindows = process.platform === 'win32';
const helpers = [];
const calls = [];
const killCalls = [];
const timeouts = [];
let mode = 'stall';
const originalExecFile = childProcess.execFile;
const originalExecFileAsync = promisify(originalExecFile);
const originalTimeout = AbortSignal.timeout;
const originalKill = process.kill;
AbortSignal.timeout = ms => {
  timeouts.push(ms);
  return originalTimeout.call(AbortSignal, 200);
};
childProcess.execFile = (file, args, options, done) => {
  strictEqual(options.windowsHide, true, `${ file } must hide its window`);
  strictEqual(options.killSignal, 'SIGKILL', `${ file } must escalate with SIGKILL`);
  strictEqual(options.signal instanceof AbortSignal, true, `${ file } must have a cleanup deadline`);
  calls.push({ file, args, signal: options.signal });
  if (mode === 'stall') {
    // Keep a real command and its pipes open until execFile aborts it.
    const child = originalExecFile(process.execPath, ['-e', 'setTimeout(() => {}, 5000);'], options, done);
    // Wait for close even though execFile reports the abort as an error first.
    const closed = new Promise(resolve => child.once('close', (...status) => resolve(status)));
    helpers.push({ child, closed });
    return child;
  }
  if (mode === 'fail-taskkill' && file === 'taskkill.exe') {
    queueMicrotask(() => done(new Error('taskkill failed')));
    return {};
  }
  if (mode === 'fail-powershell' && file === 'powershell.exe') {
    queueMicrotask(() => done(new Error('powershell failed')));
    return {};
  }
  queueMicrotask(() => done(null, '', ''));
  return {};
};
syncBuiltinESMExports();
Object.defineProperty(process, 'platform', { value: 'win32' });
const { CHILD_STOP_TIMEOUT_MS, waitWithin } = await import('./deadline.mjs');
const { stopProcessTree } = await import('./process-tree.mjs');
const expectedBudget = CHILD_STOP_TIMEOUT_MS - 5_000;
try {
  // Force ESRCH during abort so removing the options.signal.aborted guard falls through to powershell.exe.
  process.kill = (...args) => {
    killCalls.push(args);
    throw Object.assign(new Error('no such process'), { code: 'ESRCH' });
  };
  await Promise.all([true, false].map(running => rejects(stopProcessTree(process.pid, Date.now(), running), { code: 'ABORT_ERR' })));
  deepEqual(timeouts, [expectedBudget, expectedBudget]);
  deepEqual(calls.map(entry => entry.file), ['taskkill.exe', 'powershell.exe']);
  deepEqual(killCalls, [], 'aborted taskkill must not probe process.kill');
  strictEqual(helpers.length, 2);
  for (const { closed } of helpers) {
    const [code, signal] = await closed;
    strictEqual(code === 0 && signal === null, false, 'the stalled command must be terminated');
  }

  // Live root fast path: taskkill.exe succeeds and never starts PowerShell.
  calls.length = 0;
  killCalls.length = 0;
  mode = 'ok';
  await stopProcessTree(4242, 1700000000123.9, true);
  deepEqual(calls.map(({ file, args }) => ({ file, args })), [{ file: 'taskkill.exe', args: ['/pid', '4242', '/t', '/f'] }]);
  deepEqual(killCalls, [], 'successful taskkill must not probe process.kill');

  // Live root exits before taskkill (ESRCH): falls back to one handle-verified PowerShell run sharing the same signal.
  calls.length = 0;
  killCalls.length = 0;
  const timeoutsBeforeFallback = timeouts.length;
  mode = 'fail-taskkill';
  await stopProcessTree(4242, 1700000000123.9, true);
  strictEqual(timeouts.length - timeoutsBeforeFallback, 1, 'fallback must reuse one timeout budget');
  deepEqual(calls.map(entry => entry.file), ['taskkill.exe', 'powershell.exe']);
  deepEqual(killCalls, [[4242, 0]], 'taskkill failure must probe liveness with signal 0');
  strictEqual(calls[0].signal, calls[1].signal, 'taskkill and powershell fallback must share one AbortSignal');
  const psArgs = calls[1].args;
  deepEqual(psArgs.slice(0, 3), ['-NoProfile', '-NonInteractive', '-EncodedCommand']);
  const script = Buffer.from(psArgs[3], 'base64').toString('utf16le');
  match(script, /= 4242\b/);
  match(script, /FromUnixTimeMilliseconds\(1700000000123\)/);
  doesNotMatch(script, /taskkill/i);
  const handleIndex = script.indexOf('.get_Handle()');
  const startIndex = script.indexOf('.get_StartTime()');
  const killIndex = script.indexOf('.Kill()');
  strictEqual(handleIndex > 0 && handleIndex < startIndex && startIndex < killIndex, true, 'must pin handle before StartTime check and Kill');

  // Non-ESRCH taskkill error on a live process must propagate without calling PowerShell.
  calls.length = 0;
  killCalls.length = 0;
  process.kill = (...args) => {
    killCalls.push(args);
    return true;
  };
  await rejects(stopProcessTree(4242, 1700000000123, true), /taskkill failed/);
  deepEqual(calls.map(entry => entry.file), ['taskkill.exe']);
  deepEqual(killCalls, [[4242, 0]]);
  calls.length = 0;
  killCalls.length = 0;
  process.kill = (...args) => {
    killCalls.push(args);
    throw Object.assign(new Error('denied'), { code: 'EPERM' });
  };
  await rejects(stopProcessTree(4242, 1700000000123, true), /taskkill failed/);
  deepEqual(calls.map(entry => entry.file), ['taskkill.exe']);
  deepEqual(killCalls, [[4242, 0]]);

  // Already-exited root skips taskkill and invokes PowerShell directly once; PowerShell errors propagate.
  calls.length = 0;
  killCalls.length = 0;
  mode = 'ok';
  await stopProcessTree(4242, 1700000000123, false);
  deepEqual(calls.map(entry => entry.file), ['powershell.exe']);
  deepEqual(killCalls, []);
  calls.length = 0;
  mode = 'fail-powershell';
  await rejects(stopProcessTree(4242, 1700000000123, false), /powershell failed/);
  deepEqual(calls.map(entry => entry.file), ['powershell.exe']);
  deepEqual(killCalls, []);

  // On real Windows, execute the generated script under PowerShell 5.1 with controlled CIM rows
  // against live helper processes to prove every filter rule, 1us identity check, bottom-up order, and re-check.
  if (realWindows) {
    const decoys = [];
    function spawnSleeper() {
      const child = childProcess.spawn(process.execPath, ['-e', 'setTimeout(() => {}, 75000);'], { stdio: 'ignore' });
      const closed = new Promise(resolve => child.once('close', (...status) => resolve(status)));
      decoys.push({ child, closed });
      return { child, closed };
    }
    try {
      // Space launches so each real CreationDate sits cleanly on its intended side of every boundary,
      // so only each process's own filter rule (not StartTime mismatch) spares the three filtered decoys.
      const olderThanLaunch = spawnSleeper();
      await delay(25);
      const olderThanParent = spawnSleeper();
      await delay(25);
      const reused = spawnSleeper();
      await delay(25);
      const victim = spawnSleeper();
      const afterRootReplace = spawnSleeper();
      await delay(25);
      // Spawn victimLeaf and lateChild after afterRootReplace (= rootReplacedTicks) so both Pass 1 and Pass 2
      // grandchildren prove the root-replacement ceiling applies only to direct children of the root PID.
      const victimLeaf = spawnSleeper();
      const lateChild = spawnSleeper();
      const allProcs = [olderThanLaunch, olderThanParent, reused, victim, victimLeaf, afterRootReplace, lateChild];
      const fakeRootPid = Math.max(...allProcs.map(entry => entry.child.pid), process.pid) + 4;
      const probePids = allProcs.map(entry => entry.child.pid).join(',');
      const { stdout: timesOut } = await originalExecFileAsync('powershell.exe', [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        `Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -in @(${ probePids }) } | ForEach-Object { '{0} {1}' -f $_.ProcessId, $_.CreationDate.ToUniversalTime().Ticks }`,
      ], { windowsHide: true, timeout: 15_000 });
      const ticksByPid = new Map(timesOut.trim().split(/\r?\n/u).map(line => {
        const [id, ticks] = line.trim().split(/\s+/u, 2);
        return [Number(id), BigInt(ticks)];
      }));
      strictEqual(ticksByPid.size, allProcs.length, 'all probe processes must appear in Win32_Process');
      const olderLaunchTicks = ticksByPid.get(olderThanLaunch.child.pid);
      const olderParentTicks = ticksByPid.get(olderThanParent.child.pid);
      const reusedTrueTicks = ticksByPid.get(reused.child.pid);
      const victimTrueTicks = ticksByPid.get(victim.child.pid);
      const victimLeafTrueTicks = ticksByPid.get(victimLeaf.child.pid);
      const afterReplaceTicks = ticksByPid.get(afterRootReplace.child.pid);
      const lateTrueTicks = ticksByPid.get(lateChild.child.pid);
      const EPOCH_TICKS = 621355968000000000n;
      const launchedAtMs = Number(((olderLaunchTicks + olderParentTicks) / 2n - EPOCH_TICKS) / 10_000n);
      // Shift reused by +1us (+10 ticks): catches reverting exact 1us truncation back to a 10-tick or 1ms tolerance.
      const reusedFakeTicks = reusedTrueTicks + 10n;
      // Equal to afterReplaceTicks so deleting the $rootPid branch (falling back to $PID's +1 tick bound) kills afterRootReplace.
      const rootReplacedTicks = afterReplaceTicks;
      calls.length = 0;
      mode = 'ok';
      await stopProcessTree(fakeRootPid, launchedAtMs, false);
      const realScript = Buffer.from(calls[0].args[3], 'base64').toString('utf16le');
      // Bind rootPid to $PID so Pass 1 also proves $PID reusing rootPid still sets $rootReplacementTicks,
      // and log each PID right before Kill() to prove leaf-before-parent order.
      const rootBoundScript = realScript.replace(new RegExp(`= ${ fakeRootPid }\\b`, 'u'), () => '= $PID');
      strictEqual(rootBoundScript === realScript, false, 'cleanup script must bind root PID');
      const instrumentedScript = rootBoundScript.replaceAll(
        /(?<procVar>\$\w+)\.Kill\(\)/gu,
        (_, procVar) => `Write-Output ('KILLED ' + ${ procVar }.get_Id()); ${ procVar }.Kill()`,
      );
      strictEqual(instrumentedScript === rootBoundScript, false, 'cleanup script must invoke Kill()');
      function mkRow(parent, id, ticks) {
        return `[pscustomobject]@{ ParentProcessId = [uint32]${ parent }; ProcessId = [uint32]${ id
        }; CreationDate = (New-Object DateTime([long]${ ticks }, [DateTimeKind]::Utc)).ToLocalTime() }`;
      }
      const pass1Rows = [
        mkRow('$PID', olderThanLaunch.child.pid, olderLaunchTicks),
        mkRow('$PID', reused.child.pid, reusedFakeTicks),
        mkRow(reused.child.pid, olderThanParent.child.pid, olderParentTicks),
        mkRow(reused.child.pid, victim.child.pid, victimTrueTicks),
        mkRow(victim.child.pid, victimLeaf.child.pid, victimLeafTrueTicks),
        // Same PID as lateChild with a stale CreationDate in Pass 1: proves Pass 2 keys $seen by (Id, CreatedTicks).
        mkRow(reused.child.pid, lateChild.child.pid, lateTrueTicks - 5_000n),
        mkRow(1, '$PID', rootReplacedTicks),
        mkRow('$PID', afterRootReplace.child.pid, afterReplaceTicks),
      ].join(', ');
      const pass2Rows = [
        mkRow(victim.child.pid, lateChild.child.pid, lateTrueTicks),
        // Self row with real CreationDate in Pass 2: proves $procId -eq $PID still skips self-termination.
        `[pscustomobject]@{ ParentProcessId = [uint32]${ victim.child.pid }; ProcessId = [uint32]$PID; CreationDate = $script:selfCreation }`,
      ].join(', ');
      const shim = [
        '$script:cimPass = 0',
        "$script:selfCreation = (CimCmdlets\\Get-CimInstance Win32_Process -Filter ('ProcessId = ' + $PID)).CreationDate",
        "if ($null -eq $script:selfCreation) { throw 'missing self CreationDate' }",
        'function Get-CimInstance {',
        '  param([string]$ClassName, [string]$Filter)',
        '  if ($Filter) { return CimCmdlets\\Get-CimInstance @PSBoundParameters }',
        '  $script:cimPass++',
        `  if ($script:cimPass -eq 1) { return @(${ pass1Rows }) }`,
        `  if ($script:cimPass -eq 2) { return @(${ pass2Rows }) }`,
        '  return @()',
        '}',
      ].join('\n');
      const { stdout: killOut } = await originalExecFileAsync('powershell.exe', [
        '-NoProfile',
        '-NonInteractive',
        '-EncodedCommand',
        Buffer.from(`${ shim }\n${ instrumentedScript }`, 'utf16le').toString('base64'),
      ], { windowsHide: true, timeout: 15_000 });
      const killedOrder = killOut.trim() ? killOut.trim().split(/\r?\n/u).map(line => line.trim()) : [];
      deepEqual(killedOrder, [
        `KILLED ${ victimLeaf.child.pid }`,
        `KILLED ${ victim.child.pid }`,
        `KILLED ${ lateChild.child.pid }`,
      ], 'cleanup must kill leaf before parent and catch late child in pass 2');
      const killedClosed = await waitWithin(Promise.all([victim.closed, victimLeaf.closed, lateChild.closed]), 5_000);
      strictEqual(killedClosed !== null, true, 'victim, leaf and late child must exit after cleanup');
      for (const [code, signal] of killedClosed) {
        strictEqual(code === 0 && signal === null, false, 'killed target must terminate abnormally');
      }
      for (const [label, entry] of [
        ['olderThanLaunch', olderThanLaunch],
        ['olderThanParent', olderThanParent],
        ['afterRootReplace', afterRootReplace],
        ['reused', reused],
      ]) {
        strictEqual(entry.child.kill(0), true, `${ label } must survive cleanup`);
      }

      // Verify Pass 1 target error preservation when Pass 2 throws, sibling kill continuation,
      // and the Pass 1 $PID creation-time bound (+1 tick for same-tick safety) without any root row.
      const errorRootPid = reused.child.pid;
      const launchedAtMs2 = Number((olderLaunchTicks - EPOCH_TICKS) / 10_000n) - 1_000;
      calls.length = 0;
      mode = 'ok';
      await stopProcessTree(errorRootPid, launchedAtMs2, false);
      const errorCaseScript = Buffer.from(calls[0].args[3], 'base64').toString('utf16le');
      const injectedErrorScript = errorCaseScript.replaceAll(
        /(?<procVar>\$\w+)\.Kill\(\)/gu,
        (_, procVar) => `if (${ procVar }.get_Id() -eq ${ olderThanLaunch.child.pid
        }) { throw [System.ComponentModel.Win32Exception]::new(5, 'first-target-error') }; ${
          procVar }.Kill()`,
      );
      strictEqual(injectedErrorScript === errorCaseScript, false, 'error probe must instrument Kill()');
      const errorPass1Rows = [
        mkRow(errorRootPid, olderThanLaunch.child.pid, olderLaunchTicks),
        // Same CreationDate as $PID: proves $PID bound uses ($createdTicks + 1) so same-tick children still die.
        mkRow(errorRootPid, olderThanParent.child.pid, olderParentTicks),
        mkRow(1, '$PID', olderParentTicks),
        // Created strictly after $PID with no root-replacement row: must survive via $PID bound.
        mkRow(errorRootPid, afterRootReplace.child.pid, afterReplaceTicks),
      ].join(', ');
      const errorShim = [
        '$script:cimPass = 0',
        'function Get-CimInstance {',
        '  param([string]$ClassName, [string]$Filter)',
        '  if ($Filter) { return CimCmdlets\\Get-CimInstance @PSBoundParameters }',
        '  $script:cimPass++',
        `  if ($script:cimPass -eq 1) { return @(${ errorPass1Rows }) }`,
        "  [Console]::Out.WriteLine('SECOND_PASS_REACHED')",
        "  throw 'second-pass-error'",
        '}',
      ].join('\n');
      let errorCaseFailure;
      try {
        await originalExecFileAsync('powershell.exe', [
          '-NoProfile',
          '-NonInteractive',
          '-EncodedCommand',
          Buffer.from(`${ errorShim }\n${ injectedErrorScript }`, 'utf16le').toString('base64'),
        ], { windowsHide: true, timeout: 15_000 });
      } catch (error) {
        errorCaseFailure = error;
      }
      strictEqual(Boolean(errorCaseFailure), true, 'error probe must reject when a live target fails to terminate');
      match(errorCaseFailure.stdout || '', /SECOND_PASS_REACHED/, 'cleanup must still enter pass 2 after a pass 1 target error');
      const failureText = `${ errorCaseFailure.stderr || '' }\n${ errorCaseFailure.message || '' }`;
      match(failureText, /first-target-error/, 'Pass 1 target error must be preserved over Pass 2 snapshot error');
      doesNotMatch(failureText, /second-pass-error/, 'Pass 2 snapshot error must not replace Pass 1 target error');
      const siblingClosed = await waitWithin(olderThanParent.closed, 5_000);
      strictEqual(siblingClosed !== null, true, 'sibling target must still be killed after an earlier target fails');
      strictEqual(siblingClosed[0] === 0 && siblingClosed[1] === null, false, 'killed sibling must terminate abnormally');
      strictEqual(olderThanLaunch.child.kill(0), true, 'failed target must stay alive');
      strictEqual(afterRootReplace.child.kill(0), true, 'direct child created after powershell startup must survive without a visible root row');
    } finally {
      for (const { child, closed } of decoys) {
        if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
        await closed;
      }
    }
  }
} finally {
  process.kill = originalKill;
  AbortSignal.timeout = originalTimeout;
  for (const { child, closed } of helpers) {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    await closed;
  }
}
