import { DESCRIPTORS } from '../helpers/constants.js';

QUnit.test('Promise#finally', assert => {
  assert.isFunction(Promise.prototype.finally);
  assert.arity(Promise.prototype.finally, 1);
  assert.looksNative(Promise.prototype.finally);
  assert.nonEnumerable(Promise.prototype, 'finally');
  assert.true(Promise.resolve(42).finally(() => { /* empty */ }) instanceof Promise, 'returns a promise');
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

QUnit.test('Promise#finally, onFinally result with `.constructor` of a promise', assert => {
  return Promise.resolve(42).finally(() => ({ constructor: Promise.resolve().constructor })).then(it => {
    assert.same(it, 42, 'resolved with a correct value');
  });
});

if (DESCRIPTORS) QUnit.test('Promise#finally, onFinally result with inaccessible `.constructor`', assert => {
  const object = Object.defineProperty({}, 'constructor', { get() { throw new Error(); } });
  return Promise.resolve(42).finally(() => object).then(it => {
    assert.same(it, 42, 'resolved with a correct value');
  });
});

const promise = (() => {
  try {
    return Function('return (async function () { /* empty */ })()')();
  } catch { /* empty */ }
})();

if (promise) QUnit.test('Native Promise, maybe patched', assert => {
  assert.isFunction(promise.finally);
  assert.arity(promise.finally, 1);
  assert.looksNative(promise.finally);
  assert.same(promise.finally, Promise.prototype.finally, 'the same method');
  const pending = Function('return (async function () { await { then: function () { /* empty */ } }; })()')();
  function empty() { /* empty */ }
  assert.true(promise.finally(empty) instanceof Promise, '`.finally` returns `Promise` instance #1');
  assert.true(pending.finally(empty) instanceof Promise, '`.finally` returns `Promise` instance #2');
});
