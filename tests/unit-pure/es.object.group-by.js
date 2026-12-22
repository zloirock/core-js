import { FIREFOX_HIDDEN_PROTO, REDEFINABLE_PROTO, STRICT, V8_PROTO_READ_BUG } from '../helpers/constants.js';
import { createIterable } from '../helpers/helpers.js';
import groupBy from 'core-js-pure/es/object/group-by';
import getPrototypeOf from 'core-js-pure/es/object/get-prototype-of';
import getOwnPropertyDescriptor from 'core-js-pure/es/object/get-own-property-descriptor';
import entries from 'core-js-pure/es/object/entries';
import Symbol from 'core-js-pure/full/symbol';

QUnit.test('Object.groupBy', assert => {
  assert.isFunction(groupBy);
  assert.arity(groupBy, 2);
  assert.name(groupBy, 'groupBy');

  assert.same(getPrototypeOf(groupBy([], it => it)), null, 'null proto');

  assert.throws(() => groupBy([], 1), TypeError, 'non-callable callback');

  assert.deepEqual(entries(groupBy([], it => it)), []);
  assert.deepEqual(entries(groupBy([1, 2], it => it ** 2)), [['1', [1]], ['4', [2]]]);
  assert.deepEqual(entries(groupBy([1, 2, 1], it => it ** 2)), [['1', [1, 1]], ['4', [2]]]);
  assert.deepEqual(entries(groupBy(createIterable([1, 2]), it => it ** 2)), [['1', [1]], ['4', [2]]]);
  assert.deepEqual(entries(groupBy('qwe', it => it)), [['q', ['q']], ['w', ['w']], ['e', ['e']]], 'iterable string');

  const element = {};
  groupBy([element], function (it, i) {
    assert.same(arguments.length, 2, 'correct number of callback arguments');
    assert.same(it, element, 'correct value in callback');
    assert.same(i, 0, 'correct index in callback');
    if (STRICT) assert.same(this, undefined, 'correct callback context');
  });
  assert.deepEqual(entries(groupBy([1, 1], (it, i) => i)), [['0', [1]], ['1', [1]]], 'callback index increments');

  let conversions = 0;
  const counter = { toString() { return String(++conversions); } };
  assert.deepEqual(entries(groupBy([0], () => counter)), [['1', [0]]], 'an object key is converted once');
  assert.same(conversions, 1, 'an object key is converted once');
  conversions = 0;
  const constant = {
    toString() {
      conversions++;
      return 'a';
    },
  };
  assert.deepEqual(entries(groupBy([0, 1], () => constant)), [['a', [0, 1]]], 'an object key of an existing group is converted once');
  assert.same(conversions, 2, 'an object key is converted once per element');

  const even = Symbol('even');
  const odd = Symbol('odd');
  const grouped = groupBy([1, 2, 3, 4, 5, 6], num => {
    if (num % 2 === 0) return even;
    return odd;
  });
  assert.deepEqual(grouped[even], [2, 4, 6]);
  assert.deepEqual(grouped[odd], [1, 3, 5]);

  if (REDEFINABLE_PROTO) {
    const groups = groupBy([1, 2, 3], it => it === 2 ? 'a' : '__proto__');
    assert.deepEqual(getOwnPropertyDescriptor(groups, '__proto__').value, [1, 3], '__proto__ group');
    if (!FIREFOX_HIDDEN_PROTO && !V8_PROTO_READ_BUG) {
      assert.deepEqual(entries(groups), [['__proto__', [1, 3]], ['a', [2]]], '__proto__ key');
    }
  }
});
