/* eslint-disable symbol-description -- required for testing */
import { DESCRIPTORS } from '../helpers/constants.js';

QUnit.test('Symbol#description', assert => {
  assert.same(Symbol('foo').description, 'foo');
  assert.same(Symbol('').description, '');
  assert.same(Symbol(')').description, ')');
  assert.same(Symbol({}).description, '[object Object]');
  assert.same(Symbol(null).description, 'null');
  assert.same(Symbol(undefined).description, undefined);
  assert.same(Symbol().description, undefined);
  assert.same(Object(Symbol('foo')).description, 'foo');
  assert.same(Object(Symbol()).description, undefined);
  if (DESCRIPTORS) {
    assert.false(Object.hasOwn(Symbol('foo'), 'description'));
    const descriptor = Object.getOwnPropertyDescriptor(Symbol.prototype, 'description');
    assert.false(descriptor.enumerable);
    assert.true(descriptor.configurable);
    assert.same(typeof descriptor.get, 'function');
  }
  if (typeof Symbol() == 'symbol') {
    assert.same(Symbol('foo').toString(), 'Symbol(foo)');
    assert.same(String(Symbol('foo')), 'Symbol(foo)');
    assert.same(Symbol('').toString(), 'Symbol()');
    assert.same(String(Symbol('')), 'Symbol()');
    assert.same(Symbol().toString(), 'Symbol()');
    assert.same(String(Symbol()), 'Symbol()');
  }
  // Symbol.for with empty string key should have '' description
  assert.same(Symbol.for('').description, '', 'Symbol.for("").description');
  assert.same(Symbol.for('foo').description, 'foo', 'Symbol.for("foo").description');
});

QUnit.test('new Symbol rejects the call before converting the description', assert => {
  let calls = 0;
  const description = {
    toString() {
      calls++;
      throw new RangeError();
    },
  };
  // eslint-disable-next-line no-new-native-nonconstructor -- required for testing
  assert.throws(() => new Symbol(description), TypeError);
  assert.same(calls, 0, 'new does not convert the description');
  calls = 0;
  assert.throws(() => Symbol(description), RangeError);
  assert.same(calls, 1, 'a plain call converts the description once');
});
