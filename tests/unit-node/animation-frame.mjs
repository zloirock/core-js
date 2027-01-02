import assert from 'node:assert/strict';
import vm from 'node:vm';

const bundle = await fs.readFile(new URL('../../packages/core-js-bundle/index.js', import.meta.url), 'utf8');

// An engine with the given globals and a clock that the tests move.
function load(globals) {
  const timers = [];
  const context = vm.createContext({
    setTimeout(callback, delay) { timers.push({ callback, delay }); },
    ...globals,
  });
  vm.runInContext(bundle, context);
  timers.length = 0;
  return { context: vm.runInContext('globalThis', context), timers };
}

let time = 1000;
const performance = { now() { return time; } };

// Timers keep a pace of 60 frames per second.
{
  const { context, timers } = load({ performance });
  const calls = [];
  function loop(now) {
    calls.push(now);
    time += 4;
    context.requestAnimationFrame(loop);
  }
  context.requestAnimationFrame(loop);
  context.requestAnimationFrame(now => calls.push(now));
  assert.equal(timers.length, 1, 'one timer per frame');
  timers.shift().callback();
  assert.deepEqual(calls, [1000, 1000]);
  assert.equal(timers.length, 1);
  assert.equal(Math.round(timers[0].delay), 13, 'the time of callbacks does not slow the pace');
  time = 1030;
  timers.shift().callback();
  assert.deepEqual(calls, [1000, 1000, 1030]);
  assert.equal(timers[0].delay, 0, 'catches up after a late timer');
  time = 1040;
  timers.shift().callback();
  assert.equal(Math.round(timers[0].delay), 7, 'and returns to the pace');
  time = 2000;
  timers.shift().callback();
  assert.equal(timers[0].delay, 0, 'does not repeat the frames missed in a pause');
  time = 2004;
  timers.shift().callback();
  assert.equal(Math.round(timers[0].delay), 13);
}

// The system clock can be moved back.
{
  time = 1000;
  const { context, timers } = load({ performance });
  context.requestAnimationFrame(() => { /* empty */ });
  timers.shift().callback();
  time = 0;
  context.requestAnimationFrame(() => { /* empty */ });
  assert.equal(timers[0].delay, 1000 / 60);
}

// An error does not prevent the remaining callbacks.
{
  const { context, timers } = load({ performance });
  const error = new Error('callback');
  let called = false;
  context.requestAnimationFrame(() => { throw error; });
  context.requestAnimationFrame(() => { called = true; });
  timers.shift().callback();
  assert.ok(called);
  assert.throws(timers.shift().callback, it => it === error);
}

// Prefixed versions only schedule frames.
for (const prefixed of ['webkitRequestAnimationFrame', 'mozRequestAnimationFrame']) {
  const frames = [];
  const { context, timers } = load({
    performance,
    [prefixed](frame) {
      assert.equal(this, context);
      frames.push(frame);
    },
  });
  const calls = [];
  time = 1000;
  const handle = context.requestAnimationFrame(() => calls.push('cancelled'));
  context.requestAnimationFrame(now => calls.push(now));
  context.cancelAnimationFrame(handle);
  assert.equal(timers.length, 0);
  assert.equal(frames.length, 1);
  frames.shift()(5);
  assert.deepEqual(calls, [1000]);
}

// A native pair stays in place. One half of it is replaced, since handles of two implementations can't be mixed.
{
  function requestAnimationFrame() { /* empty */ }
  function cancelAnimationFrame() { /* empty */ }
  assert.equal(load({ requestAnimationFrame, cancelAnimationFrame }).context.requestAnimationFrame, requestAnimationFrame);
  assert.notEqual(load({ requestAnimationFrame }).context.requestAnimationFrame, requestAnimationFrame);
}
