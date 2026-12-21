import { deepStrictEqual, fail, match, rejects, strictEqual } from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { PassThrough } from 'node:stream';
import { mock } from 'node:test';
import { setTimeout } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { prepareManifests, runPlan } from './benchmark.mjs';
import { withCleanup } from './cleanup.mjs';
import { parseConfig } from './config.mjs';
import { checkServiceLogs, runGenerator, runWithReadyService, withMetricsProbe } from './containers.mjs';
import { prepareImages, runDocker } from './docker.mjs';
import { measureLoad } from './metrics.mjs';
import { openReport, readRevision } from './report.mjs';

const { mkdtemp, readdir, readFile, rm, stat } = fs.promises;
const { join } = path;
const directory = await mkdtemp(join(os.tmpdir(), 'core-js-load-'));
const { signal } = new AbortController();
const benchmark = {
  signal,
  mode: 'container',
  runtimeImageId: 'runtime',
  cache: 'disk',
  duration: '1s',
  vus: 1,
  resources: { portable: true, loadCpus: [1], limits: [] },
};
const { mock: shell } = mock.method(globalThis, '$', fail);
const log = mock.method(console, 'log', () => undefined);
const errorLog = mock.method(console, 'error', () => undefined);
try {
  const checks = [checkMetrics, checkObserver, checkLogs, checkCleanup, checkImages, checkStartup, checkManifests, checkGenerator, checkReport];
  for (const check of checks) {
    shell.mockImplementation(fail);
    await check();
  }
} finally {
  log.mock.restore();
  errorLog.mock.restore();
  shell.restore();
  await rm(directory, { recursive: true, force: true });
}

function mockDocker(run) {
  shell.mockImplementation(options => (strings, args) => run(args, options));
}

async function checkMetrics() {
  const probe = new Error('sampling failed');
  const logging = new Error('log write failed');
  const removal = new Error('cleanup failed');
  const stats = { counters: () => ({}), sample: cancel => cancel ? Promise.reject(probe) : {} };
  await rejects(measureLoad(stats, cancel => withCleanup(
    () => withCleanup(() => setTimeout(5000, undefined, { signal: cancel }), () => { throw logging; }),
    () => strictEqual(cancel.reason, probe, 'stop the generator on a failed sample'),
    () => { throw removal; },
  )), { name: 'AggregateError', errors: [probe, logging, removal] }, 'cancel traffic and report each failure once');

  const traffic = Promise.withResolvers();
  let sampling;
  stats.sample = cancel => {
    if (!cancel) return {};
    sampling = cancel;
    traffic.reject(new Error('generator failed'));
    return setTimeout(1000, undefined, { signal: cancel });
  };
  await rejects(measureLoad(stats, () => traffic.promise), /generator failed/);
  strictEqual(sampling.aborted, true, 'stop an in-flight sample when traffic fails');

  const completed = Promise.withResolvers();
  const aborted = new DOMException('Probe stopped', 'AbortError');
  stats.sample = cancel => {
    if (!cancel) return {};
    completed.resolve();
    return Promise.reject(aborted);
  };
  await rejects(measureLoad(stats, () => completed.promise), aborted, 'keep a probe failure even if traffic just finished');

  const snapshots = [{ ListenDrops: 1, cpuPressureUs: 5 }, { ListenDrops: 4, cpuPressureUs: 7 }];
  const { resources } = await measureLoad({ portable: true, sample: () => ({}), counters: () => snapshots.shift() }, () => ({}));
  deepStrictEqual(resources.networkDelta, { ListenDrops: 3 }, 'keep container counters separate from VM pressure');
  deepStrictEqual(resources.vmDelta, { cpuPressureUs: 2 });
}

async function checkObserver() {
  for (const cancel of [false, true]) {
    const controller = new AbortController();
    const child = Object.assign(new PassThrough(), {
      stdin: new PassThrough(),
      stdout: new PassThrough(),
      stderr: new PassThrough(),
    });
    child.stdin.once('data', () => child.stdout.write('{"cpuset":"0"}\n'));
    child.kill = mock.fn(() => child.emit('close'));
    if (!cancel) child.stdin.once('finish', () => child.emit('close'));
    await rejects(withMetricsProbe(child, controller.signal, async stats => {
      const pending = stats.sample();
      await rejects(stats.counters(), /Concurrent/);
      if (cancel) controller.abort();
      else {
        child.stdin.emit('error', new Error('EPIPE'));
        child.stderr.write('Cannot access cgroup');
      }
      return pending;
    }), cancel ? { name: 'AbortError' } : /Cannot access cgroup/);
    if (cancel) deepStrictEqual(child.kill.mock.calls[0].arguments, ['SIGKILL'], 'stop an observer that ignores EOF');
  }
}

