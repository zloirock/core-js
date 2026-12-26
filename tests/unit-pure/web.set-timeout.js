import { GLOBAL } from '../helpers/constants.js';
import { timeLimitedPromise } from '../helpers/helpers.js';

import setTimeout from 'core-js-pure/stable/set-timeout';

QUnit.test('setTimeout / clearTimeout', assert => {
  assert.isFunction(setTimeout, 'setTimeout is function');
  assert.isFunction(clearTimeout, 'clearTimeout is function');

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
  assert.notThrows(() => clearTimeout(setTimeout('(', 10, 1)), 'a cancelled string is never parsed');

  GLOBAL.coreJsTimeoutResult = null;
  return timeLimitedPromise(1e3, resolve => {
    setTimeout('var coreJsTimeoutResult = typeof arguments;', 5, 1);
    setTimeout(resolve, 30);
  }).then(() => {
    assert.same(GLOBAL.coreJsTimeoutResult, 'undefined', 'runs in global scope without arguments');
    if (GLOBAL.document.documentMode < 9) GLOBAL.coreJsTimeoutResult = undefined;
    else delete GLOBAL.coreJsTimeoutResult;
  });
});
