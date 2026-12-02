// Exercise the shard protocol through a real fork, including diagnostics that look like reports.
import { rejects } from 'node:assert/strict';
import childProcess from 'node:child_process';
import { EventEmitter, once } from 'node:events';
import { syncBuiltinESMExports } from 'node:module';
import { createServer } from 'node:net';
import { PassThrough } from 'node:stream';
import { runShards } from './fixture-shards.mjs';
import { createChecker } from '../polyfill-provider/harness.mjs';
import { createTestDirectory, removeTestDirectory } from '../transpiler-differential/temporary-directory.mjs';
import { fileURLToPath } from 'node:url';

const { check, checkTruthy, finish } = createChecker('fixture-shard-protocol');
const CHILD = fileURLToPath(new URL('./fixture-shard-protocol-child.mjs', import.meta.url));
const earlyExitCause = /produced no result \((?:code 2, signal null|IPC disconnected before exit)\)/u;
const earlyExitFailure = new RegExp(`shard 0/2 ${ earlyExitCause.source }`, 'u');

const dir = await createTestDirectory('fixture-shard-protocol-');
const output = [];
let totals;
try {
  totals = await runShards({
    script: CHILD,
    shards: 2,
    extraEnv: { SHARD_PROTOCOL_ORDER: path.join(dir, 'ready'), FIXTURE_SHARD: 'bad', FORCE_COLOR: '0' },
    print: line => output.push(line),
  });
  const fixture = 'entry-global/import-es-chrome-135-v4.0';
  const root = path.join(import.meta.dirname, '../transpiler-fixtures');
  for (const shard of ['1/1', '0/0', 'bad', '0/9007199254740992']) {
    const result = await $({
      cwd: import.meta.dirname,
      env: { ...process.env, FIXTURE_SHARD: shard, FIXTURE_SUBTREE: fixture },
      quiet: true,
      nothrow: true,
    })`zx index.mjs`;
    check(`invalid shard ${ shard } fails the command`, result.exitCode, 1);
    checkTruthy(`names the invalid shard ${ shard }`, result.stderr.includes(`invalid FIXTURE_SHARD '${ shard }'`));
  }
  await fs.copy(path.join(root, fixture), dir);
  await fs.writeFile(path.join(dir, 'output.mjs'), 'export default 123456;');
  const manual = await $({
    cwd: import.meta.dirname,
    env: { ...process.env, FIXTURE_SHARD: '0/1', FIXTURE_SUBTREE: path.relative(root, dir), OVERWRITE: '' },
    quiet: true,
    nothrow: true,
  })`zx index.mjs`;
  check('standalone shard reports its failed fixture', JSON.parse(manual.stdout.trimEnd().split('\n').at(-1)).failed, 1);
  check('standalone shard fails the command', manual.exitCode, 1);
} finally {
  await removeTestDirectory(dir);
}
check('replays both shard logs in order with complete UTF-8 characters', output.join('\n'), [0, 1].map(index => `[fixture-shard-protocol] shard ${ index }: @@FIXTURE-SHARD@@{ordinary output}@@🌍`).join('\n'));

check('numbers add up across shards', totals.passed, 3);
check('arrays concatenate rather than summing', totals.rows.length, 2);
check('and arrive in shard order', totals.rows.map(row => row.shard).join(','), '0,1');
checkTruthy('the child receives no Node arguments', totals.rows.every(row => row.execArgv.length === 0));
checkTruthy('the parent overrides the conflicting color setting', totals.rows.every(row => row.forceColor === '1'));
checkTruthy('a payload naming a package survives transport', totals.rows.every(row => row.error.includes('@rollup/plugin-babel')));
checkTruthy('so does one carrying `@@`', totals.rows.every(row => row.error.includes('@@ inside')));
checkTruthy('Unicode line separators survive transport', totals.rows.every(row => row.error.includes('\u2028\u2029')));