async function checkLogs() {
  const disk = { signal, volume: 'cache' };
  const stdout = 'load-plan-ms 5\n';
  mockDocker(() => ({ stdout, stderr: 'warning', stdall: 'load-plan-ms warning\n5\n' }));
  strictEqual(await checkServiceLogs(disk, 'id'), stdout, 'keep warnings out of rollout timings');
  mockDocker(() => ({ stdout, stderr: 'the bundles cannot be written' }));
  await rejects(checkServiceLogs(disk, 'id'), /memory-only/, 'reject a disk run after a failed write');
  mockDocker(() => { throw Object.assign(new Error('killed'), { signal: 'SIGKILL' }); });
  await rejects(checkServiceLogs(disk, 'id'), /Docker logs was killed \(timeout 60000 ms\)/);
}

// A lost Docker response leaves no ID. Only remove resources identified by our label.
async function checkCleanup() {
  const timeout = Object.assign(new Error('timeout'), { signal: 'SIGKILL' });
  const lost = new Error('unexpected EOF');
  const busy = { exitCode: 1, stderr: 'volume is in use' };
  for (const [args, failure, found, expected] of [
    [['create', 'image'], lost, 'owned', [['rm', '--force', 'owned']]],
    [['run', '--rm', 'image'], timeout, '', []],
    [['volume', 'create', 'cache'], timeout, 'cache', [['volume', 'rm', '--force', 'cache']]],
  ]) {
    const controller = new AbortController();
    const removed = [];
    let label;
    mockDocker((command, options) => {
      strictEqual(options.detached, true, 'protect resource creation and cleanup from terminal interrupts');
      strictEqual(options.signal, undefined, 'finish cleanup even after cancellation');
      if (command.includes('--label')) {
        label = command[command.indexOf('--label') + 1];
        controller.abort();
        throw failure;
      }
      if (command[1] === 'ls') {
        const { values } = parseArgs({
          args: command.slice(2),
          strict: false,
          options: { filter: { type: 'string', short: 'f', multiple: true }, all: { type: 'boolean', short: 'a' } },
        });
        deepStrictEqual(values.filter, [`label=${ label }`], 'only look up resources from this run');
        // A created container has not started and is absent from the default listing.
        return { ok: true, stdout: args[0] === 'create' && !values.all ? '' : found };
      }
      removed.push(command);
      return found === 'cache' ? busy : { ok: true };
    });
    const result = runDocker(controller.signal, ...args);
    if (found === 'cache') await rejects(result, error => error instanceof AggregateError && error.errors[0].cause === timeout && error.errors[1] === busy);
    else await rejects(result, failure === lost ? lost : /timeout 60000 ms/);
    deepStrictEqual(removed, expected, 'complete cleanup even after cancellation');
  }
}

async function checkImages() {
  const building = new AbortController();
  mockDocker(() => {
    building.abort();
    return { stdout: '' };
  });
  await rejects(prepareImages(parseConfig([]), building.signal), { name: 'AbortError' });

  const options = parseConfig(['--mode=express-fixed', '--reuse-images']);
  const base = { Id: `sha256:${ 'a'.repeat(64) }`, Architecture: 'arm64', RootFS: { Layers: ['base'] } };
  const adapter = { ...base, Id: `sha256:${ 'b'.repeat(64) }`, RootFS: { Layers: ['base', 'express'] } };
  mockDocker(args => {
    if (args[0] === 'build') fail('unexpected rebuild');
    return { stdout: JSON.stringify([args.at(-1).endsWith('-runtime') ? base : adapter]) };
  });
  await rejects(prepareImages(options, signal), /Rebuild without --reuse-images/, 'require the runtime ID even if layers match');
  adapter.Config = { Labels: { 'core-js.runtime': base.Id } };
  strictEqual((await prepareImages(options, signal)).expressImageId, adapter.Id);
  base.RootFS.Layers = ['other'];
  await rejects(prepareImages(options, signal), /Rebuild without --reuse-images/, 'reject stale Express layers');
}

