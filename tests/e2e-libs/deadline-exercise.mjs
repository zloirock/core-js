// The child half of `deadline.mjs`, started under a bare `node`.
import { once } from 'node:events';
import { setImmediate, setTimeout } from 'node:timers/promises';
import { errorReason } from './diagnostics.mjs';

// the caller is gone: nothing is left to report to, and the exercise can still hold handles
function exitDisconnected() {
  // eslint-disable-next-line node/no-process-exit -- see above
  process.exit(1);
}

// Guard against a closed or broken IPC pipe: without a callback, `EPIPE` re-enters `uncaughtException`.
function send(message) {
  // eslint-disable-next-line promise/prefer-await-to-callbacks -- Node's process.send() is callback-only; a promise wrapper would re-enter unhandledRejection
  process.send(message, error => { if (error) exitDisconnected(); });
}

process.once('disconnect', exitDisconnected);
const [{ module, method, args }] = await once(process, 'message');
// Keep a never-settling exercise alive until the caller's deadline.
process.channel.ref();
const run = (await import(module))[method];
if (typeof run !== 'function') throw new Error(`missing child entry point ${ method }`);

process.on('unhandledRejection', reason => {
  throw new Error(`unhandled rejection - ${ errorReason(reason) }`, { cause: reason });
});
process.on('uncaughtException', error => {
  send({ type: 'e2e-libs:failure', error: errorReason(error) });
});

try {
  send({ type: 'e2e-libs:ready' });
  const result = await run(...args);
  // Let already queued timers run, then let Node deliver their unhandled rejections.
  await setTimeout(0);
  await setImmediate();
  send({ type: 'e2e-libs:result', result });
} catch (error) {
  send({ type: 'e2e-libs:failure', error: errorReason(error) });
}
