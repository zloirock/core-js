import Symbol from 'core-js-pure/es/symbol';
import concat from 'core-js-pure/es/array/concat';

/* eslint-disable no-sparse-arrays -- required for testing */
QUnit.test('Array#concat', assert => {
  assert.isFunction(concat);
  let array = [1, 2];
  const sparseArray = [1, , 2];
  const nonSpreadableArray = [1, 2];
  nonSpreadableArray[Symbol.isConcatSpreadable] = false;
  const arrayLike = { 0: 1, 1: 2, length: 2 };
  const spreadableArrayLike = { 0: 1, 1: 2, length: 2, [Symbol.isConcatSpreadable]: true };
  assert.deepEqual(concat(array), [1, 2], '#1');
  let result = concat(sparseArray);
  assert.deepEqual(result, [1, , 2], '#2');
  assert.false(Object.prototype.hasOwnProperty.call(result, 1), 'preserves a hole from the receiver');
  assert.deepEqual(concat(nonSpreadableArray), [[1, 2]], '#3');
  assert.deepEqual(concat(arrayLike), [{ 0: 1, 1: 2, length: 2 }], '#4');
  assert.deepEqual(concat(spreadableArrayLike), [1, 2], '#5');
  assert.deepEqual(concat([], array), [1, 2], '#6');
  result = concat([], sparseArray);
  assert.deepEqual(result, [1, , 2], '#7');
  assert.false(Object.prototype.hasOwnProperty.call(result, 1), 'preserves a hole from the argument');
  assert.deepEqual(concat([], nonSpreadableArray), [[1, 2]], '#8');
  assert.deepEqual(concat([], arrayLike), [{ 0: 1, 1: 2, length: 2 }], '#9');
  assert.deepEqual(concat([], spreadableArrayLike), [1, 2], '#10');
  result = concat(array, sparseArray, nonSpreadableArray, arrayLike, spreadableArrayLike);
  assert.deepEqual(
    result,
    [1, 2, 1, , 2, [1, 2], { 0: 1, 1: 2, length: 2 }, 1, 2],
    '#11',
  );
  assert.false(Object.prototype.hasOwnProperty.call(result, 3), 'preserves a hole after earlier elements');
  array = [];
  // eslint-disable-next-line object-shorthand -- constructor
  array.constructor = { [Symbol.species]: function () {
    return { foo: 1 };
  } };
  // https://bugs.webkit.org/show_bug.cgi?id=281061
  assert.same(concat(array).foo, 1, '@@species');
  array = [1];
  // eslint-disable-next-line object-shorthand -- constructor
  array.constructor = { [Symbol.species]: function () {
    return {};
  } };
  assert.same(concat(array, 2).length, 2, 'species result gets the length');
  array = [1, ,];
  // eslint-disable-next-line object-shorthand -- constructor
  array.constructor = { [Symbol.species]: function () {
    return [];
  } };
  result = concat(array);
  assert.same(result.length, 2, 'species result keeps trailing holes');
  assert.false(Object.prototype.hasOwnProperty.call(result, 1), 'species result preserves the trailing hole');
});