async function checkStartup() {
  const [startupPlan] = parseConfig(['--mode=container', '--scenarios=cold', '--cache=disk']).plans;
  for (const cancelAt of ['volume', 'create', 'inspect', 'logs', undefined]) {
    const controller = new AbortController();
    const instance = { ...benchmark, signal: controller.signal, output: directory };
    const cleanup = [];
    let volume;
    mockDocker((args, options) => {
      const [command] = args;
      if (command === 'volume' && args[1] === 'create') volume = args.at(-1);
      if (controller.signal.aborted || args.includes('rm')) cleanup.push(args);
      if (command === cancelAt) {
        if (command === 'inspect' || command === 'logs') strictEqual(options.signal, controller.signal);
        controller.abort();
        if (!options.nothrow) options.signal?.throwIfAborted();
      }
      if (command === 'inspect') return { stdout: JSON.stringify({ Status: 'exited', ExitCode: 137, OOMKilled: true }) };
      return { stdout: command === 'create' ? 'service' : '', stdall: '' };
    });
    const result = runPlan(instance, startupPlan, 1, fail);
    await rejects(result, cancelAt ? { name: 'AbortError' } : /localhost port.*exited.*137.*OOM killed: true/);
    const releaseVolume = ['volume', 'rm', volume];
    deepStrictEqual(
      cleanup,
      cancelAt === 'volume' ? [releaseVolume] : [['rm', '--force', 'service'], releaseVolume],
      'only remove resources after cancellation, service before volume',
    );
  }

  const status = mock.method(globalThis, 'fetch', () => Response.json({ fullyWarmed: true }));
  try {
    let created = false;
    const states = [{ Running: true }, { Running: false, Status: 'exited', ExitCode: 137, OOMKilled: true }];
    mockDocker(([command]) => {
      if (command === 'create') {
        if (created) throw new Error('Probe failed');
        created = true;
        return { stdout: 'service' };
      }
      if (command === 'inspect') return { stdout: JSON.stringify(states.shift()) };
      return { ok: true, stdout: command === 'port' ? '127.0.0.1:3000' : '' };
    });
    await rejects(runWithReadyService(benchmark, fail), /Probe failed.*exited.*137.*OOM killed: true/, 'report a service crash after warm-up before removing the container');
  } finally {
    status.mock.restore();
  }
}

async function checkManifests() {
  const modules = ['es.array.at', 'es.promise.all'];
  const output = join(directory, 'results');
  const previous = process.umask(0o077);
  try {
    const prepared = await prepareManifests(output, modules, signal);
    strictEqual(prepared.manifest.modules, modules.length, 'report the number of modules mounted in the container');
    strictEqual((await stat(output)).mode & 0o777, 0o700, 'give only the owner access to results');
    for (const [folder, access] of [[prepared.input, 0o711], [prepared.releasesDir, 0o755]]) {
      const { mode } = await stat(folder);
      strictEqual(mode & access, access, 'let the owner manage files and the container reach the manifests');
      strictEqual(mode & 0o022, 0, 'only the owner can change the directory');
    }
    const pending = join(prepared.releasesDir, 'third.tmp');
    mockDocker(async args => {
      if (args[1] === 'ls') return { ok: true, stdout: '' };
      for (const file of ['manifest.json', 'releases/first.json', 'releases/second.json', 'releases/third.tmp']) {
        const name = join(prepared.input, file);
        const { mode } = await stat(name);
        strictEqual(mode & 0o444, 0o444, 'allow reads regardless of umask');
        strictEqual(mode & 0o022, 0, 'only the owner can change the manifest');
        deepStrictEqual(await fs.readJson(name), { modules }, 'mount the same modules for each release');
      }
      throw new Error('Volume unavailable');
    });
    const [rollout] = parseConfig(['--scenarios=rollout']).plans;
    await rejects(runPlan({ ...benchmark, ...prepared, output }, rollout, 1, fail), /Volume unavailable/);
    await rejects(stat(pending), { code: 'ENOENT' }, 'remove the pending release on failure');
  } finally {
    process.umask(previous);
  }
}

async function checkGenerator() {
  const step = { id: 'service', directory, scenario: '200', rate: 1 };
  const controller = new AbortController();
  const removed = [];
  mockDocker(args => {
    if (args[0] === 'rm') removed.push(args.at(-1));
    return { stdout: 'generator' };
  });
  let child;
  function stuck(command, args, options) {
    child = spawn(process.execPath, ['-e', "process.on('SIGTERM', () => {}); console.error('ready'); setTimeout(() => {}, 3000)"], options);
    child.stderr.once('data', () => controller.abort());
    return child;
  }
  await rejects(runGenerator({ ...benchmark, signal: controller.signal }, step, stuck), { name: 'AbortError' });
  strictEqual(child.signalCode, 'SIGKILL', 'reap a stuck client before returning');

  function timeout(command, args, options) {
    strictEqual(options.timeout, 61_000, 'allow one second of traffic plus the Docker deadline');
    const script = "process.stderr.write('last message', () => process.kill(process.pid, 'SIGKILL'))";
    return spawn(process.execPath, ['-e', script], options);
  }
  await rejects(runGenerator(benchmark, step, timeout), /timeout 61000 ms/);
  strictEqual(await readFile(join(directory, '200-1.log'), 'utf8'), 'last message', 'preserve diagnostics on timeout');
  deepStrictEqual(removed, ['generator', 'generator'], 'clean up after cancellation and timeout');
}

