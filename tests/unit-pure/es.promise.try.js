import { DESCRIPTORS, STRICT, STRICT_CALL } from '../helpers/constants.js';
import { withIndexSetter } from '../helpers/helpers.js';
import $try from 'core-js-pure/es/promise/try';
import bind from 'core-js-pure/es/function/bind';
import defineProperty from 'core-js-pure/es/object/define-property';
import Promise from 'core-js-pure/es/promise';

QUnit.test('Promise.try', assert => {
  assert.isFunction(Promise.try);
  assert.arity(Promise.try, 1);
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
  assert.same($try(() => p), p, 'PromiseResolve inside, method from direct entry');
});

QUnit.test('Promise.try, result with `.constructor` of a promise', assert => {
  const object = { constructor: Promise.resolve().constructor };
  return Promise.try(() => object).then(it => {
    assert.same(it, object, 'not a promise');
  });
});

if (DESCRIPTORS) QUnit.test('Promise.try, result with inaccessible `.constructor`', assert => {
  const object = defineProperty({}, 'constructor', { get() { throw new Error(); } });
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
  SubPromise.resolve = bind(resolve, Promise);
  assert.true(promiseTry.call(SubPromise, () => 42) instanceof SubPromise, 'subclassing, `this` pattern');

  function FakePromise1() { /* empty */ }
  function FakePromise2(executor) {
    executor(null, () => { /* empty */ });
  }
  function FakePromise3(executor) {
    executor(() => { /* empty */ }, null);
  }
  FakePromise1.resolve = FakePromise2.resolve = FakePromise3.resolve = bind(resolve, Promise);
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

QUnit.test('Promise.try, method from direct entry, without constructor context', assert => {
  return $try(() => 123).then(it => {
    assert.same(it, 123, 'resolved with a correct value');
  });
});

QUnit.test('Promise.try, method from direct entry, with null context', assert => {
  return $try.call(null, () => 'foo').then(it => {
    assert.same(it, 'foo', 'resolved with a correct value');
  });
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
