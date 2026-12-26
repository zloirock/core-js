import { GLOBAL, NODE_VERSION } from '../helpers/constants.js';
import { timeLimitedPromise } from '../helpers/helpers.js';

QUnit.test('setTimeout / clearTimeout', assert => {
  assert.isFunction(setTimeout, 'setTimeout is function');
  assert.isFunction(clearTimeout, 'clearTimeout is function');
  // NodeJS named setTimeout in 8.0 and clearTimeout in 10.1.
  if (!NODE_VERSION || NODE_VERSION >= 800) assert.name(setTimeout, 'setTimeout');
  if (!NODE_VERSION || NODE_VERSION >= 1001) assert.name(clearTimeout, 'clearTimeout');

  let cancelledTimerRan = false;
  clearTimeout(setTimeout(() => { cancelledTimerRan = true; }, 10));

  return timeLimitedPromise(1e3, resolve => {
    setTimeout((a, b) => { resolve(a + b); }, 30, 'a', 'b');
  }).then(it => {
    assert.same(it, 'ab', 'setTimeout works with additional args');
    assert.false(cancelledTimerRan, 'clearTimeout prevents the callback');
  });
});

if (GLOBAL.document?.documentMode <= 9) QUnit.test('setTimeout with a string handler', assert => {
  // eslint-disable-next-line no-implied-eval -- test string handlers
  assert.notThrows(() => clearTimeout(setTimeout('(', 10, 1)), 'a cancelled string is never parsed');

  GLOBAL.coreJsTimeoutResult = null;
  return timeLimitedPromise(1e3, resolve => {
    // eslint-disable-next-line no-implied-eval -- test string handlers
    setTimeout('var coreJsTimeoutResult = typeof arguments;', 5, 1);
    setTimeout(resolve, 30);
  }).then(() => {
    assert.same(GLOBAL.coreJsTimeoutResult, 'undefined', 'runs in global scope without arguments');
    if (GLOBAL.document.documentMode < 9) GLOBAL.coreJsTimeoutResult = undefined;
    else delete GLOBAL.coreJsTimeoutResult;
  });
});