async function checkReport() {
  shell.mockImplementation(() => ([command]) => ({ stdout: command.includes('status') ? ' M file\n' : 'test\n' }));
  const revision = await readRevision(signal);
  strictEqual(revision.gitStatus, ' M file', 'retain both Git status columns');
  const resources = { cores: [[0], [1]], serviceCpus: [0], loadCpus: [1], dockerMemoryBytes: 2 ** 30, warnings: [] };
  const context = { ...revision, signal, output: directory, architectures: { runtime: 'arm64' }, resources, manifest: { modules: 25 } };
  const json = join(directory, 'report.json');
  const html = join(directory, 'report.html');
  const run = {
    mode: 'container',
    scenario: '200',
    trial: 1,
    rate: 10,
    iterations: 9,
    correct: 9,
    correctRate: 9,
    scheduled: 10,
    dropped: 1,
    unexpectedRate: 0,
    fullDelivery: false,
    scriptMs: {},
  };
  const args = ['--mode=container', '--scenarios=200', '--rates=10'];
  const controller = new AbortController();
  const pending = await openReport(parseConfig(args), { ...context, signal: controller.signal });
  await pending.record(run);
  const finishing = pending.finish();
  controller.abort();
  await rejects(finishing, { name: 'AbortError' }, 'stop between the final JSON and HTML writes');
  await rejects(pending.record(run), { name: 'AbortError' });
  await rejects(stat(html), { code: 'ENOENT' }, 'never publish cancelled results');
  deepStrictEqual((await fs.readJson(json)).runs, [run]);

  await checkReportWrites(context, args, run, json);
  match(await readFile(html, 'utf8'), /1 dropped requests/, 'publish the failed measurement for inspection');

  for (const [step, failed, reason] of [
    [run, false, 'drops alone do not fail the default command'],
    [{ ...run, correct: 8, correctRate: 8, unexpectedRate: 1 / 9 }, true, 'fail on unexpected responses'],
    [{ ...run, iterations: 0, correct: 0, correctRate: 0, dropped: 10 }, true, 'fail if no requests finished'],
    [{ ...run, mode: 'releases', byPath: { '/polyfills/first.js': 9 } }, true, 'fail if a release receives no traffic'],
  ]) {
    const attempt = await openReport(parseConfig([`--mode=${ step.mode }`, '--scenarios=200', '--rates=10']), context);
    await attempt.record(step);
    deepStrictEqual(await attempt.finish(), { failed }, reason);
  }
}

async function checkReportWrites(context, args, run, json) {
  const write = new Error('Cannot write the report');
  const publish = new Error('Cannot publish the report');
  const cleanup = new Error('Cannot remove the pending report');
  const { mock: rename } = mock.method(fs.promises, 'rename');
  const { mock: writeFile } = mock.method(fs.promises, 'writeFile');
  const { mock: remove } = mock.method(fs.promises, 'rm');
  try {
    const interrupted = await openReport(parseConfig(args), context);
    const previous = await fs.readJson(json);
    rename.mockImplementationOnce(() => Promise.reject(publish));
    await rejects(interrupted.record(run), publish);
    deepStrictEqual(await fs.readJson(json), previous, 'keep the previous report if a step cannot be published');

    const report = await openReport(parseConfig([...args, '--require-complete']), context);
    await report.record(run);
    const saved = await fs.readJson(json);
    deepStrictEqual(saved.runs, [run], 'checkpoint each step before finishing');
    const files = new Set(await readdir(directory));
    rename.mockImplementationOnce(() => Promise.reject(publish));
    await rejects(report.finish(), publish);
    deepStrictEqual(await fs.readJson(json), saved, 'preserve the last complete checkpoint');
    deepStrictEqual(new Set(await readdir(directory)), files, 'discard the unpublished report');

    writeFile.mockImplementationOnce(() => Promise.reject(write));
    remove.mockImplementationOnce(() => Promise.reject(cleanup));
    await rejects(report.finish(), { name: 'AggregateError', errors: [write, cleanup] });
    deepStrictEqual(await fs.readJson(json), saved, 'preserve the checkpoint after a failed write');
    deepStrictEqual(await report.finish(), { failed: true }, 'require complete delivery');
  } finally {
    remove.restore();
    writeFile.restore();
    rename.restore();
  }
}