for (const [flag, pattern, shards = 2] of [
  ['BAD', /invalid value for shard key `passed`/u],
  ['MIXED', /incompatible values for shard key `passed`/u],
  ['REVERSE', /shards 0 and 1\/2: incompatible values for shard key `passed`/u],
  ['NULL', /shard 0\/2 must report exactly one result object/u],
  ['STRING', /shard 0\/2 must report exactly one result object/u],
  ['EARLY_EXIT', earlyExitCause],
  ['ARRAY', /must report exactly one result object/u],
  ['DUPLICATE', /must report exactly one result object/u],
  ['SILENT', /shard [01]\/2 produced no result \((?:code 0, signal null|IPC disconnected before exit)\)/u],
  ['FATAL', /failed after reporting.*code 2/u],
  ['FRACTIONAL_COUNT', /expected a positive integer shard count, got 2\.5/u, 2.5],
  ['ZERO_COUNT', /expected a positive integer shard count, got 0/u, 0],
]) {
  let failure;
  const logs = [];
  try {
    await runShards({ script: CHILD, shards, extraEnv: { [`SHARD_PROTOCOL_${ flag }`]: '1' }, print: line => logs.push(line) });
  } catch (error) {
    failure = error;
  }
  const diagnostic = failure?.message ?? 'command succeeded';
  checkTruthy(`rejects ${ flag.toLowerCase() } reports (got ${ diagnostic })`, pattern.test(diagnostic));
  if (flag === 'MIXED') check('prints both reporting shards on a type mismatch', logs.length, shards);
}

