// Runs a function of a module in a child process, under a deadline the child cannot block.
// Node built-ins only: `tests/karma/helpers.mjs` imports this where this directory is not installed.
import { fork } from 'node:child_process';

// stopping a process tree on Windows goes through `taskkill`, which can take far longer than a signal
export const CHILD_STOP_TIMEOUT_MS = process.platform === 'win32' ? 30_000 : 10_000;
// loading the driver is bounded apart from the exercise, whose own deadline starts on readiness
const STARTUP_TIMEOUT_MS = 120_000;

export async function waitWithin(promise, timeout) {
  const { promise: deadline, resolve: expire } = Promise.withResolvers();
  const timer = setTimeout(expire, timeout, null);
  try {
    return await Promise.race([promise, deadline]);
  } finally {
    clearTimeout(timer);
  }
}

// A process or its inherited pipes can keep Node alive after the watchdog reports failure.
export function releaseChild(child) {
  if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
  for (const stream of child.stdio) stream?.destroy();
  if (child.connected) child.disconnect();
  child.unref();
}

// what the code under test threw, as opposed to a child that died or never answered
export class ChildExerciseError extends Error {
  name = 'ChildExerciseError';
}

// The child is killed after a success too: it can leave timers or handles behind.
export async function runWithDeadline(module, method, args, { ms, what }) {
  const child = fork(new URL('./deadline-exercise.mjs', import.meta.url), {
    execArgv: [],
    stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
  });
  const exited = new Promise(resolve => { child.once('exit', () => resolve(true)); });
  let timer;
  try {
    return await new Promise((resolve, reject) => {
      function arm(budget) {
        clearTimeout(timer);
        timer = setTimeout(() => reject(new Error(`${ what } did not finish within ${ budget }ms`)), budget);
      }
      arm(STARTUP_TIMEOUT_MS);
      child.on('message', message => {
        // an exercise can use process.send() too, so only the driver's messages settle the run
        switch (message?.type) {
          case 'e2e-libs:ready': arm(ms); break;
          case 'e2e-libs:failure': reject(new ChildExerciseError(message.error)); break;
          case 'e2e-libs:result': resolve(message.result); break;
        }
      });
      child.once('error', reject);
      child.once('exit', (code, signal) => reject(new Error(`${ what } exited with ${ signal ?? `code ${ code }` } without a result`)));
      child.send({ module, method, args }, error => { if (error) reject(error); });
    });
  } finally {
    clearTimeout(timer);
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    if (child.pid && await waitWithin(exited, CHILD_STOP_TIMEOUT_MS) === null) releaseChild(child);
  }
}
