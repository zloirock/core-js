import { GLOBAL } from '../helpers/constants.js';
import { timeLimitedPromise } from '../helpers/helpers.js';

QUnit.test('setInterval / clearInterval', assert => {
  assert.isFunction(setInterval, 'setInterval is function');
  assert.isFunction(clearInterval, 'clearInterval is function');
  // Known Node 0.12-8 failures: some native timer functions have empty names.
  assert.name(setInterval, 'setInterval');
  assert.name(clearInterval, 'clearInterval');

  return timeLimitedPromise(1e4, (resolve, reject) => {
    let i = 0;
    const interval = setInterval((a, b) => {
      if (a + b !== 'ab' || i > 2) reject({ a, b, i });
      if (i++ === 2) {
        clearInterval(interval);
        setTimeout(resolve, 30);
      }
    }, 5, 'a', 'b');
  }).then(() => {
    assert.required('setInterval & clearInterval works with additional args');
  }, (error = {}) => {
    assert.avoid(`setInterval & clearInterval works with additional args: ${ error.a }, ${ error.b }, times: ${ error.i }`);
  });
});

if (GLOBAL.document?.documentMode <= 9) QUnit.test('setInterval with a string handler', assert => {
  // eslint-disable-next-line no-implied-eval -- test string handlers
  assert.notThrows(() => clearInterval(setInterval('(', 10, 1)), 'a cancelled string is never parsed');

  GLOBAL.coreJsIntervalResult = null;
  return timeLimitedPromise(1e3, resolve => {
    // eslint-disable-next-line no-implied-eval -- test string handlers
    const interval = setInterval('var coreJsIntervalResult = typeof arguments;', 5, 1);
    setTimeout(() => {
      clearInterval(interval);
      resolve();
    }, 30);
  }).then(() => {
    assert.same(GLOBAL.coreJsIntervalResult, 'undefined', 'runs in global scope without arguments');
    if (GLOBAL.document.documentMode < 9) GLOBAL.coreJsIntervalResult = undefined;
    else delete GLOBAL.coreJsIntervalResult;
  });
});
