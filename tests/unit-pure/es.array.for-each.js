import { PROTO, STRICT } from '../helpers/constants.js';
import { createInheritingArray } from '../helpers/helpers.js';

import forEach from 'core-js-pure/es/array/for-each';

QUnit.test('Array#forEach', assert => {
  assert.isFunction(forEach);
  let array = [1];
  const context = {};
  forEach(array, function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  let result = '';
  forEach([1, 2, 3], it => {
    result += it;
  });
  assert.same(result, '123');
  result = '';
  forEach([1, 2, 3], (value, key) => {
    result += key;
  });
  assert.same(result, '012');
  result = '';
  forEach([1, 2, 3], (value, key, that) => {
    result += that;
  });
  assert.same(result, '1,2,31,2,31,2,3');
  result = '';
  forEach([1, 2, 3], function () {
    result += this;
  }, 1);
  assert.same(result, '111');
  result = '';
  array = [];
  array[5] = '';
  forEach(array, (value, key) => {
    result += key;
  });
  assert.same(result, '5');
  function stop(value) { throw value; }
  const negative = { 0: 1, length: -4294967295 };
  assert.same(forEach(negative, stop), undefined, 'negative length');
  let stopped = false;
  try {
    forEach({ 0: 1, length: 1 }, stop);
  } catch (error) {
    stopped = error === 1;
  }
  assert.true(stopped, 'stops when the callback throws');
  if (stopped) {
    const large = { 0: 1, length: 4294967296 };
    assert.throws(() => forEach(large, stop), error => error === 1, 'length of 2 ** 32');
  }
  if (PROTO) {
    const shrinking = createInheritingArray();
    const visited = [];
    forEach(shrinking, (value, key) => {
      shrinking.length = 1;
      visited.push(key, value);
    });
    assert.deepEqual(visited, [0, 1, 2, 'inherited'], 'visits inherited elements after the callback shortens the array');
  }
  if (STRICT) {
    assert.throws(() => forEach(null, () => { /* empty */ }), TypeError);
    assert.throws(() => forEach(undefined, () => { /* empty */ }), TypeError);
  }
});
