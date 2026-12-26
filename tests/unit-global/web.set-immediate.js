import { GLOBAL, NODE } from '../helpers/constants.js';
import { timeLimitedPromise } from '../helpers/helpers.js';

QUnit.test('setImmediate / clearImmediate', assert => {
  assert.isFunction(setImmediate, 'setImmediate is function');
  assert.isFunction(clearImmediate, 'clearImmediate is function');
  // Known Node 0.12-8 failures: some native timer functions have empty names.
  assert.name(setImmediate, 'setImmediate');
  assert.name(clearImmediate, 'clearImmediate');
  let called = false;

  const promise = timeLimitedPromise(1e3, resolve => {
    const id = setImmediate(() => {
      called = true;
      resolve();
    });
    if (GLOBAL.window && GLOBAL.origin && typeof GLOBAL.MessageEvent == 'function') {
      GLOBAL.dispatchEvent(new GLOBAL.MessageEvent('message', { data: String(id) }));
    }
  }).then(() => {
    assert.required('setImmediate works');
  }, () => {
    assert.avoid('setImmediate works');
  }).then(() => {
    return timeLimitedPromise(1e3, resolve => {
      setImmediate((a, b) => {
        resolve(a + b);
      }, 'a', 'b');
    });
  }).then(it => {
    assert.same(it, 'ab', 'setImmediate works with additional args');
  }, () => {
    assert.avoid('setImmediate works with additional args');
  }).then(() => {
    return timeLimitedPromise(50, resolve => {
      clearImmediate(setImmediate(resolve));
    });
  }).then(() => {
    assert.avoid('clearImmediate works');
  }, () => {
    assert.required('clearImmediate works');
  });

  assert.false(called, 'setImmediate is async');

  return promise;
});

if (GLOBAL.document && !NODE && !(GLOBAL.document.documentMode >= 10)) QUnit.test('setImmediate with a string handler', assert => {
  assert.notThrows(() => clearImmediate(setImmediate('(')), 'a cancelled string is never parsed');

  GLOBAL.coreJsImmediateResult = null;
  return timeLimitedPromise(1e3, resolve => {
    setImmediate('var coreJsImmediateResult = typeof arguments;', 1);
    setImmediate(resolve);
  }).then(() => {
    assert.same(GLOBAL.coreJsImmediateResult, 'undefined', 'runs in global scope without arguments');
    if (GLOBAL.document.documentMode < 9) GLOBAL.coreJsImmediateResult = undefined;
    else delete GLOBAL.coreJsImmediateResult;
  });
});