const originalFork = childProcess.fork;
// Pin the exit status when it is observable, independent of IPC teardown on the host.
try {
  childProcess.fork = (file, args, options) => {
    if (options?.env?.SHARD_PROTOCOL_SYNTHETIC_EXIT !== '1') return originalFork(file, args, options);
    // eslint-disable-next-line unicorn/prefer-event-target -- ChildProcess uses EventEmitter
    const shard = Object.assign(new EventEmitter(), {
      stdout: new PassThrough(),
      connected: false,
      exitCode: 2,
      signalCode: null,
    });
    setImmediate(() => {
      shard.emit('exit', 2, null);
      shard.stdout.end();
      shard.emit('close');
    });
    return shard;
  };
  syncBuiltinESMExports();
  // Other fixture tests run in the same process and can start a shard while the mock is active.
  const [, concurrent] = await Promise.all([
    rejects(runShards({
      script: CHILD,
      shards: 1,
      extraEnv: { SHARD_PROTOCOL_SYNTHETIC_EXIT: '1' },
      print: () => { /* The rejection is the verdict. */ },
    }), { message: 'fixture shard 0/1 produced no result (code 2, signal null)' }),
    runShards({ script: CHILD, shards: 1, print: () => { /* Ignore the control child's output. */ } }),
  ]);
  check('concurrent real fork reports normally while the mock is active', concurrent.passed, 1);
} finally {
  childProcess.fork = originalFork;
  syncBuiltinESMExports();
}
// Pin IPC/close ordering when exit arrives while the channel is still connected.
const syntheticPid = 2_000_000_000;
const killedGroups = [];
const originalKill = process.kill;
try {
  if (process.platform !== 'win32') {
    process.kill = (pid, signal) => {
      if (pid === -syntheticPid) {
        killedGroups.push([pid, signal]);
        return true;
      }
      return originalKill.call(process, pid, signal);
    };
  }
  childProcess.fork = (file, args, options) => {
    const mode = options?.env?.SHARD_PROTOCOL_IPC_ORDER;
    if (!mode) return originalFork(file, args, options);
    // eslint-disable-next-line unicorn/prefer-event-target -- ChildProcess uses EventEmitter
    const shard = Object.assign(new EventEmitter(), {
      pid: mode === 'silent-close-before-disconnect' && process.platform !== 'win32' ? syntheticPid : undefined,
      stdout: new PassThrough(),
      connected: true,
      exitCode: null,
      signalCode: null,
    });
    setImmediate(() => {
      shard.exitCode = mode === 'silent-close-before-disconnect' ? 0 : 2;
      shard.emit('exit', shard.exitCode, null);
      if (mode === 'report-after-nonzero-exit') shard.emit('message', { passed: 1 });
      else if (mode === 'bad-report-after-nonzero-exit') shard.emit('message', { passed: 'bad' });
      shard.connected = false;
      shard.stdout.end();
      shard.emit('close');
      queueMicrotask(() => shard.emit('disconnect'));
    });
    return shard;
  };
  syncBuiltinESMExports();
  await rejects(runShards({
    script: CHILD,
    shards: 1,
    extraEnv: { SHARD_PROTOCOL_IPC_ORDER: 'silent-close-before-disconnect' },
    print: () => { /* The rejection is the verdict. */ },
  }), { message: 'fixture shard 0/1 produced no result (code 0, signal null)' });
  if (process.platform !== 'win32') {
    check('close invokes stopShard before removing a silently exited shard from active', killedGroups.map(entry => entry.join(':')).join(','), `${ -syntheticPid }:SIGKILL`);
  }
  await rejects(runShards({
    script: CHILD,
    shards: 1,
    extraEnv: { SHARD_PROTOCOL_IPC_ORDER: 'report-after-nonzero-exit' },
    print: () => { /* The rejection is the verdict. */ },
  }), { message: 'fixture shard 0/1 failed after reporting (code 2, signal null)' });
  await rejects(runShards({
    script: CHILD,
    shards: 1,
    extraEnv: { SHARD_PROTOCOL_IPC_ORDER: 'bad-report-after-nonzero-exit' },
    print: () => { /* The rejection is the verdict. */ },
  }), /fixture shard 0\/1: invalid value for shard key `passed`/u);
} finally {
  process.kill = originalKill;
  childProcess.fork = originalFork;
  syncBuiltinESMExports();
}
// Force one real spawn to fail while its peer finishes and writes diagnostics.
const spawnArguments = [];
let spawnError;
try {
  childProcess.fork = (file, args, options) => {
    if (options?.env?.SHARD_PROTOCOL_SPAWN_FAILURE !== '1') return originalFork(file, args, options);
    spawnArguments.push(options.execArgv);
    if (options.env.FIXTURE_SHARD === '1/2') options.execPath = `${ process.execPath }.missing-for-shard-probe`;
    return originalFork(file, args, options);
  };
  syncBuiltinESMExports();
  await runShards({
    script: CHILD,
    shards: 2,
    extraEnv: { SHARD_PROTOCOL_SPAWN_FAILURE: '1' },
    print: () => { /* No diagnostics are expected from the failed spawn. */ },
  });
} catch (error) {
  spawnError = error;
} finally {
  childProcess.fork = originalFork;
  syncBuiltinESMExports();
}
checkTruthy('the fork explicitly clears inherited Node arguments', spawnArguments.length === 2 && spawnArguments.every(args => Array.isArray(args) && args.length === 0));
check('preserves spawn error code', spawnError?.cause?.code, 'ENOENT');
checkTruthy('names the failed shard', spawnError?.message.includes('shard 1/2 process error'));
const hungOutput = [];
await rejects(runShards({
  script: CHILD,
  shards: 1,
  extraEnv: { SHARD_PROTOCOL_HANG: '1' },
  timeout: 5000,
  print: line => hungOutput.push(line),
}), /fixture shards did not finish within 5000ms/u);
checkTruthy('prints diagnostics from a timed-out shard', hungOutput.some(line => line.includes('shard 0:')));
await rejects(runShards({
  script: CHILD,
  shards: 1,
  extraEnv: { SHARD_PROTOCOL_DISCONNECT: '1' },
  timeout: 10_000,
  print: () => { /* The rejection is the verdict. */ },
}), { message: 'fixture shard 0/1 produced no result (IPC disconnected before exit)' });
const pipeDir = await createTestDirectory('fixture-shard-pipe-');
const peerExited = path.join(pipeDir, 'peer-exited');
const pipeOutput = [];
let peer;
let releaseError;
function releaseAfterExit() {
  // The failing shard's pipe stays open until runShards stops its peer.
  try {
    // eslint-disable-next-line node/no-sync -- finish the marker write before cleanup can remove it
    fs.writeFileSync(peerExited, '');
  } catch (error) {
    releaseError = error;
  }
}
try {
  childProcess.fork = (file, args, options) => {
    const shard = originalFork(file, args, options);
    if (options?.env?.SHARD_PROTOCOL_HELD_PIPE === peerExited && options.env.FIXTURE_SHARD === '1/2') {
      peer = shard;
      peer.once('exit', releaseAfterExit);
    }
    return shard;
  };
  syncBuiltinESMExports();
  await rejects(runShards({
    script: CHILD,
    shards: 2,
    extraEnv: { SHARD_PROTOCOL_EARLY_EXIT: '1', SHARD_PROTOCOL_HELD_PIPE: peerExited },
    timeout: 60_000,
    print: line => pipeOutput.push(line),
  }), earlyExitFailure);
  if (releaseError) throw releaseError;
  checkTruthy('stops the peer before the failing shard closes stdout and drains its output', pipeOutput.some(line => line.endsWith('pipe drained')));
} finally {
  childProcess.fork = originalFork;
  syncBuiltinESMExports();
  peer?.removeListener('exit', releaseAfterExit);
  await removeTestDirectory(pipeDir);
}
const fastDir = await createTestDirectory('fixture-shard-fail-fast-');
const blockedMarker = path.join(fastDir, 'blocked-exercise');
let descendantSocket;
const server = createServer(socket => {
  descendantSocket = socket;
  socket.on('error', () => { /* Forced termination can reset the connection. */ });
});
try {
  childProcess.fork = (file, args, options) => {
    const shard = originalFork(file, args, options);
    if (options?.env?.SHARD_PROTOCOL_REPORT_BEFORE_EXIT === '1' && options.env.FIXTURE_SHARD === '0/2') {
      // Pin the ordering independently of how quickly the host delivers IPC.
      shard.once('message', () => { shard.send('received'); });
    }
    return shard;
  };
  syncBuiltinESMExports();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = String(server.address().port);
  const blocked = path.join(fastDir, 'blocked.mjs');
  await fs.writeFile(blocked, [
    'import { renameSync, writeFileSync } from "node:fs";',
    'import { createConnection } from "node:net";',
    'export async function hold(marker, port) {',
    '  createConnection(+port, "127.0.0.1", () => {',
    '    writeFileSync(marker + ".pid", String(process.pid));',
    '    renameSync(marker + ".pid", marker);',
    '    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 120000);',
    '  });',
    '  await new Promise(() => {});',
    '}',
  ].join('\n'));
  for (const [suffix, extraEnv, expected] of [
    ['exit', {}, earlyExitFailure],
    ['descendant', { SHARD_PROTOCOL_DESCENDANT: port }, earlyExitFailure],
    ['exited-root', { SHARD_PROTOCOL_DESCENDANT: port, SHARD_PROTOCOL_DESCENDANT_SHARD: '0' }, earlyExitFailure],
    ['reported-before-exit', {
      SHARD_PROTOCOL_DESCENDANT: port,
      SHARD_PROTOCOL_DESCENDANT_SHARD: '0',
      SHARD_PROTOCOL_REPORT_BEFORE_EXIT: '1',
    }, /shard 0\/2 failed after reporting \(code 2, signal null\)/u],
    ...process.platform === 'win32' ? [] : [[
      'blocked-exercise',
      {
        SHARD_PROTOCOL_DESCENDANT: port,
        SHARD_PROTOCOL_DESCENDANT_SHARD: '0',
        SHARD_PROTOCOL_BLOCKED_EXERCISE: blocked,
      },
      earlyExitFailure,
    ]],
    ['counter', { SHARD_PROTOCOL_BAD: '1' }, /shard 0\/2: invalid value for shard key `passed`/u],
    ['duplicate', { SHARD_PROTOCOL_BAD_MESSAGE: '1' }, /shard 0\/2 must report exactly one result object/u],
  ]) {
    const logs = [];
    await rejects(runShards({
      script: CHILD,
      shards: 2,
      extraEnv: { ...extraEnv, SHARD_PROTOCOL_FAIL_FAST: path.join(fastDir, suffix) },
      timeout: 10_000,
      print: line => logs.push(line),
    }), expected);
    check(`both logs survive ${ suffix }`, logs.length, 2);
    if (extraEnv.SHARD_PROTOCOL_DESCENDANT) {
      const marker = await fs.readFile(path.join(fastDir, suffix), 'utf8');
      checkTruthy(`the descendant started before ${ suffix } cancellation`, suffix === 'blocked-exercise' ? /^\d+$/u.test(marker) : marker === 'started');
      if (descendantSocket && !descendantSocket.closed) {
        try {
          await once(descendantSocket, 'close', { signal: AbortSignal.timeout(5000) });
        } catch (error) {
          throw new Error(`descendant survived ${ suffix } cancellation`, { cause: error });
        }
      }
      checkTruthy(`cancellation terminates the descendant after ${ suffix }`, descendantSocket?.closed);
      if (suffix === 'descendant') {
        checkTruthy('cancellation closes the pipe held by the descendant', logs.every(line => !line.includes('descendant finished')));
      }
      descendantSocket = undefined;
    }
    checkTruthy(`stops the still-running shard after ${ suffix }`, logs.every(line => !line.includes('slow shard finished')));
  }
  if (process.platform !== 'win32') {
    const holding = path.join(fastDir, 'holding.mjs');
    const socketProgram = 'require("node:net").createConnection(+process.env.SHARD_PROTOCOL_PORT, "127.0.0.1");';
    await fs.writeFile(holding, `import { spawn } from "node:child_process";
      spawn(process.execPath, ["-e", ${ JSON.stringify(socketProgram) }], { stdio: "ignore" });`);
    const coordinatorFile = path.join(fastDir, 'coordinator.mjs');
    const shardModule = JSON.stringify(new URL('./fixture-shards.mjs', import.meta.url).href);
    // Install the mock before process-tree.mjs captures execFile.
    await fs.writeFile(coordinatorFile, `import "zx/globals"; import childProcess from "node:child_process";
      import { appendFileSync } from "node:fs"; import { syncBuiltinESMExports } from "node:module";
      const marker = process.env.SHARD_PROTOCOL_STALLED_LOOKUP;
      if (marker) {
        const exec = childProcess.execFile;
        childProcess.execFile = (file, args, options, callback) => {
          if (file !== "ps") return exec(file, args, options, callback);
          appendFileSync(marker, "started ");
          options.signal.addEventListener("abort", () => {
            appendFileSync(marker, "aborted");
            callback(options.signal.reason);
          }, { once: true });
        };
        syncBuiltinESMExports();
      }
      const { runShards } = await import(${ shardModule });
      await runShards({ script: ${ JSON.stringify(holding) }, shards: 1 });`);
    const lookupMarker = path.join(fastDir, 'stalled-lookup');
    for (const [signal, stuckLookup] of [['SIGHUP'], ['SIGINT'], ['SIGTERM'], ['SIGINT', '1']]) {
      const label = stuckLookup ? `${ signal } with a stalled process lookup` : signal;
      const connection = once(server, 'connection', { signal: AbortSignal.timeout(15_000) });
      const coordinator = childProcess.spawn(process.execPath, [coordinatorFile], {
        detached: true,
        env: { ...process.env, SHARD_PROTOCOL_PORT: port, SHARD_PROTOCOL_STALLED_LOOKUP: stuckLookup ? lookupMarker : '' },
        stdio: ['ignore', 'ignore', 'inherit'],
      });
      try {
        const [socket] = await connection;
        const eventOptions = { signal: AbortSignal.timeout(30_000) };
        const cancelled = Promise.all([
          once(coordinator, 'exit', eventOptions),
          once(socket, 'close', eventOptions),
        ]);
        process.kill(-coordinator.pid, signal);
        const [[code, exitSignal]] = await cancelled;
        check(`the coordinator exits in response to ${ label }`, code === null ? exitSignal : code, signal);
        if (stuckLookup) {
          const lookup = await fs.pathExists(lookupMarker) ? await fs.readFile(lookupMarker, 'utf8') : '';
          check('the stalled process lookup starts and receives abort', lookup, 'started aborted');
        }
      } catch (error) {
        throw new Error(`shard cancellation did not finish after ${ label }`, { cause: error });
      } finally {
        if (coordinator.exitCode === null && coordinator.signalCode === null) coordinator.kill('SIGKILL');
        descendantSocket?.destroy();
        descendantSocket = undefined;
      }
    }
  }
} finally {
  childProcess.fork = originalFork;
  syncBuiltinESMExports();
  if (descendantSocket && !descendantSocket.closed && await fs.pathExists(blockedMarker)) {
    try {
      const pid = Number(await fs.readFile(blockedMarker, 'utf8'));
      if (pid > 0) process.kill(pid, 'SIGKILL');
    } catch (error) {
      if (error.code !== 'ESRCH') console.warn(`could not stop the blocked exercise: ${ error.message }`);
    }
  }
  descendantSocket?.destroy();
  server.close();
  await removeTestDirectory(fastDir);
}
finish();
