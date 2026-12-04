import { createIterator, nativeSubclass } from '../helpers/helpers.js';

import Symbol from 'core-js-pure/es/symbol';
import Iterator from 'core-js-pure/es/iterator';
import getPrototypeOf from 'core-js-pure/es/object/get-prototype-of';

QUnit.test('Iterator', assert => {
  assert.isFunction(Iterator);
  assert.arity(Iterator, 0);
  assert.name(Iterator, 'Iterator');

  assert.true(Iterator.from(createIterator([1, 2, 3])) instanceof Iterator, 'From Proxy');

  if (nativeSubclass) {
    const Sub = nativeSubclass(Iterator);
    assert.true(new Sub() instanceof Iterator, 'abstract constructor');
  }

  assert.throws(() => new Iterator(), 'direct constructor throws');
  // eslint-disable-next-line sonarjs/inconsistent-function-call -- required for testing
  assert.throws(() => Iterator(), 'throws w/o `new`');
});

QUnit.test('Iterator#constructor', assert => {
  assert.same(Iterator.prototype.constructor, Iterator, 'Iterator#constructor is Iterator');
  assert.same(Iterator.from(createIterator([])).constructor, Iterator, 'Iterator instance inherits constructor');
});

QUnit.test('Iterator#@@toStringTag', assert => {
  assert.same(Iterator.prototype[Symbol.toStringTag], 'Iterator', 'Iterator::@@toStringTag is `Iterator`');
  const helper = Iterator.from(createIterator([])).drop(1);
  assert.same(helper[Symbol.toStringTag], 'Iterator Helper', 'tag of helpers');
  assert.nonWritable(getPrototypeOf(helper), Symbol.toStringTag);
});
