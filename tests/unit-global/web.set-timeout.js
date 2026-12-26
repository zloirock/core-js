import { GLOBAL } from '../helpers/constants.js';
import { timeLimitedPromise } from '../helpers/helpers.js';

QUnit.test('setTimeout / clearTimeout', assert => {
  assert.isFunction(setTimeout, 'setTimeout is function');
  assert.isFunction(clearTimeout, 'clearTimeout is function');
  // Known Node 0.12-8 failures: some native timer functions have empty names.
  assert.name(setTimeout, 'setTimeout');
  assert.name(clearTimeout, 'clearTimeout');

  return timeLimitedPromise(1e3, resolve => {
    setTimeout((a, b) => { resolve(a + b); }, 10, 'a', 'b');
  }).then(it => {
    assert.same(it, 'ab', 'setTimeout works with additional args');
  }, () => {
    assert.avoid('setTimeout works with additional args');
  }).then(() => {
    return timeLimitedPromise(50, resolve => {
      clearTimeout(setTimeout(resolve, 10));
    });
  }).then(() => {
    assert.avoid('clearTimeout works with wrapped setTimeout');
  }, () => {
    assert.required('clearTimeout works with wrapped setTimeout');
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
