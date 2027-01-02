import { deepEqual, equal, rejects } from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
import { mock } from 'node:test';
import { runInNewContext } from 'node:vm';
import { chromium } from 'playwright';
import { Config } from 'karma/lib/config.js';
import configure from './karma.conf.js';
import findInternetExplorer from './internet-explorer.js';
import { shouldRetryKarma, start, startAll } from './helpers.mjs';
import launchers from './playwright-launcher.js';
import Base from 'karma/lib/launchers/base.js';
import CaptureTimeout from 'karma/lib/launchers/capture_timeout.js';
import Retry from 'karma/lib/launchers/retry.js';

// A restart under the same browser id would replace the failed run with a fresh result.
const config = new Config();
process.argv.push('-f=probe.js');
try {
  configure(config);
} finally {
  process.argv.pop();
}
equal(config.browserDisconnectTolerance, 0);
equal(await shouldRetryKarma('Firefox: Executed 1 of 3 (1 FAILED) DISCONNECTED'), false);
const disconnect = 'Firefox ERROR\n  Disconnected reconnect failed before timeout\nFirefox: Executed 1 of 3 DISCONNECTED';
equal(await shouldRetryKarma(disconnect), true);
const missing = 'Cannot start Ladybird\n\tCan not find the binary /missing/Ladybird\n\tPlease set env variable LADYBIRD_BIN';
const denied = 'Cannot start Ladybird\r\n\tPermission denied accessing the binary /dir\r\n\tMaybe it\'s a directory?';
equal(await shouldRetryKarma(missing), false);
equal(await shouldRetryKarma(denied), false);
equal(await shouldRetryKarma(`No binary for IE browser on your platform.\n${ disconnect }`), false);
// The library runner clears its report when it allows a retry.
const checkReport = mock.fn(() => false);
equal(await shouldRetryKarma(`\u001B[31m${ missing }\u001B[39m\n${ disconnect }`, checkReport, true), false);
equal(checkReport.mock.callCount(), 0);
equal(await shouldRetryKarma(disconnect, checkReport), true);
equal(checkReport.mock.callCount(), 1);
equal(await shouldRetryKarma('Cannot start Ladybird\n\tprocess exited'), true);
equal(await shouldRetryKarma(`Chromium: Executed 0 of 0 ERROR\n${ disconnect }`), false);
equal(await shouldRetryKarma(`${ disconnect }\nChromium: Executed 0 of 0\u001B[31m ERROR\u001B[39m`), false);
equal(await shouldRetryKarma('Firefox case FAILED\nERROR [launcher]: Firefox crashed.'), false);
equal(await shouldRetryKarma('\u001B[31mFirefox case FAILED\u001B[39m\r\n', undefined, true), false);
equal(await shouldRetryKarma(`Firefox ERROR\n  Uncaught Error: bundle\n${ disconnect }`), false);
equal(await shouldRetryKarma(`\u001B[31mFirefox ERROR\u001B[39m\r\n  Uncaught Error: bundle\r\n${ disconnect }`), false);
equal(await shouldRetryKarma('Firefox ERROR\r\n  Disconnected , because no message in 120000 ms.'), true);

// Disconnect before the buffered results reach karma.complete.
const source = await fs.readFile(new URL('./qunit-errors.js', import.meta.url), 'utf8');
let begin;
const QUnit = { begin(fn) { begin = fn; } };
const logs = [];
const results = [];
const karma = {
  info({ log, type, total }) {
    if (log) equal(type, 'error');
    logs.push(log ?? total);
  },
  result(entry) { results.push(entry.description); },
  error(message) { logs.push(message); },
};
runInNewContext(source, { window: { QUnit, __karma__: karma } });
// Karma starts the run on the first defined total. A start after the error would reset it.
karma.error('load');
deepEqual(logs.splice(0), [0, 'load']);
begin({ totalTests: 3 });
karma.result({ description: 'pass', success: true });
karma.result({ description: 'skip', skipped: true, success: true });
deepEqual(logs, []);
karma.result({ description: 'fail', success: false });
equal(await shouldRetryKarma(`${ logs.pop() }\n${ disconnect }`), false);
deepEqual(results, ['pass', 'skip', 'fail']);
karma.error('between tests');
deepEqual(logs, [3, 'between tests']);

