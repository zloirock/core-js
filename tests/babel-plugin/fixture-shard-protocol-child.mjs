// The child half of fixture-shard-protocol.mjs, forked by runShards.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { FIXTURE_SHARD, emitShardSummary } from './fixture-shards.mjs';
import { runWithDeadline } from '../e2e-libs/deadline.mjs';

const [index] = FIXTURE_SHARD.split('/', 1);

// Ordinary output deliberately resembles the old report format and lacks a trailing newline.
process.stdout.write(`[fixture-shard-protocol] shard ${ index }: @@FIXTURE-SHARD@@{ordinary output}@@`);

if (process.env.SHARD_PROTOCOL_ORDER) {
  // Shard 1 leaves the marker as it exits. Shard 0 finishes its own split write afterwards.
  const marker = process.env.SHARD_PROTOCOL_ORDER;
  if (index === '0') {
    const deadline = Date.now() + 30_000;
    while (!await fs.pathExists(marker)) {
      if (Date.now() >= deadline) throw new Error('shard 1 did not exit');
      await setTimeout(10);
    }
  } else process.once('exit', () => {
    // eslint-disable-next-line node/no-sync -- the exit handler cannot await a write
    fs.writeFileSync(marker, '');
  });
  const bytes = Buffer.from('🌍');
  process.stdout.write(bytes.subarray(0, 2));
  await setTimeout(30);
  process.stdout.write(bytes.subarray(2));
}

if (process.env.SHARD_PROTOCOL_HELD_PIPE) {
  if (index === '0') {
    // Launch the pipe holder through a short-lived helper so the holder keeps stdout open
    // without remaining a direct child of shard 0 when Windows cleanup walks shard 0's tree.
    const marker = process.env.SHARD_PROTOCOL_HELD_PIPE;
    const writerScript = [
      'import { existsSync } from "node:fs";',
      'import { dirname } from "node:path";',
      'import { setTimeout } from "node:timers/promises";',
      'const dir = dirname(process.argv[1]);',
      'const deadline = Date.now() + 120000;',
      'while (!existsSync(process.argv[1]) && existsSync(dir) && Date.now() < deadline) await setTimeout(20);',
      'if (existsSync(process.argv[1])) process.stdout.write("pipe drained");',
    ].join('\n');
    const launcherScript = [
      'import { spawn } from "node:child_process";',
      `spawn(process.execPath, ["--input-type=module", "-e", ${ JSON.stringify(writerScript) }, process.argv[1]], {`,
      '  detached: true,',
      '  stdio: ["ignore", "inherit", "ignore"],',
      '  windowsHide: true,',
      '}).unref();',
    ].join('\n');
    const launcher = spawn(process.execPath, ['--input-type=module', '-e', launcherScript, marker], {
      stdio: ['ignore', 'inherit', 'ignore'],
      windowsHide: true,
    });
    const [code, signal] = await once(launcher, 'exit');
    if (code !== 0) throw new Error(`pipe holder launcher exited unexpectedly (code ${ code }, signal ${ signal })`);
  } else {
    // Keep the peer alive past the runner deadline so only cancellation can release the writer.
    await setTimeout(120_000);
  }
}
if (process.env.SHARD_PROTOCOL_HANG) await setTimeout(30_000);
if (process.env.SHARD_PROTOCOL_DISCONNECT) {
  process.disconnect();
  await setTimeout(30_000);
}
if (process.env.SHARD_PROTOCOL_FAIL_FAST) {
  const marker = process.env.SHARD_PROTOCOL_FAIL_FAST;
  const descendantShard = process.env.SHARD_PROTOCOL_DESCENDANT_SHARD || '1';
  const peerMarker = `${ marker }.peer`;
  const exercise = process.env.SHARD_PROTOCOL_BLOCKED_EXERCISE;
  async function writeMarker(file) {
    await fs.writeFile(`${ file }.tmp`, '');
    await fs.rename(`${ file }.tmp`, file);
  }
  function flushStdout() {
    return new Promise(resolve => {
      process.stdout.write('', resolve);
    });
  }
  if (index !== '0') await flushStdout();
  if (exercise && index === '0') {
    // The shard exits while the supervised exercise is still running.
    runWithDeadline(pathToFileURL(exercise).href, 'hold', [marker, process.env.SHARD_PROTOCOL_DESCENDANT], {
      ms: 45_000,
      what: 'fixture exercise',
    });
  } else if (process.env.SHARD_PROTOCOL_DESCENDANT && index === descendantShard) {
    // The socket also tells the descendant to exit if the probe is interrupted.
    spawn(process.execPath, ['-e', [
      'const fs = require("node:fs");',
      'const socket = require("node:net").connect(+process.argv[2], "127.0.0.1", () => {',
      '  fs.writeFileSync(process.argv[1] + ".tmp", "started");',
      '  fs.renameSync(process.argv[1] + ".tmp", process.argv[1]);',
      '});',
      'const timer = setTimeout(() => { process.stdout.write("descendant finished"); socket.destroy(); }, 120000);',
      'socket.on("close", () => clearTimeout(timer));',
    ].join('\n'), marker, process.env.SHARD_PROTOCOL_DESCENDANT], {
      detached: index === '0' && process.platform === 'win32',
      stdio: index === '0' ? 'ignore' : ['ignore', 'inherit', 'inherit'],
      windowsHide: true,
    }).unref();
  }
  if (index === '0') {
    while (!await fs.pathExists(marker)) await setTimeout(20);
    if (process.env.SHARD_PROTOCOL_DESCENDANT && descendantShard === '0') {
      while (!await fs.pathExists(peerMarker)) await setTimeout(20);
    }
    if (process.env.SHARD_PROTOCOL_BAD_MESSAGE) {
      emitShardSummary({ passed: 1 });
      emitShardSummary({ passed: 1 });
      await setTimeout(30_000);
    } else if (process.env.SHARD_PROTOCOL_BAD) emitShardSummary({ passed: 'bad counter' });
    else {
      if (process.env.SHARD_PROTOCOL_REPORT_BEFORE_EXIT) {
        const received = once(process, 'message');
        emitShardSummary({ passed: 1 });
        await received;
      }
      // An abrupt shard exit must still let the supervisor reap its blocked exercise.
      // eslint-disable-next-line node/no-process-exit -- simulate the shard exiting mid-exercise
      if (exercise) process.exit(2);
      process.exitCode = 2;
    }
  } else {
    if (!process.env.SHARD_PROTOCOL_DESCENDANT) await writeMarker(marker);
    else if (descendantShard === '0') await writeMarker(peerMarker);
    await setTimeout(30_000);
    process.stdout.write('slow shard finished');
  }
}

