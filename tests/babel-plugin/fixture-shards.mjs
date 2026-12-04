// process-level sharding for the transpiler-fixture runners (babel-plugin / unplugin),
// mirroring the transpiler-differential parent/shard protocol: the parent re-forks its own
// zx script N times with `FIXTURE_SHARD=k/N`, each child runs a deterministic slice and
// reports its result over the fork IPC channel; failure / rewrite lines stream
// through the buffered child output. children run through the zx CLI so the runner scripts
// keep their zx globals without a zxi round-trip (deps are already installed by the parent's zxi)
import { execFile, fork } from 'node:child_process';
import { json } from 'node:stream/consumers';
import { createRequire } from 'node:module';
import { promisify } from 'node:util';
import { loadBabelOptions } from './fixture-options.mjs';

// how long a cancelled shard and whatever holds its pipes get to go away; `taskkill` is slow to start
const SHARD_STOP_TIMEOUT_MS = process.platform === 'win32' ? 30_000 : 10_000;

export const { FIXTURE_SHARD } = process.env;

const SHARD_INTERRUPTS = ['SIGHUP', 'SIGINT', 'SIGTERM'];
const interruptibleRuns = new Set();
let pendingInterrupt;

function interruptShards(signal) {
  pendingInterrupt ??= { signal, hadHandler: process.listenerCount(signal) > 1 };
  const error = new Error(`fixture shards interrupted by ${ pendingInterrupt.signal }`);
  for (const fail of interruptibleRuns) fail(error);
}

function watchShardInterrupts(fail) {
  if (process.platform === 'win32') return undefined;
  if (!interruptibleRuns.size) {
    for (const signal of SHARD_INTERRUPTS) process.prependListener(signal, interruptShards);
  }
  interruptibleRuns.add(fail);
  if (pendingInterrupt) interruptShards(pendingInterrupt.signal);
  return () => {
    interruptibleRuns.delete(fail);
    if (interruptibleRuns.size) return;
    for (const signal of SHARD_INTERRUPTS) process.off(signal, interruptShards);
    const interrupt = pendingInterrupt;
    pendingInterrupt = undefined;
    // Restore normal signal termination once the last coordinator has cleaned up.
    if (interrupt && !interrupt.hadHandler && !process.listenerCount(interrupt.signal)) {
      process.kill(process.pid, interrupt.signal);
    }
  };
}

// The coordinator partitions one sorted, validated list. A standalone shard can reconstruct its slice.
function shardSlice(list, spec = FIXTURE_SHARD) {
  const found = /^(?<index>\d+)\/(?<total>\d+)$/u.exec(spec);
  if (!found) throw new Error(`invalid fixture shard ${ spec }`);
  const index = Number(found.groups.index);
  const total = Number(found.groups.total);
  if (!Number.isSafeInteger(total) || !Number.isSafeInteger(index) || index >= total) throw new Error(`invalid fixture shard ${ spec }`);
  return list.filter((_, i) => i % total === index);
}

export async function runnerFixtures(directory) {
  if (FIXTURE_SHARD && process.env.FIXTURE_SHARD_INPUT === 'stdin') return json(process.stdin);
  const fixtures = await collectFixtures(directory);
  return FIXTURE_SHARD ? shardSlice(fixtures) : fixtures;
}

// Keep results separate from stdout: diagnostics can print arbitrary fixture text.
export function emitShardSummary(payload, failed = false) {
  if (process.send) process.send(payload);
  else {
    console.log(JSON.stringify(payload));
    if (failed) process.exitCode = 1;
  }
}

function zxCliPath() {
  const req = createRequire(import.meta.url);
  const pkg = req('zx/package.json');
  const bin = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin.zx;
  return path.join(path.dirname(req.resolve('zx/package.json')), bin);
}

// Project fixtures may link packages. Follow a directory link unless it points back into this walk.
async function linkedDirectory(directory, ancestors) {
  try {
    const target = await fs.realpath(directory);
    if (!(await fs.stat(target)).isDirectory()) return false;
    const parents = await Promise.all(ancestors.map(ancestor => fs.realpath(ancestor)));
    return !parents.includes(target);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ELOOP') return false;
    throw error;
  }
}

