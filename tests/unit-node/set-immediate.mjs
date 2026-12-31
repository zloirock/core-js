import assert from 'node:assert/strict';
import { Script } from 'node:vm';

const bundle = new Script(await fs.readFile(new URL('../../packages/core-js-bundle/index.js', import.meta.url), 'utf8'));
const location = { protocol: 'https:', host: 'example.com' };

// Node contexts such as Jest with jsdom can expose window messaging without setImmediate.
for (const host of [{ process }, { navigator: { userAgent: 'Node.js/26' } }]) {
  const events = [];
  const context = {
    ...host,
    setTimeout,
    location,
    MessageChannel: assert.fail,
    addEventListener: assert.fail,
    postMessage() { events.push('message'); },
  };
  bundle.runInNewContext(context);
  const { setImmediate } = context;
  await new Promise(resolve => {
    setImmediate(async () => {
      setImmediate(() => {
        events.push('nested');
        resolve();
      });
      await Promise.resolve();
      events.push('promise');
    });
  });
  assert.deepEqual(events, ['promise', 'nested']);

  // Bound the loop so a scheduler that starves timers fails instead of hanging.
  let fired = false;
  let polls = 0;
  let timer;
  await new Promise(resolve => {
    setImmediate(function poll() {
      if (!polls) timer = setTimeout(() => { fired = true; }, 1);
      if (fired || ++polls === 1000) resolve();
      else setImmediate(poll);
    });
  });
  clearTimeout(timer);
  assert.ok(fired);
}

// Without a usable timer, Node has nextTick and other hosts have their own schedulers.
let listener;
for (const context of [
  { process },
  { process, setTimeout: {} },
  { Dispatch: { now: setTimeout } },
  {
    location,
    addEventListener(type, handler) { listener = handler; },
    postMessage(data) { setTimeout(() => listener({ data }), 0); },
  },
]) {
  bundle.runInNewContext(context);
  assert.equal(await new Promise(resolve => context.setImmediate(resolve, 42)), 42);
}
