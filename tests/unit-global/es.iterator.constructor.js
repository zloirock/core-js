import { DESCRIPTORS } from '../helpers/constants.js';
import { createIterator, nativeSubclass } from '../helpers/helpers.js';

const { create, getPrototypeOf } = Object;

QUnit.test('Iterator', assert => {
  assert.isFunction(Iterator);
  assert.arity(Iterator, 0);
  assert.name(Iterator, 'Iterator');
  assert.looksNative(Iterator);

  const generator = (() => {
    try {
      return Function('return function*(){}()')();
    } catch { /* empty */ }
  })();

  if (generator) {
    const proto = getPrototypeOf(getPrototypeOf(getPrototypeOf(generator)));
    if (proto !== Object.prototype && proto !== null) {
      assert.true(generator instanceof Iterator, 'Generator');
    }
  }

  assert.true(''[Symbol.iterator]() instanceof Iterator, 'String Iterator');
  assert.true([].values() instanceof Iterator, 'Array Iterator');
  assert.true(new Set().values() instanceof Iterator, 'Set Iterator');
  assert.true('abc'.matchAll(/./g) instanceof Iterator, 'MatchAll Iterator');
  assert.true(Iterator.from(createIterator([1, 2, 3])) instanceof Iterator, 'From Proxy');
  assert.true([].values().drop(1) instanceof Iterator, 'Drop Proxy');

  if (nativeSubclass) {
    const Sub = nativeSubclass(Iterator);
    assert.true(new Sub() instanceof Iterator, 'abstract constructor');
  }

  assert.throws(() => new Iterator(), 'direct constructor throws');
  assert.throws(() => Iterator(), 'throws w/o `new`');
});

QUnit.test('Iterator#constructor', assert => {
  assert.same(Iterator.prototype.constructor, Iterator, 'Iterator#constructor is Iterator');
  assert.same(Iterator.from(createIterator([])).constructor, Iterator, 'Iterator instance inherits constructor');
});

QUnit.test('Iterator#@@toStringTag', assert => {
  assert.same(Iterator.prototype[Symbol.toStringTag], 'Iterator', 'Iterator::@@toStringTag is `Iterator`');
  assert.same(String(Iterator.from({
    next: () => ({ done: Math.random() > 0.9, value: Math.random() * 10 | 0 }),
  })), '[object Iterator]', 'correct stringification');
  const helper = [].values().drop(1);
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