// Collect sorted fixture directories for both plugin runners and shared invariants;
// deterministic order fixes the shard slices. Validate source size and plugin
// configuration before either skipping or regeneration can hide an invalid fixture.
export async function visitFixtures(directory, visit, insideFixture = false, ancestors = []) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const isFixture = entries.some(entry => entry.name === 'input.mjs');
  if (isFixture) {
    const source = await fs.readFile(path.join(directory, 'input.mjs'), 'utf8');
    checkFixtureSize(source, directory);
    const options = await loadBabelOptions(directory);
    if (!Array.isArray(options?.plugins) || options.plugins.every(plugin => !Array.isArray(plugin) || plugin[0] !== '@core-js')) {
      throw new Error(`fixture options: ${ directory } must declare plugins: [["@core-js", { ... }]]`);
    }
    await visit(directory, source, options);
  }
  const directories = [];
  ancestors.push(directory);
  for (const entry of entries) {
    const subdirectory = path.join(directory, entry.name);
    if (entry.isDirectory() || (entry.isSymbolicLink() && await linkedDirectory(subdirectory, ancestors))) directories.push(subdirectory);
  }
  let count = Number(isFixture);
  for (const subdirectory of directories.sort()) count += await visitFixtures(subdirectory, visit, insideFixture || isFixture, ancestors);
  ancestors.pop();
  // Fixtures can ship local packages and other test assets alongside their input.
  if (!insideFixture && !isFixture && !directories.length) throw new Error(`fixture tree: ${ directory } holds no input.mjs and no fixture below it`);
  return count;
}

// Shard coordinators retain paths only. A single-pass consumer can use the validated input directly.
export async function collectFixtures(directory, out = []) {
  await visitFixtures(directory, fixture => out.push(fixture));
  return out;
}

// Count source lines, including trivia, before any skip or OVERWRITE path can admit a fixture.
// An exception carries its own ceiling so an indivisible regression cannot grow unchecked.
export function checkFixtureSize(source, directory) {
  const rows = source.split(/\r\n|[\n\r\u{2028}\u{2029}]/u);
  const lines = source ? rows.length - Number(/[\n\r\u{2028}\u{2029}]$/u.test(source)) : 0;
  const [first] = rows;
  const directive = /^\/\/ fixture-size: (?<maxLines>\d+) -- \S.*$/u.exec(first);
  const limit = directive ? Number(directive.groups.maxLines) : 30;
  if (/^\/\/\s*fixture-size\b/u.test(first) && (!directive || !Number.isSafeInteger(limit) || limit <= 30)) {
    throw new Error(`fixture size: ${ directory } has an invalid fixture-size directive`);
  }
  if (lines <= 30) {
    if (directive) throw new Error(`fixture size: ${ directory } no longer needs a fixture-size directive`);
    return;
  }
  if (lines > limit) {
    throw new Error(`fixture size: ${ directory } has ${ lines } lines (limit ${ limit }); split independent claims`);
  }
}

export function defaultShardCount(fixtureCount) {
  const wanted = Number(process.env.FIXTURE_SHARDS) || Math.max(1, Math.floor(os.cpus().length / 2));
  // no point forking more shards than a sensible minimum slice per process - the child pays
  // a full plugin-stack import either way
  return Math.max(1, Math.min(wanted, Math.ceil(fixtureCount / 200)));
}

