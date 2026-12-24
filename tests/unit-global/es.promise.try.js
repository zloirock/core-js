import { DESCRIPTORS, STRICT, STRICT_CALL } from '../helpers/constants.js';
import { withIndexSetter } from '../helpers/helpers.js';

QUnit.test('Promise.try', assert => {
  assert.isFunction(Promise.try);
  assert.arity(Promise.try, 1);
  assert.looksNative(Promise.try);
  assert.nonEnumerable(Promise, 'try');
  assert.true(Promise.try(() => 42) instanceof Promise, 'returns a promise');
});

QUnit.test('Promise.try, resolved', assert => {
  return Promise.try(() => 42).then(it => {
    assert.same(it, 42, 'resolved with a correct value');
  });
});

QUnit.test('Promise.try, resolved, with args', assert => {
  return Promise.try((a, b) => Promise.resolve(a + b), 1, 2).then(it => {
    assert.same(it, 3, 'resolved with a correct value');
  });
});

QUnit.test('Promise.try, resolved, PromiseResolve inside', assert => {
  const p = Promise.resolve();
  assert.same(Promise.try(() => p), p, 'PromiseResolve inside');
});

QUnit.test('Promise.try, result with `.constructor` of a promise', assert => {
  const object = { constructor: Promise };
  return Promise.try(() => object).then(it => {
    assert.same(it, object, 'not a promise');
  });
});

if (DESCRIPTORS) QUnit.test('Promise.try, result with inaccessible `.constructor`', assert => {
  const object = Object.defineProperty({}, 'constructor', { get() { throw new Error(); } });
  return Promise.try(() => object).then(it => {
    assert.same(it, object, 'resolved with a correct value');
  });
});

QUnit.test('Promise.try, rejected', assert => {
  return Promise.try(() => {
    throw new Error();
  }).then(() => {
    assert.avoid();
  }, () => {
    assert.required('rejected as expected');
  });
});

QUnit.test('Promise.try, subclassing', assert => {
  const { try: promiseTry, resolve } = Promise;
  function SubPromise(executor) {
    executor(() => { /* empty */ }, () => { /* empty */ });
  }
  SubPromise.resolve = resolve.bind(Promise);
  assert.true(promiseTry.call(SubPromise, () => 42) instanceof SubPromise, 'subclassing, `this` pattern');

  function FakePromise1() { /* empty */ }
  function FakePromise2(executor) {
    executor(null, () => { /* empty */ });
  }
  function FakePromise3(executor) {
    executor(() => { /* empty */ }, null);
  }
  FakePromise1.resolve = FakePromise2.resolve = FakePromise3.resolve = resolve.bind(Promise);
  assert.throws(() => {
    promiseTry.call(FakePromise1, () => 42);
  }, 'NewPromiseCapability validations, #1');
  assert.throws(() => {
    promiseTry.call(FakePromise2, () => 42);
  }, 'NewPromiseCapability validations, #2');
  assert.throws(() => {
    promiseTry.call(FakePromise3, () => 42);
  }, 'NewPromiseCapability validations, #3');
});

QUnit.test('Promise.try, without constructor context', assert => {
  const { try: promiseTry } = Promise;
  let called = false;
  function callback() {
    called = true;
  }
  assert.throws(() => promiseTry.call(null, callback), TypeError, 'Throws if called with null as this');
  if (STRICT_CALL) assert.false(called, 'does not call the callback with null as this');
  called = false;
  assert.throws(() => promiseTry(callback), TypeError, 'Throws if called without a constructor context');
  assert.throws(() => promiseTry.call(1, callback), TypeError, 'Throws if called with a primitive as this');
  if (STRICT) assert.false(called, 'does not call the callback without an object as this');
  called = false;
  assert.throws(() => promiseTry.call({}, callback), TypeError, 'Throws if called with a non-constructor object as this');
  assert.true(called, 'calls the callback with an object as this');
});

if (DESCRIPTORS) QUnit.test('Promise.try copies arguments over inherited setters', assert => {
  const result = withIndexSetter(assert, install => {
    install();
    return Promise.try((a, b) => {
      // Only observe the argument copy, not the task queue used to resolve the promise.
      delete Object.prototype[1];
      return a + b;
    }, 1, 2);
  });
  return result.then(value => assert.same(value, 3));
});
