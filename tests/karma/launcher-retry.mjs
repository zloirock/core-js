import { deepEqual, equal, rejects } from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { mock } from 'node:test';
import { runInNewContext } from 'node:vm';
import { chromium } from 'playwright';
import { Config } from 'karma/lib/config.js';
import configure from './karma.conf.js';
import { shouldRetryKarma, start } from './helpers.mjs';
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
equal(await shouldRetryKarma(`Chromium: Executed 0 of 0 ERROR\n${ disconnect }`), false);
equal(await shouldRetryKarma(`${ disconnect }\nChromium: Executed 0 of 0\u001B[31m ERROR\u001B[39m`), false);
equal(await shouldRetryKarma('Firefox case FAILED\nERROR [launcher]: Firefox crashed.'), false);
equal(await shouldRetryKarma('\u001B[31mFirefox case FAILED\u001B[39m\r\n', undefined, true), false);
equal(await shouldRetryKarma(`Firefox ERROR\n  Uncaught Error: bundle\n${ disconnect }`), false);
equal(await shouldRetryKarma(`\u001B[31mFirefox ERROR\u001B[39m\r\n  Uncaught Error: bundle\r\n${ disconnect }`), false);
equal(await shouldRetryKarma('Firefox ERROR\r\n  Disconnected , because no message in 120000 ms.'), true);

// Disconnect before the buffered results or the global error reach karma.complete.
const source = await fs.readFile(new URL('./qunit-errors.js', import.meta.url), 'utf8');
const listeners = {};
const QUnit = {
  begin(fn) { fn({ totalTests: 3 }); },
  on(event, fn) { listeners[event] = fn; },
  dump: { parse: String },
};
const logs = [];
const results = [];
const karma = {
  info({ log, type, total }) {
    if (log) equal(type, 'error');
    logs.push(log ?? total);
  },
  result(entry) { results.push(entry.description); },
  complete() { /* empty */ },
};
runInNewContext(source, { window: { QUnit, __karma__: karma } });
karma.result({ description: 'pass', success: true });
karma.result({ description: 'skip', skipped: true, success: true });
deepEqual(logs, []);
karma.result({ description: 'fail', success: false });
equal(await shouldRetryKarma(`${ logs.pop() }\n${ disconnect }`), false);
listeners.error(new Error('outside test'));
equal(await shouldRetryKarma(`${ logs.pop() }\n${ disconnect }`), false);
deepEqual(results, ['pass', 'skip', 'fail']);
karma.complete();
deepEqual(results, ['pass', 'skip', 'fail', 'Global failure']);
deepEqual(logs, [4]);

const commands = [];
const shell = mock.method(globalThis, '$', () => ([command]) => {
  commands.push(command.trim());
  return { exitCode: 0, stdout: '', stderr: '' };
});
try {
  for (const CI of ['false', '0', 'true', '1']) {
    const env = { CI, IE_BIN: `"${ process.execPath }"` };
    await start(['probe'], { env });
    deepEqual(commands.splice(0), CI === 'false' || CI === '0' ? ['karma start'] : ['taskkill /F /IM iexplore.exe', 'karma start']);
  }
  await rejects(start(['probe'], { env: { CI: 'true', IE_BIN: `${ process.execPath }/missing.exe` } }), /IE_BIN/);
  deepEqual(commands, []);
} finally {
  shell.mock.restore();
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