// SILENT exits cleanly having said nothing - the sneakier half of "produced no result", since a crash
// is loud on its own while a silent zero would just vanish from the totals
if (!process.env.SHARD_PROTOCOL_SILENT && !process.env.SHARD_PROTOCOL_EARLY_EXIT && !process.env.SHARD_PROTOCOL_FAIL_FAST) {
  if (process.env.SHARD_PROTOCOL_DUPLICATE && index === '0') emitShardSummary({ passed: 1 });
  if (process.env.SHARD_PROTOCOL_BAD) emitShardSummary({ passed: 'not a number' });
  else if (process.env.SHARD_PROTOCOL_MIXED) emitShardSummary({ passed: index === '0' ? 1 : [2] });
  else if (process.env.SHARD_PROTOCOL_REVERSE) emitShardSummary({ passed: index === '0' ? [1] : 2 });
  else if (process.env.SHARD_PROTOCOL_NULL && index === '0') emitShardSummary(null);
  else if (process.env.SHARD_PROTOCOL_STRING && index === '0') emitShardSummary('invalid');
  else if (process.env.SHARD_PROTOCOL_ARRAY && index === '0') emitShardSummary([]);
  else emitShardSummary({
    passed: Number(index) + 1,
    rows: [{
      shard: Number(index),
      execArgv: process.execArgv,
      forceColor: process.env.FORCE_COLOR,
      error: 'Cannot find module @rollup/plugin-babel @@ inside, separators \u2028\u2029, ends with @',
    }],
  });
}

if (process.env.SHARD_PROTOCOL_FATAL || process.env.SHARD_PROTOCOL_EARLY_EXIT) process.exitCode = 2;
