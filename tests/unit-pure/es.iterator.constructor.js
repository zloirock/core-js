import { DESCRIPTORS } from '../helpers/constants.js';
import { createIterator, nativeSubclass } from '../helpers/helpers.js';

import Symbol from 'core-js-pure/es/symbol';
import Iterator from 'core-js-pure/es/iterator';
import create from 'core-js-pure/es/object/create';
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

if (DESCRIPTORS) QUnit.test('Iterator.prototype setters', assert => {
  const { prototype } = Iterator;
  for (const key of ['constructor', Symbol.toStringTag]) {
    const value = prototype[key];
    const heir = create(prototype);
    heir[key] = 1;
    assert.same(heir[key], 1, 'creates an own property of an heir');
    assert.throws(() => { prototype[key] = 1; }, TypeError, 'throws on `Iterator.prototype`');
    assert.same(prototype[key], value, 'does not change `Iterator.prototype`');
  }
});
