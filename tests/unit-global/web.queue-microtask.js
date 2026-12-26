import { NODE, DENO, BUN, HAS_FALSY_CALLABLE } from '../helpers/constants.js';
import { timeLimitedPromise } from '../helpers/helpers.js';

// Deno 1.x implements this API in JavaScript without native-looking source strings.
QUnit.test('queueMicrotask', assert => {
  assert.isFunction(queueMicrotask);
  assert.arity(queueMicrotask, 1);
  assert.name(queueMicrotask, 'queueMicrotask');
  if (!NODE && !DENO) assert.looksNative(queueMicrotask);

  assert.throws(() => queueMicrotask(), TypeError, 'missing callback');
  assert.throws(() => queueMicrotask(null), TypeError, 'non-callable callback');

  const order = [];
  return timeLimitedPromise(3e3, resolve => {
    if (HAS_FALSY_CALLABLE) queueMicrotask(document.all);
    queueMicrotask(() => {
      order.push(1);
      queueMicrotask(() => {
        order.push(3);
        resolve();
      });
    });
    queueMicrotask(() => order.push(2));
    assert.same(order.length, 0, 'async');
  }).then(() => {
    assert.deepEqual(order, [1, 2, 3], 'nested microtasks follow pending microtasks');
  });
});

// Old browsers without a microtask queue may have to use a timer.
if (NODE || DENO || BUN) QUnit.test('queueMicrotask runs before an earlier timer', assert => {
  let called = false;
  return timeLimitedPromise(1e3, resolve => {
    setTimeout(() => resolve(called), 0);
    queueMicrotask(() => { called = true; });
  }).then(it => {
    assert.true(it);
  });
});