const commands = [];
const warnings = [];
let cleanup = { exitCode: 0 };
const pass = { exitCode: 0, stdout: '', stderr: '' };
let run = pass;
const warn = mock.method(globalThis, 'echo', message => warnings.push(message));
const targets = [];
const shell = mock.method(globalThis, '$', options => ([command], configFile, target) => {
  commands.push(command.trim());
  if (command.startsWith('taskkill')) {
    equal(options.shell, true);
    equal(options.prefix, '');
    return cleanup;
  }
  targets.push(target);
  return Array.isArray(run) ? run.shift() : run;
});
const root = tmpdir();
try {
  const directory = path.join(root, 'Internet Explorer');
  const binary = path.join(directory, 'iexplore.exe');
  await fs.mkdir(directory);
  await fs.writeFile(binary, '', { mode: 0o755 });
  const blocked = path.join(root, 'blocked');
  await fs.mkdir(path.join(blocked, 'iexplore.exe'), { recursive: true });
  const name = process.platform === 'win32' ? 'ladybird.exe' : 'ladybird';
  const ladybird = path.join(directory, name);
  await fs.writeFile(ladybird, '', { mode: 0o755 });
  await fs.mkdir(path.join(blocked, name));
  const entries = [blocked];
  if (process.platform !== 'win32') {
    await fs.writeFile(path.join(root, 'iexplore.exe'), '', { mode: 0o644 });
    await fs.writeFile(path.join(root, 'ladybird'), '', { mode: 0o644 });
    entries.push(root);
  }
  const unusable = entries.join(path.delimiter);
  entries.push(`"${ directory }"`);
  // The config selects browsers at load time and must pass the PATH hit to karma-ie-launcher.
  const configSource = await fs.readFile(new URL('./karma.conf.js', import.meta.url), 'utf8');
  const load = createRequire(import.meta.url);
  const app = '/Applications/Ladybird.app/Contents/MacOS/Ladybird';
  for (const [env, enabled, expected, expectedLadybird, platform = 'linux', installed = true] of [
    [{ PROGRAMFILES: root }, false],
    [{ CI: 'false', ProgramFiles: root }, false],
    [{ CI: '0', ProgramFiles: root }, false],
    [{ PATH: unusable }, false],
    [{ PATH: entries.join(path.delimiter) }, true, binary, ladybird],
    [{ PATH: directory }, true, binary, ladybird],
    [{ PATH: directory, IE_BIN: process.execPath }, true, process.execPath, ladybird],
    [{ PATH: directory, LADYBIRD_BIN: '/missing/Ladybird' }, true, binary, '/missing/Ladybird'],
    [{ CI: 'true' }, true],
    [{}, false, undefined, app, 'darwin'],
    [{}, false, undefined, undefined, 'darwin', false],
    [{ PATH: directory }, true, binary, ladybird, 'darwin'],
  ]) {
    const module = {};
    const context = { env, platform, argv: ['-f=probe.js'] };
    // Use the real PATH lookup, but keep the macOS app independent of the host.
    const lookup = {
      sync(command, options) {
        if (command !== 'Ladybird') return load('which').sync(command, options);
        equal(platform, 'darwin');
        equal(options.path, path.posix.dirname(app));
        equal(options.nothrow, true);
        return installed ? app : null;
      },
    };
    runInNewContext(configSource, { module, process: context, require: id => id === 'which' ? lookup : load(id) });
    const probe = new Config();
    module.exports(probe);
    equal(probe.browsers.includes('IE_NFM'), enabled);
    equal(env.IE_BIN, expected);
    equal(probe.browsers.includes('Ladybird'), Boolean(expectedLadybird));
    const [, Ladybird] = probe.plugins.find(plugin => plugin['launcher:Ladybird'])['launcher:Ladybird'];
    if (expectedLadybird) {
      const command = new Ladybird(() => { /* no decorator */ }).DEFAULT_CMD[platform];
      // On Windows which takes the extension's case from PATHEXT.
      equal(path.relative(command, expectedLadybird), '');
    }
  }
  for (const key of ['ProgramW6432', 'ProgramFiles(x86)', 'ProgramFiles', 'PROGRAMFILES']) {
    equal(findInternetExplorer({ CI: 'true', [key]: root }).binary, binary);
  }
  for (const CI of ['false', '0', 'true', '1']) {
    const env = { CI, IE_BIN: `"${ process.execPath }"` };
    await start(['probe'], { env });
    deepEqual(commands.splice(0), CI === 'false' || CI === '0' ? ['karma start'] : ['taskkill /F /IM iexplore.exe', 'karma start']);
  }
  await rejects(start(['probe'], { env: { CI: 'true', IE_BIN: `${ process.execPath }/missing.exe` } }), /IE_BIN/);
  deepEqual(commands, []);
  const env = { CI: 'true', IE_BIN: '', ProgramW6432: root };
  cleanup = { exitCode: 128 };
  await start(['probe'], { env });
  deepEqual(commands.splice(0), ['taskkill /F /IM iexplore.exe', 'karma start']);
  deepEqual(warnings, []);
  cleanup = { exitCode: 1, stderr: 'cleanup diagnostic' };
  await start(['probe'], { env });
  deepEqual(warnings.splice(0), [chalk.yellow('IE cleanup failed (1): cleanup diagnostic')]);
  cleanup = { exitCode: null, cause: { code: 'ENOENT', message: 'missing shell' } };
  await start(['probe'], { env });
  deepEqual(warnings.splice(0), [chalk.yellow('IE cleanup failed (ENOENT): missing shell')]);
  cleanup = { exitCode: null, signal: 'SIGTERM', stdout: 'interrupted', stderr: '' };
  run = { exitCode: 1, stdout: 'Cannot start IE', stderr: '' };
  await rejects(start(['probe'], { env }), /probe\.js failed/);
  deepEqual(warnings.filter(it => it.includes('IE cleanup')), Array(3).fill(chalk.yellow('IE cleanup failed (SIGTERM): interrupted')));
  for (const stderr of [missing, denied]) {
    commands.length = 0;
    run = { exitCode: 1, stdout: '', stderr };
    await rejects(start(['probe'], { env: { CI: 'false', IE_BIN: '', LADYBIRD_BIN: '/missing/Ladybird' } }), /probe\.js failed/);
    deepEqual(commands, ['karma start']);
  }

  const fail = { exitCode: 1, stdout: 'Firefox: Executed 1 of 3 (1 FAILED) DISCONNECTED', stderr: '' };
  const drop = { ...fail, stdout: disconnect };
  const all = ['../../first.js', '../../second.js', '../../third.js'];
  for (const [runs, expected, error] of [
    [[fail, pass, pass], all, /first\.js failed/],
    [[pass, fail, pass], all, /second\.js failed/],
    [[pass, pass, fail], all, /third\.js failed/],
    [[fail, pass, fail], all, AggregateError],
    [[{ ...fail, exitCode: null, signal: 'SIGTERM' }], [all[0]], /first\.js failed/],
    [[{ ...fail, exitCode: 137 }], [all[0]], /first\.js failed/],
    [[{ ...fail, stderr: missing }], [all[0]], /first\.js failed/],
    [Array(3).fill(drop), Array(3).fill(all[0]), /first\.js failed/],
    [[drop, pass, pass, pass], [all[0], ...all]],
    // Killed shell, crash, abort and SIGKILL: only Karma's own code allows a retry.
    ...[null, 3, 134, 137].map(exitCode => [[{ ...drop, exitCode }, pass, pass, pass], [all[0]], /first\.js failed/]),
    [[pass, pass, pass], all],
  ]) {
    targets.length = 0;
    run = runs;
    const result = startAll([['first'], ['second'], ['third']], { env: { CI: 'false', IE_BIN: '' } });
    await (error ? rejects(result, error) : result);
    deepEqual(targets, expected);
  }

  // The watchdog kills a hung run itself, so its code does not prevent a retry.
  const { promise, resolve } = Promise.withResolvers();
  const hung = Object.assign(promise, { kill: () => resolve({ exitCode: 137, stdout: '', stderr: '' }) });
  targets.length = 0;
  run = [hung, pass];
  await start(['probe'], { env: { CI: 'false', IE_BIN: '' }, timeout: 10 });
  deepEqual(targets, ['../../probe.js', '../../probe.js']);
} finally {
  shell.mock.restore();
  warn.mock.restore();
  try {
    await fs.rm(root, { recursive: true, force: true });
  } catch (error) {
    echo(error);
  }
}

