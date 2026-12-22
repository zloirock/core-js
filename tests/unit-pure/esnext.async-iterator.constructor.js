import { NativeAsyncIteratorPrototype } from '../helpers/constants.js';
import { nativeSubclass } from '../helpers/helpers.js';

import Symbol from 'core-js-pure/es/symbol';
import getPrototypeOf from 'core-js-pure/es/object/get-prototype-of';

import AsyncIterator from 'core-js-pure/actual/async-iterator';

QUnit.test('AsyncIterator', assert => {
  assert.isFunction(AsyncIterator);
  assert.arity(AsyncIterator, 0);
  assert.name(AsyncIterator, 'AsyncIterator');

  if (NativeAsyncIteratorPrototype) {
    assert.same(getPrototypeOf(AsyncIterator.prototype), NativeAsyncIteratorPrototype, 'inherits from native %AsyncIteratorPrototype%');
  }

  assert.true(AsyncIterator.from([1, 2, 3]) instanceof AsyncIterator, 'Async From Proxy');
  assert.true(AsyncIterator.from([1, 2, 3]).drop(1) instanceof AsyncIterator, 'Async Drop Proxy');

  if (nativeSubclass) {
    const Sub = nativeSubclass(AsyncIterator);
    assert.true(new Sub() instanceof AsyncIterator, 'abstract constructor');
  }

  assert.throws(() => new AsyncIterator(), 'direct constructor throws');
  // eslint-disable-next-line sonarjs/inconsistent-function-call -- required for testing
  assert.throws(() => AsyncIterator(), 'throws w/o `new`');
});

QUnit.test('AsyncIterator#constructor', assert => {
  assert.same(AsyncIterator.prototype.constructor, AsyncIterator, 'AsyncIterator#constructor is AsyncIterator');
});

QUnit.test('AsyncIterator#@@toStringTag', assert => {
  assert.same(AsyncIterator.prototype[Symbol.toStringTag], 'Async Iterator', 'AsyncIterator::@@toStringTag is `Async Iterator`');
  const helper = AsyncIterator.from([]).drop(1);
  assert.same(helper[Symbol.toStringTag], 'Async Iterator Helper', 'tag of helpers');
  assert.nonWritable(getPrototypeOf(helper), Symbol.toStringTag);
});