// fork one child per shard through the zx CLI, merge what they report - counters add up, lists
// concatenate in shard order, anything else is refused by name - replay each child's
// buffered output (only failures and real rewrites are printed by the runners). a child
// that dies without reporting fails the run loudly instead of vanishing from the totals.
// runner parameters travel via `extraEnv`, not CLI args - the zx CLI keeps the script name
// in `argv._`, so positional args would land off-by-one against the zxi-invoked parent
export async function runShards({ script, shards, fixtures, extraEnv = {}, print = echo, timeout = 45 * 60_000 }) {
  if (!Number.isSafeInteger(shards) || shards < 1) throw new Error(`expected a positive integer shard count, got ${ shards }`);
  if (!Number.isInteger(timeout) || timeout < 1 || timeout > 2 ** 31 - 1) throw new Error(`invalid shard deadline: ${ timeout }ms`);

  const cli = zxCliPath();
  const output = Array(shards).fill('');
  const active = new Set();
  const fields = new Map();
  const { promise: stopped, resolve: finishStop } = Promise.withResolvers();
  let failure;
  let stopTimer;
  let stopping;
  function running(child) {
    return child.pid && child.exitCode === null && child.signalCode === null;
  }

  // A shard leads a process group of its own, which outlives it, so on POSIX the group is what
  // gets the signal; on Windows the tree is whatever `taskkill` still finds under a live shard.
  async function stopShard(child) {
    if (!child.pid) return;
    try {
      if (process.platform !== 'win32') process.kill(-child.pid, 'SIGKILL');
      else if (running(child)) {
        await promisify(execFile)('taskkill.exe', ['/pid', String(child.pid), '/t', '/f'], { windowsHide: true, timeout: SHARD_STOP_TIMEOUT_MS - 5000 });
      }
    } catch (error) {
      // nothing is left to stop; macOS answers EPERM for a group that holds only exited processes
      if (!running(child) || process.platform !== 'win32' && (error.code === 'ESRCH' || error.code === 'EPERM')) return;
      console.warn(`could not stop fixture shard process tree: ${ error.message }`);
      if (running(child)) child.kill('SIGKILL');
    }
  }

  function fail(error) {
    if (failure) return;
    failure = error;
    // Join cancellation before returning, or release the pipes on the cleanup deadline.
    // eslint-disable-next-line promise/no-promise-in-callback -- collected alongside the shard results
    stopping = Promise.all([...active].map(stopShard));
    stopTimer = setTimeout(() => {
      for (const child of active) {
        if (running(child)) child.kill('SIGKILL');
        child.stdout?.destroy();
        if (child.connected) child.disconnect();
        child.unref();
      }
      finishStop();
    }, SHARD_STOP_TIMEOUT_MS);
  }

  // Detached POSIX shards no longer receive signals sent to the caller's group.
  const stopWatching = watchShardInterrupts(fail);
  const deadline = setTimeout(() => fail(new Error(`fixture shards did not finish within ${ timeout }ms`)), timeout);
  let results;
  try {
    const runs = Array.from({ length: shards }, (_, index) => new Promise(resolve => {
      if (failure) {
        resolve();
        return;
      }
      const shard = `fixture shard ${ index }/${ shards }`;
      let child;
      try {
        child = fork(cli, [script], {
          execArgv: [],
          detached: process.platform !== 'win32',
          env: { ...process.env, ...extraEnv, FIXTURE_SHARD: `${ index }/${ shards }`, FIXTURE_SHARD_INPUT: fixtures ? 'stdin' : '', FORCE_COLOR: '1' },
          stdio: [fixtures ? 'pipe' : 'ignore', 'pipe', 'inherit', 'ipc'],
        });
      } catch (error) {
        fail(new Error(`${ shard } process error: ${ error.message }`, { cause: error }));
        resolve();
        return;
      }
      active.add(child);
      if (fixtures) {
        child.stdin.on('error', error => fail(new Error(`${ shard } input error: ${ error.message }`, { cause: error })));
        child.stdin.end(JSON.stringify(shardSlice(fixtures, `${ index }/${ shards }`)));
      }
      let payload;
      let disconnectDeadline;
      child.stdout.setEncoding('utf8');
      child.stdout.on('data', data => { output[index] += data; });
      child.on('message', message => {
        if (payload !== undefined || !message || typeof message !== 'object' || Array.isArray(message)) {
          fail(new Error(`${ shard } must report exactly one result object`));
          return;
        }
        for (const [key, value] of Object.entries(message)) {
          const array = Array.isArray(value);
          const seen = fields.get(key);
          if (!array && (!Number.isSafeInteger(value) || value < 0)) {
            fail(new Error(`${ shard }: invalid value for shard key \`${ key }\` - expected a non-negative safe integer or an array`));
            return;
          }
          if (seen && seen.array !== array) {
            fail(new Error(`fixture shards ${ Math.min(index, seen.index) } and ${ Math.max(index, seen.index) }/${ shards }: incompatible values for shard key \`${ key }\``));
            return;
          }
          if (!seen) fields.set(key, { array, index });
        }
        payload = message;
      });
      child.on('error', error => fail(new Error(`${ shard } process error: ${ error.message }`, { cause: error })));
      function failMissingResult(status) {
        fail(new Error(`${ shard } produced no result (${ status })`));
      }

      // A descendant can keep stdout open after the shard has already failed.
      function checkExit(code, signal, final = false) {
        if (code === null && signal === null) return;
        clearTimeout(disconnectDeadline);
        // Wait for IPC teardown so a final report written just before exit is not misread as missing.
        if (!final && payload === undefined && child.connected) return;
        if (payload === undefined) failMissingResult(`code ${ code }, signal ${ signal }`);
        else if (code !== 0) fail(new Error(`${ shard } failed after reporting (code ${ code }, signal ${ signal })`));
      }
      child.once('exit', (code, signal) => checkExit(code, signal));
      child.once('disconnect', () => {
        if (!running(child)) checkExit(child.exitCode, child.signalCode);
        else if (payload === undefined && !failure) {
          // A closed channel cannot deliver a report. Give exit a chance to add its status.
          disconnectDeadline = setTimeout(() => failMissingResult('IPC disconnected before exit'), 1000);
          disconnectDeadline.unref();
        }
      });
      child.once('close', () => {
        clearTimeout(disconnectDeadline);
        if (!running(child)) checkExit(child.exitCode, child.signalCode, true);
        active.delete(child);
        resolve(payload);
      });
    }));
    async function collect() {
      const summaries = await Promise.all(runs);
      await stopping;
      return summaries;
    }
    results = await Promise.race([collect(), stopped]);
  } finally {
    clearTimeout(deadline);
    clearTimeout(stopTimer);
    try {
      for (const lines of output) {
        if (lines.trim()) print(lines.trimEnd());
      }
    } finally {
      stopWatching?.();
    }
  }
  if (failure) throw failure;
  const totals = Object.create(null);
  for (const payload of results) {
    for (const [key, value] of Object.entries(payload)) {
      if (Array.isArray(value)) totals[key] = (totals[key] ?? []).concat(value);
      else totals[key] = (totals[key] ?? 0) + value;
    }
  }
  return { ...totals };
}