function tick() {
  return new Promise(resolve => { setImmediate(resolve); });
}
const [, Launcher] = launchers['launcher:Chromium'];

for (const order of ['old first', 'new first', 'late rejection', 'pending page', 'pending close', 'active failure']) {
  const captureFailed = order === 'pending close' || order === 'active failure';
  const opened = order === 'pending page' || captureFailed;
  const launches = [];
  const pages = [];
  const visited = [];
  const closed = [];
  const pending = Promise.withResolvers();
  function browser(id) {
    return {
      async newPage() {
        pages.push(id);
        if (id === 1 && order === 'pending page') await pending.promise;
        if (id === 1 && captureFailed) throw new Error('capture failed');
        return { goto() { visited.push(id); } };
      },
      close() {
        closed.push(id);
        if (id === 1 && order === 'pending close') return pending.promise;
      },
    };
  }
  const launch = mock.method(chromium, 'launch', () => {
    const deferred = Promise.withResolvers();
    launches.push(deferred);
    return deferred.promise;
  });
  try {
    let timeout;
    const timer = {
      setTimeout(fn) { timeout = fn; return 1; },
      clearTimeout() { timeout = null; },
    };
    const errors = [];
    const launcher = new Launcher(
      // eslint-disable-next-line unicorn/prefer-event-target -- Karma expects Node's EventEmitter.
      Base.decoratorFactory(1, new EventEmitter()),
      CaptureTimeout.decoratorFactory(timer, 60_000),
      Retry.decoratorFactory(config.retryLimit),
      { create: () => ({ error(error) { errors.push(error.message); } }) },
    );
    launcher.start('http://localhost/');
    if (opened) {
      launches[0].resolve(browser(1));
      await tick();
    }
    if (order !== 'active failure') timeout();
    await tick();
    equal(launches.length, 2, order);
    if (order === 'old first') {
      launches[0].resolve(browser(1));
      await tick();
    }
    launches[1].resolve(browser(2));
    await tick();
    if (order === 'new first') launches[0].resolve(browser(1));
    else if (order === 'late rejection') launches[0].reject(new Error('old launch failed'));
    else pending.resolve();
    await tick();
    equal(launches.length, 2, order);
    deepEqual(pages, opened ? [1, 2] : [2], order);
    deepEqual(visited, [2], order);
    deepEqual(errors, captureFailed ? ['capture failed'] : [], order);
    launcher.markCaptured();
    await launcher.forceKill();
    deepEqual(closed, order === 'late rejection' ? [2] : [1, 2], order);
  } finally {
    launch.mock.restore();
  }
}
