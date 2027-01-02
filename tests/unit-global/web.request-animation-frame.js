import { BUN, DENO, GLOBAL, NODE } from '../helpers/constants.js';
import { timeLimitedPromise } from '../helpers/helpers.js';

QUnit.test('requestAnimationFrame / cancelAnimationFrame', assert => {
  assert.isFunction(requestAnimationFrame);
  assert.isFunction(cancelAnimationFrame);
  assert.arity(requestAnimationFrame, 1);
  assert.arity(cancelAnimationFrame, 1);
  assert.name(requestAnimationFrame, 'requestAnimationFrame');
  assert.name(cancelAnimationFrame, 'cancelAnimationFrame');
  assert.looksNative(requestAnimationFrame);
  assert.looksNative(cancelAnimationFrame);

  // These engines have no native version.
  if (NODE || DENO || BUN) {
    assert.enumerable(GLOBAL, 'requestAnimationFrame');
    assert.enumerable(GLOBAL, 'cancelAnimationFrame');
    assert.throws(() => requestAnimationFrame(), TypeError, 'missing callback');
    assert.throws(() => requestAnimationFrame(null), TypeError, 'non-callable callback');
    assert.throws(() => cancelAnimationFrame(), TypeError, 'missing handle');
  }

  const calls = [];
  let cancelled = false;
  const unused = requestAnimationFrame(() => { cancelled = true; });
  const first = requestAnimationFrame(() => { /* empty */ });
  assert.same(typeof first, 'number', 'returns a number');
  assert.true(first > 0, 'the handle is positive');
  assert.notSame(first, unused, 'handles are different');
  assert.same(cancelAnimationFrame(unused), undefined, 'cancelAnimationFrame returns undefined');
  assert.notThrows(() => cancelAnimationFrame(unused), 'repeated cancellation');
  assert.notThrows(() => cancelAnimationFrame(0), 'unknown handle');

  return timeLimitedPromise(3e3, resolve => {
    requestAnimationFrame((...args) => {
      calls.push(['first', args]);
      cancelAnimationFrame(sameFrame);
      requestAnimationFrame(time => {
        calls.push(['next', [time]]);
        resolve();
      });
    });
    const sameFrame = requestAnimationFrame(() => { cancelled = true; });
    requestAnimationFrame((...args) => { calls.push(['second', args]); });
    assert.same(calls.length, 0, 'async');
  }).then(() => {
    assert.false(cancelled, 'cancelled callbacks are not called');
    assert.same(calls.length, 3, 'each callback is called once');
    const [[name1, args1], [name2, args2], [name3, args3]] = calls;
    assert.same(name1, 'first', 'order #1');
    assert.same(name2, 'second', 'order #2');
    assert.same(name3, 'next', 'a nested request waits for the next frame');
    assert.same(args1.length, 1, 'passes one argument');
    assert.same(typeof args1[0], 'number', 'passes time');
    assert.same(args2[0], args1[0], 'callbacks of one frame get the same time');
    assert.true(args3[0] >= args1[0], 'time of the next frame is not earlier');
  });
});
