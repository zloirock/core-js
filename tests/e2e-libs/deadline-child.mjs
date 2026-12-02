// Keep the caller's IPC channel on an event loop the exercise cannot block.
import { fork } from 'node:child_process';
import { stopProcessTree } from './process-tree.mjs';

// On POSIX a process group survives the exercise process and can still be stopped.
const windows = process.platform === 'win32';
const launchedAt = Date.now();
const child = fork(new URL('./deadline-exercise.mjs', import.meta.url), {
  detached: !windows,
  execArgv: [],
  stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
});

async function stopExercise() {
  if (!child.pid) return;
  try {
    await stopProcessTree(child.pid, launchedAt, child.exitCode === null && child.signalCode === null);
  } catch (error) {
    process.exitCode = 1;
    console.error(`could not stop the exercise process tree: ${ error.message }`);
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
  }
}

let stopping;
function stop() {
  return stopping ??= stopExercise();
}

process.once('disconnect', stop);
// The caller may disconnect while Node is still loading this module.
if (!process.connected) stop();
process.once('message', request => { if (child.connected) child.send(request); });
child.on('message', reply => { if (process.connected) process.send(reply, () => { /* The caller can disconnect before the relay completes. */ }); });
function reportEnd(message) {
  // Report the exercise failure before tree cleanup can consume its remaining deadline.
  if (process.connected) process.send(message, () => {
    if (process.connected) process.disconnect();
  });
  return stop();
}
child.once('error', error => reportEnd({
  type: 'e2e-libs:spawn-error',
  message: error.message,
  code: error.code,
  path: error.path,
  syscall: error.syscall,
}));
child.on('exit', (code, signal) => {
  return reportEnd({ type: 'e2e-libs:exit', code, signal });
});
