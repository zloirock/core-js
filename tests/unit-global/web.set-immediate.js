import { GLOBAL, NODE, NODE_VERSION } from '../helpers/constants.js';
import { timeLimitedPromise } from '../helpers/helpers.js';

QUnit.test('setImmediate / clearImmediate', assert => {
  assert.isFunction(setImmediate, 'setImmediate is function');
  assert.isFunction(clearImmediate, 'clearImmediate is function');
  // NodeJS added anonymous immediates in 0.9.1. Earlier versions use the polyfill.
  const nativeImmediate = NODE_VERSION >= 9 && GLOBAL.process.versions.node !== '0.9.0';
  if (!nativeImmediate || NODE_VERSION >= 800) assert.name(setImmediate, 'setImmediate');
  if (!nativeImmediate || NODE_VERSION >= 1001) assert.name(clearImmediate, 'clearImmediate');

  let called = false;
  let cancelledTaskRan = false;
  clearImmediate(setImmediate(() => { cancelledTaskRan = true; }));

  const promise = timeLimitedPromise(1e3, resolve => {
    const id = setImmediate(() => {
      called = true;
      resolve();
    });
    if (GLOBAL.window && GLOBAL.origin && typeof GLOBAL.MessageEvent == 'function') {
      GLOBAL.dispatchEvent(new GLOBAL.MessageEvent('message', { data: String(id) }));
    }
  }).then(() => {
    assert.false(cancelledTaskRan, 'clearImmediate prevents the callback');
    return timeLimitedPromise(1e3, resolve => {
      setImmediate((a, b) => {
        resolve(a + b);
      }, 'a', 'b');
    });
  }).then(it => {
    assert.same(it, 'ab', 'setImmediate works with additional args');
  });

  assert.false(called, 'setImmediate is async');

  return promise;
});

if (GLOBAL.document && !NODE) QUnit.test('setImmediate order', assert => {
  const order = [];
  return timeLimitedPromise(1e3, resolve => {
    Promise.resolve(1).then(value => order.push(value));
    setImmediate(() => order.push(2));
    setImmediate(() => {
      order.push(3);
      resolve();
    });
  }).then(() => {
    assert.deepEqual(order, [1, 2, 3], 'pending promise reaction, then immediates in order');
  });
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
