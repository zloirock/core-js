import { stripVTControlCharacters } from 'node:util';
import findInternetExplorer from './internet-explorer.js';

// Skip `--with-deps`: Karma CI runs on `windows-2022`, which already has the
// checked Media Foundation DLLs; otherwise each runner reinstalls the feature.
await $`playwright install chromium firefox webkit`;

const ATTEMPTS = 3;
// stopping a process tree on Windows goes through `taskkill`, which can take far longer than a signal
const CHILD_STOP_TIMEOUT_MS = process.platform === 'win32' ? 30_000 : 10_000;

// a browser that never starts, never reaches the karma page or drops the connection is not a test
// result - CI runners produce those often enough to repeat such a run instead of failing the job
const INFRASTRUCTURE_FAILURES = [
  /Cannot start /, // the browser process exited before it was captured
  / crashed\./, // ... or after
  /failed \d+ times \(/, // karma gave up restarting it
  /has not captured in \d+ ms/, // it never reached the karma page
  / DISCONNECTED|Disconnected /, // it dropped the connection mid-run
  /browserType\.launch:|page\.goto:/, // playwright never got it to the point karma sees it
];

// Karma's ProcessLauncher disables retries when the browser is missing or cannot be executed.
const BINARY_FAILURE = /Cannot start .+\r?\n\t(?:Can not find|Permission denied accessing) the binary |No binary for .+ browser on your platform\./;

// A crash can cut off the summary, and DISCONNECTED takes precedence over ERROR there.
// Karma also prints an ERROR heading for disconnects, followed by "  Disconnected ...".
const TEST_FAILURE = /\(\d+ FAILED\)|TOTAL: \d+ FAILED|: Executed .* ERROR\b| FAILED$| ERROR\r?\n {2}(?!Disconnected )/m;

$.quote = it => `'${ it }'`;

async function waitWithin(promise, timeout) {
  const { promise: deadline, resolve: expire } = Promise.withResolvers();
  const timer = setTimeout(expire, timeout, null);
  try {
    return await Promise.race([promise, deadline]);
  } finally {
    clearTimeout(timer);
  }
}

// A process or its inherited pipes can keep Node alive after the watchdog reports failure.
function releaseChild(child) {
  if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
  for (const stream of child.stdio) stream?.destroy();
  if (child.connected) child.disconnect();
  child.unref();
}

// zx kills the command tree (taskkill /T on Windows). Wait for its exit before retrying.
async function stopKarma(command) {
  await command.kill('SIGKILL');
  return command;
}

async function waitForKarma(command, timeout) {
  let output = timeout ? await waitWithin(command, timeout) : await command;
  const timedOut = output === null;
  if (timedOut) {
    try {
      output = await waitWithin(stopKarma(command), CHILD_STOP_TIMEOUT_MS);
      if (output === null) throw new Error(`no exit within ${ CHILD_STOP_TIMEOUT_MS }ms`);
    } catch (error) {
      // zx sets exitCode on failure. A surviving child or an inherited pipe can keep it alive.
      if (command.child) releaseChild(command.child);
      throw new Error(`Karma timed out after ${ timeout }ms and its process tree could not be stopped`, { cause: error });
    }
  }
  const { exitCode, stdout, stderr } = output;
  return { exitCode, stdout, stderr, timedOut };
}

// runs one bundle set, repeating it while the browsers rather than the tests are what failed: a red
// karma job is a real failure, and a slow green one says in its retry lines what it cost. `config`
// names a configuration of a suite's own, next to `karma.conf.js`, which it builds on, and `env` what
// it reads from the environment
export async function start(files, { config, env, hasTestFailure, timeout } = {}) {
  const target = files.map(file => `../../${ file }.js`).join(',');
  const karmaEnv = { ...process.env, ...env };
  const { ci, binary } = findInternetExplorer(karmaEnv);
  // Karma strips matching quotes before spawning. A missing command cannot recover on retry.
  const executable = karmaEnv.IE_BIN?.replace(/^(?<quote>["'`])(?<file>.+)\k<quote>$/, '$<file>');
  if (executable && !await which(executable, { nothrow: true })) {
    throw new Error(`Invalid IE_BIN: ${ binary }`);
  }

  for (let attempt = 1; ; attempt++) {
    // Without wmic a leftover IE process can take over the next launch.
    // The sweep kills every IE on the machine, so keep it on CI runners.
    if (ci && binary) {
      // Use the system shell. Git Bash can convert /F and /IM to paths.
      const cleanup = await $({ nothrow: true, quiet: true, shell: true, prefix: '' })`taskkill /F /IM iexplore.exe`;
      // taskkill returns 128 when there is no matching process.
      if (cleanup.exitCode !== 0 && cleanup.exitCode !== 128) {
        const code = cleanup.signal ?? cleanup.exitCode ?? cleanup.cause?.code ?? 'unknown';
        const reason = cleanup.stderr || cleanup.stdout || cleanup.cause?.message || cleanup.message;
        echo(chalk.yellow(`IE cleanup failed (${ code }): ${ reason.trim() }`));
      }
    }

    const command = $({ nothrow: true, env: karmaEnv })`karma start ${ config ?? [] } -f=${ target }`;
    const { exitCode, stdout, stderr, timedOut } = await waitForKarma(command, timeout);

    if (exitCode === 0 && !timedOut) return;

    const output = stdout + stderr;

    // Karma reports a browser failure with 1. Another code, or none at all, means that it did not
    // start, crashed or was stopped from outside - neither a pass nor a browser that deserves another
    // chance. Our own timeout stops it too, but such a run can be repeated
    if ((exitCode !== 1 && !timedOut) || attempt === ATTEMPTS || !await shouldRetryKarma(output, hasTestFailure, timedOut)) {
      const error = new Error(`${ target } ${ timedOut ? `timed out after ${ timeout }ms` : 'failed' }`);
      // Karma reports failed tests with 1
      if (exitCode === 1 && !timedOut && !hasTestFailure) {
        const text = stripVTControlCharacters(output);
        error.testFailure = !BINARY_FAILURE.test(text) && TEST_FAILURE.test(text);
      }
      throw error;
    }

    echo(chalk.yellow(`${ target } failed to run the browsers, retrying (${ attempt + 1 } of ${ ATTEMPTS })`));
  }
}

// Only test failures are recoverable between bundles.
export async function startAll(bundles, options) {
  const errors = [];
  for (const files of bundles) {
    try {
      await start(files, options);
    } catch (error) {
      errors.push(error);
      if (!error.testFailure) break;
    }
  }
  if (errors.length) throw errors.length === 1 ? errors[0] : new AggregateError(errors, 'Karma failed');
}

// A suite with failOnFailingTestSuite disabled can print failed assertions on an infrastructure
// exit. Its caller will gate the assertions from the completed retry.
export async function shouldRetryKarma(output, hasTestFailure, timedOut = false) {
  const text = stripVTControlCharacters(output);
  if (BINARY_FAILURE.test(text)) return false;
  if (!timedOut && INFRASTRUCTURE_FAILURES.every(it => !it.test(text))) return false;
  return hasTestFailure ? !await hasTestFailure(output) : !TEST_FAILURE.test(text);
}
