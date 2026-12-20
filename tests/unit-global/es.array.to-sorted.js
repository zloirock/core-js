import { STRICT } from '../helpers/constants.js';
import { checkArrayToSortedSingleElement } from '../helpers/helpers.js';

QUnit.test('Array#toSorted', assert => {
  const { sort, toSorted } = Array.prototype;

  assert.isFunction(toSorted);
  assert.arity(toSorted, 1);
  assert.name(toSorted, 'toSorted');
  assert.looksNative(toSorted);
  assert.nonEnumerable(Array.prototype, 'toSorted');

  let array = [1];
  assert.notSame(array.toSorted(), array, 'immutable');

  array = [2, 1];
  assert.deepEqual(array.toSorted(), [1, 2], 'returns a sorted copy');
  assert.deepEqual(array, [2, 1], 'leaves the source array unchanged');

  const arrayLike = { 0: 2, 1: 1, length: 2 };
  assert.deepEqual(toSorted.call(arrayLike), [1, 2], 'sorts an array-like object');
  assert.deepEqual(arrayLike, { 0: 2, 1: 1, length: 2 }, 'leaves the array-like object unchanged');

  assert.deepEqual([1, 3, 2].toSorted(), [1, 2, 3], '#1');
  assert.deepEqual([1, 3, 2, 11].toSorted(), [1, 11, 2, 3], '#2');
  assert.deepEqual([1, -1, 3, NaN, 2, 0, 11, -0].toSorted(), [-1, 0, -0, 1, 11, 2, 3, NaN], '#3');

  array = Array(5);
  array[0] = 1;
  array[2] = 3;
  array[4] = 2;
  const sorted = array.toSorted();
  assert.deepEqual(sorted, [1, 2, 3, undefined, undefined], 'holes');
  assert.true(Object.hasOwn(sorted, 3), 'holes own 3');
  assert.true(Object.hasOwn(sorted, 4), 'holes own 4');

  array = 'zyxwvutsrqponMLKJIHGFEDCBA'.split('');
  let expected = 'ABCDEFGHIJKLMnopqrstuvwxyz'.split('');
  assert.deepEqual(array.toSorted(), expected, 'alpha #1');

  array = 'ёяюэьыъщшчцхфутсрПОНМЛКЙИЗЖЕДГВБА'.split('');
  expected = 'АБВГДЕЖЗИЙКЛМНОПрстуфхцчшщъыьэюяё'.split('');
  assert.deepEqual(array.toSorted(), expected, 'alpha #2');

  array = [undefined, 1];
  assert.notThrows(() => array = array.toSorted(() => { throw 1; }), 'undefined #1');
  assert.deepEqual(array, [1, undefined], 'undefined #2');
  assert.true(Object.hasOwn(array, 1), 'keeps an explicit undefined');

  /* Safari TP ~ 17.6 issue
  const object = {
    valueOf: () => 1,
    toString: () => -1,
  };

  array = {
    0: undefined,
    1: 2,
    2: 1,
    3: 'X',
    4: -1,
    5: 'a',
    6: true,
    7: object,
    8: NaN,
    10: Infinity,
    length: 11,
  };

  expected = [
    -1,
    object,
    1,
    2,
    Infinity,
    NaN,
    'X',
    'a',
    true,
    undefined,
    undefined,
  ];

  assert.deepEqual(toSorted.call(array), expected, 'non-array target');
  */

  let index, mod, code, chr, value;
  expected = Array(516);
  array = Array(516);

  for (index = 0; index < 516; index++) {
    mod = index % 4;
    array[index] = 515 - index;
    expected[index] = index - 2 * mod + 3;
  }

  assert.arrayEqual(array.toSorted((a, b) => (a / 4 | 0) - (b / 4 | 0)), expected, 'stable #1');

  assert.deepEqual([2, 1].toSorted(() => -0), [2, 1], 'treats a comparator result of -0 as a tie');
  assert.true(1 / [0, -0].toSorted()[0] > 0, '-0');

  // Rhino's sort can leave 32 or more elements unsorted when ties produce NaN.
  const alternating = [];
  for (index = 0; index < 32; index++) alternating.push(index % 2);
  assert.same(alternating.toSorted((a, b) => a - b || undefined).join(''), '00000000000000001111111111111111', 'treats undefined as a tie');

  let result = '';
  array = [];

  // generate an array with more 512 elements (Chakra and old V8 fails only in this case)
  for (code = 65; code < 76; code++) {
    chr = String.fromCharCode(code);

    switch (code) {
      case 66: case 69: case 70: case 72: value = 3; break;
      case 68: case 71: value = 4; break;
      default: value = 2;
    }

    for (index = 0; index < 47; index++) {
      array.push({ k: chr + index, v: value });
    }
  }

  array = array.toSorted((a, b) => b.v - a.v);

  for (index = 0; index < array.length; index++) {
    chr = array[index].k.charAt(0);
    if (result.charAt(result.length - 1) !== chr) result += chr;
  }

  assert.same(result, 'DGBEFHACIJK', 'stable #2');

  assert.returns(() => [1, 2, 3].toSorted(undefined).length, 3, 'works with undefined');
  assert.throws(() => [1, 2, 3].toSorted(null), TypeError, 'throws on null');
  assert.throws(() => [1, 2, 3].toSorted({}), TypeError, 'throws on {}');

  if (typeof Symbol == 'function' && !Symbol.sham) {
    assert.throws(() => [Symbol(1), Symbol(2)].toSorted(), 'w/o cmp throws on symbols');
  }

  array = [1];
  // eslint-disable-next-line object-shorthand -- constructor
  array.constructor = { [Symbol.species]: function () {
    return { foo: 1 };
  } };
  assert.true(array.toSorted() instanceof Array, 'non-generic');

  if (STRICT) {
    assert.throws(() => toSorted.call(null), TypeError, 'ToObject(this)');
    assert.throws(() => toSorted.call(undefined), TypeError, 'ToObject(this)');
  }

  assert.true(Array.prototype[Symbol.unscopables].toSorted, 'In Array#@@unscopables');

  checkArrayToSortedSingleElement(assert, (target, ...args) => toSorted.apply(target, args), target => sort.call(target));
});
