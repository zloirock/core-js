import { DESCRIPTORS, GLOBAL, NATIVE_PROMISE_FINALLY } from '../helpers/constants.js';
import defineProperty from 'core-js-pure/es/object/define-property';
import Promise from 'core-js-pure/es/promise';

QUnit.test('Promise#finally', assert => {
  assert.isFunction(Promise.prototype.finally);
  assert.arity(Promise.prototype.finally, 1);
  assert.nonEnumerable(Promise.prototype, 'finally');
  assert.true(Promise.resolve(42).finally(() => { /* empty */ }) instanceof Promise, 'returns a promise');
  let generic = true;
  try {
    // eslint-disable-next-line unicorn/no-thenable -- required for testing
    NATIVE_PROMISE_FINALLY?.call({ then() { /* empty */ } });
  } catch {
    generic = false;
  }
  // non-generic native method of Safari 11.1-13.0 is replaced, https://bugs.webkit.org/show_bug.cgi?id=200829
  if (generic) assert.same(GLOBAL.Promise?.prototype?.finally, NATIVE_PROMISE_FINALLY, 'does not change the native method');
});

QUnit.test('Promise#finally, resolved', assert => {
  let called = 0;
  let argument = null;
  return Promise.resolve(42).finally(it => {
    called++;
    argument = it;
  }).then(it => {
    assert.same(it, 42, 'resolved with a correct value');
    assert.same(called, 1, 'onFinally function called one time');
    assert.same(argument, undefined, 'onFinally function called with a correct argument');
  });
});

QUnit.test('Promise#finally, rejected', assert => {
  let called = 0;
  let argument = null;
  return Promise.reject(42).finally(it => {
    called++;
    argument = it;
  }).then(() => {
    assert.avoid();
  }, error => {
    assert.same(error, 42, 'rejected with the original reason');
    assert.same(called, 1, 'onFinally function called one time');
    assert.same(argument, undefined, 'onFinally function called with a correct argument');
  });
});

QUnit.test('Promise#finally, called on a non-promise', assert => {
  let called = 0;
  // eslint-disable-next-line unicorn/no-thenable -- required for testing
  const thenable = { constructor: Promise, then: onFulfilled => Promise.resolve(onFulfilled(42)) };
  return Promise.prototype.finally.call(thenable, () => { called++; }).then(it => {
    assert.same(it, 42, 'resolved with a correct value');
    assert.same(called, 1, 'onFinally function called one time');
  });
});

// native methods of some engines, for example, Safari 13.1 and 27, call `then` of such promises with 2 functions
if (Promise.prototype !== GLOBAL.Promise?.prototype) QUnit.test('Promise#finally, onFinally returns a promise of the same constructor', assert => {
  const promise = Promise.resolve(1);
  const { then } = promise;
  const handlers = [];
  // eslint-disable-next-line unicorn/no-thenable -- required for testing
  promise.then = function (onFulfilled, onRejected) {
    handlers.push(onRejected);
    return then.call(this, onFulfilled, onRejected);
  };
  return Promise.resolve(42).finally(() => promise).then(it => {
    assert.same(it, 42, 'resolved with a correct value');
    assert.arrayEqual(handlers, [undefined], 'the promise is not wrapped');
  });
});

QUnit.test('Promise#finally, onFinally result with `.constructor` of a promise', assert => {
  return Promise.resolve(42).finally(() => ({ constructor: Promise.resolve().constructor })).then(it => {
    assert.same(it, 42, 'resolved with a correct value');
  });
});

if (DESCRIPTORS) QUnit.test('Promise#finally, onFinally result with inaccessible `.constructor`', assert => {
  const object = defineProperty({}, 'constructor', { get() { throw new Error(); } });
  return Promise.resolve(42).finally(() => object).then(it => {
    assert.same(it, 42, 'resolved with a correct value');
  });
});
