// Shared module realm for a differential shard. The stripped worker preloads
// strip-builtins before loading core-js. A unique URL evaluates each snippet afresh.
import { on } from 'node:events';
import { pathToFileURL } from 'node:url';
import { parentPort } from 'node:worker_threads';
import { observeModule } from './serialize.mjs';

// Both the globalThis binding and the descriptor methods can be changed by a snippet.
// eslint-disable-next-line unicorn/prefer-global-this -- the stripped preload can remove globalThis
const realm = global;
const { defineProperty, getOwnPropertyDescriptor } = Object;

async function evaluate({ file, id, nativeAlias }) {
  const url = `${ pathToFileURL(file).href }?evaluation=${ id }`;
  function load() { return import(url); }
  if (!nativeAlias) return observeModule(load, true);
  // Only the native reference and its print-through emulate a browser's non-enumerable self.
  const previous = getOwnPropertyDescriptor(realm, 'self');
  if (previous && !previous.configurable && realm.self === realm) return observeModule(load, true);
  defineProperty(realm, 'self', { value: realm, configurable: true, enumerable: false, writable: true });
  try {
    return await observeModule(load, true);
  } finally {
    if (previous) defineProperty(realm, 'self', previous);
    else delete realm.self;
  }
}

// Finish restoring this evaluation's globals before accepting the next module.
for await (const [request] of on(parentPort, 'message')) {
  if (request === null) break;
  let key;
  try {
    key = await evaluate(request);
  } catch (error) {
    // Failed realm restoration makes subsequent evaluations in this worker unreliable.
    throw new Error(`observation: ${ error?.message ?? error }`, { cause: error });
  }
  // eslint-disable-next-line unicorn/require-post-message-target-origin -- worker_threads accepts a transfer list
  parentPort.postMessage({ id: request.id, key });
}
parentPort.close();
