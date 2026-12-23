import { checkNonThenableResults, checkThenableResults, createIterator, observableReturn } from '../helpers/helpers.js';
import { DESCRIPTORS, STRICT, STRICT_THIS } from '../helpers/constants.js';

import Promise from 'core-js-pure/es/promise';
import defineProperty from 'core-js-pure/es/object/define-property';
import AsyncIterator from 'core-js-pure/actual/async-iterator';

QUnit.test('AsyncIterator#find', assert => {
  const { find } = AsyncIterator.prototype;

  assert.isFunction(find);
  assert.arity(find, 1);
  assert.name(find, 'find');
  assert.nonEnumerable(AsyncIterator.prototype, 'find');

  const counters = [];

  return find.call(createIterator([2, 3, 4]), it => it % 2).then(result => {
    assert.same(result, 3, 'basic functionality, +');
    return find.call(createIterator([1, 2, 3]), it => it === 4);
  }).then(result => {
    assert.same(result, undefined, 'basic functionality, -');
    return find.call(createIterator([1, 2, 3]), (value, counter) => {
      counters.push(counter);
      return false;
    });
  }).then(() => {
    assert.arrayEqual(counters, [0, 1, 2], 'counter incremented');
    return find.call(createIterator([1]), function (arg, counter) {
      assert.same(this, STRICT_THIS, 'this');
      assert.same(arguments.length, 2, 'arguments length');
      assert.same(arg, 1, 'argument');
      assert.same(counter, 0, 'counter');
    });
  }).then(() => {
    return find.call(createIterator([1]), () => { throw 42; });
  }).then(() => {
    assert.avoid();
  }, error => {
    assert.same(error, 42, 'rejection on a callback error');
  }).then(() => {
    return find.call(
      createIterator([1], { return() { throw 43; } }),
      () => { throw 42; },
    );
  }).then(() => {
    assert.avoid();
  }, error => {
    assert.same(error, 42, 'rejection on a callback error even if return() throws');
  });
});

QUnit.test('AsyncIterator#find, closing the source', assert => {
  const { find } = AsyncIterator.prototype;
  const error = new Error('predicate');

  function closes(callback, message) {
    const iterator = createIterator([1, 2], observableReturn);
    return find.call(iterator, callback).then(() => {
      assert.avoid(message);
    }, error_ => {
      assert.same(error_, error, message);
      assert.same(iterator.returnCalls, 1, `${ message }: closed once`);
    });
  }

  return closes(() => { throw error; }, 'predicate exception').then(() => {
    return closes(() => Promise.reject(error), 'predicate rejection');
  }).then(() => {
    const iterator = createIterator([1, 2, 3], observableReturn);
    return find.call(iterator, it => it === 2).then(result => {
      assert.same(result, 2, 'match');
      assert.same(iterator.returnCalls, 1, 'match: closed once');
    });
  });
});

QUnit.test('AsyncIterator#find, results of the callback', assert => {
  const { find } = AsyncIterator.prototype;

  return Promise.all([
    find.call(createIterator([1, 2]), it => Promise.resolve(it === 2)).then(it => assert.same(it, 2, 'promise, match')),
    find.call(createIterator([1, 2]), () => Promise.resolve(false)).then(it => assert.same(it, undefined, 'promise, no match')),
    find.call(createIterator([1, 2]), () => ({})).then(it => assert.same(it, 1, 'object')),
  ]);
});

QUnit.test('AsyncIterator#find, thenable results of the callback', assert => {
  const { find } = AsyncIterator.prototype;
  return checkThenableResults(assert, (iterator, callback) => find.call(iterator, callback));
});

QUnit.test('AsyncIterator#find, non-thenable results of the callback', assert => {
  const { find } = AsyncIterator.prototype;
  return checkNonThenableResults(assert, (iterator, callback) => find.call(iterator, callback));
});

QUnit.test('AsyncIterator#find, rejection on validation errors', assert => {
  const { find } = AsyncIterator.prototype;
  const promises = [];

  // promise callbacks convert synchronous errors to rejections, so call the method outside of them
  function rejects(promise, Type) {
    promises.push(promise.then(() => assert.avoid(), error => assert.true(error instanceof Type)));
  }

  if (STRICT) {
    rejects(find.call(undefined, () => { /* empty */ }), TypeError);
    rejects(find.call(null, () => { /* empty */ }), TypeError);
  }

  rejects(find.call(createIterator([1]), undefined), TypeError);
  rejects(find.call(createIterator([1]), null), TypeError);
  rejects(find.call(createIterator([1]), {}), TypeError);

  if (DESCRIPTORS) {
    let read = false;
    const iterator = defineProperty({}, 'next', { get() {
      read = true;
      throw new RangeError();
    } });

    rejects(find.call(iterator, () => { /* empty */ }), RangeError);
    assert.true(read, '`next` is read synchronously');
    // the callback is validated before reading `next`
    rejects(find.call(iterator, {}), TypeError);
  }

  return Promise.all(promises);
});
