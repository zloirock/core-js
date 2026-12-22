import { checkIteratorNextReadOnce, checkIteratorStepErrorsAsync, checkPrimitiveIterable, createIterable } from '../helpers/helpers.js';

import bind from 'core-js-pure/es/function/bind';
import getIteratorMethod from 'core-js-pure/es/get-iterator-method';
import Promise from 'core-js-pure/es/promise';
import Symbol from 'core-js-pure/es/symbol';

QUnit.test('Promise.race', assert => {
  const { race } = Promise;
  assert.isFunction(race);
  assert.arity(race, 1);
  assert.name(race, 'race');
  assert.true(Promise.race([]) instanceof Promise, 'returns a promise');
});

QUnit.test('Promise.race, resolved', assert => {
  return Promise.race([
    Promise.resolve(1),
    Promise.resolve(2),
  ]).then(it => {
    assert.same(it, 1, 'resolved with a correct value');
  });
});

QUnit.test('Promise.race, resolved with rejection', assert => {
  return Promise.race([
    Promise.reject(1),
    Promise.resolve(2),
  ]).then(() => {
    assert.avoid();
  }, error => {
    assert.same(error, 1, 'rejected with a correct value');
  });
});

QUnit.test('Promise.race, resolved with timeouts', assert => {
  let timer;
  return Promise.race([
    new Promise(resolve => {
      timer = setTimeout(() => resolve(1), 50);
    }),
    Promise.resolve(2),
  ]).then(it => {
    // the delayed arm loses by design, and an armed timer keeps node alive for its whole delay
    clearTimeout(timer);
    assert.same(it, 2, 'keeps correct mapping, even with delays');
  });
});

QUnit.test('Promise.race, subclassing', assert => {
  const { race, resolve } = Promise;
  function SubPromise(executor) {
    executor(() => { /* empty */ }, () => { /* empty */ });
  }
  SubPromise.resolve = bind(resolve, Promise);
  assert.true(race.call(SubPromise, [1, 2, 3]) instanceof SubPromise, 'subclassing, `this` pattern');

  function FakePromise1() { /* empty */ }
  function FakePromise2(executor) {
    executor(null, () => { /* empty */ });
  }
  function FakePromise3(executor) {
    executor(() => { /* empty */ }, null);
  }
  FakePromise1.resolve = FakePromise2.resolve = FakePromise3.resolve = bind(resolve, Promise);
  assert.throws(() => {
    race.call(FakePromise1, [1, 2, 3]);
  }, 'NewPromiseCapability validations, #1');
  assert.throws(() => {
    race.call(FakePromise2, [1, 2, 3]);
  }, 'NewPromiseCapability validations, #2');
  assert.throws(() => {
    race.call(FakePromise3, [1, 2, 3]);
  }, 'NewPromiseCapability validations, #3');
});

QUnit.test('Promise.race, iterables', assert => {
  const iterable = createIterable([1, 2, 3]);
  Promise.race(iterable).catch(() => { /* empty */ });
  assert.true(iterable.received, 'works with iterables: iterator received');
  assert.true(iterable.called, 'works with iterables: next called');
});

QUnit.test('Promise.race, iterables 2', assert => {
  const array = [];
  let done = false;
  // eslint-disable-next-line es/no-nonstandard-array-prototype-properties -- legacy FF case
  array['@@iterator'] = undefined;
  array[Symbol.iterator] = function () {
    done = true;
    return getIteratorMethod([]).call(this);
  };
  Promise.race(array);
  assert.true(done);
});

QUnit.test('Promise.race, iterator closing', assert => {
  const { resolve } = Promise;
  const expectedError = new Error();
  let done = false;
  let promise;
  Promise.resolve = function () {
    throw expectedError;
  };
  try {
    promise = Promise.race(createIterable([1, 2, 3], {
      return() {
        done = true;
      },
    }));
  } finally {
    Promise.resolve = resolve;
  }
  assert.true(done, 'iteration closing');
  return promise.then(() => {
    assert.avoid();
  }, error => {
    assert.same(error, expectedError, 'rejected with the error after closing the iterator');
  });
});

QUnit.test('Promise.race, without constructor context', assert => {
  const { race } = Promise;
  assert.throws(() => race([]), TypeError, 'Throws if called without a constructor context');
  assert.throws(() => race.call(null, []), TypeError, 'Throws if called with null as this');
});

QUnit.test('Promise.race, abrupt iterator steps', assert => {
  return checkIteratorStepErrorsAsync(assert, iterable => Promise.race(iterable));
});

QUnit.test('Promise.race, iterator protocol', assert => {
  checkPrimitiveIterable(assert, iterable => Promise.race(iterable));
  checkIteratorNextReadOnce(assert, iterable => Promise.race(iterable));
});
