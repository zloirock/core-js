import { DESCRIPTORS, STRICT_CALL } from '../helpers/constants.js';
import { checkArraySortSingleElement, checkNoArraySpecies } from '../helpers/helpers.js';

QUnit.test('Array#sort', assert => {
  const { sort } = Array.prototype;
  assert.isFunction(sort);
  assert.arity(sort, 1);
  assert.name(sort, 'sort');
  assert.looksNative(sort);
  assert.nonEnumerable(Array.prototype, 'sort');

  const negative = { 0: 2, 1: 1, length: -4294967294 };
  if (DESCRIPTORS) Object.defineProperty(negative, 1, { get() { throw new Error(); } });
  assert.same(sort.call(negative, (x, y) => x - y), negative);
  assert.same(negative[0], 2, 'negative length');

  let array = [2, 1];
  assert.same(array.sort(), array, 'returns the receiver');
  assert.deepEqual(array, [1, 2], 'sorts the receiver in place');

  assert.deepEqual([1, 3, 2].sort(), [1, 2, 3], '#1');
  assert.deepEqual([1, 3, 2, 11].sort(), [1, 11, 2, 3], '#2');
  assert.deepEqual([1, -1, 3, NaN, 2, 0, 11, -0].sort(), [-1, 0, -0, 1, 11, 2, 3, NaN], '#3');

  array = Array(5);
  array[0] = 1;
  array[2] = 3;
  array[4] = 2;
  let expected = Array(5);
  expected[0] = 1;
  expected[1] = 2;
  expected[2] = 3;
  assert.deepEqual(array.sort(), expected, 'holes');
  // QUnit `deepEqual` treats a hole and an explicit `undefined` as equal.
  // https://github.com/qunitjs/qunit/issues/1846
  assert.false(Object.hasOwn(array, 3), 'leaves a hole at index 3');
  assert.false(Object.hasOwn(array, 4), 'deletes the element at index 4');

  array = 'zyxwvutsrqponMLKJIHGFEDCBA'.split('');
  expected = 'ABCDEFGHIJKLMnopqrstuvwxyz'.split('');
  assert.deepEqual(array.sort(), expected, 'alpha #1');

  array = 'ёяюэьыъщшчцхфутсрПОНМЛКЙИЗЖЕДГВБА'.split('');
  expected = 'АБВГДЕЖЗИЙКЛМНОПрстуфхцчшщъыьэюяё'.split('');
  assert.deepEqual(array.sort(), expected, 'alpha #2');

  array = [undefined, 1];
  assert.notThrows(() => array.sort(() => { throw 1; }), 'undefined #1');
  assert.deepEqual(array, [1, undefined], 'undefined #2');
  assert.true(Object.hasOwn(array, 1), 'keeps an explicit undefined');

  array = [5, 4, 3, 2, 1];
  const error = new Error();
  let comparisons = 0;
  assert.throws(() => array.sort((a, b) => {
    if (++comparisons === 4) throw error;
    return a - b;
  }), caught => caught === error, 'propagates the comparator error');
  assert.same(comparisons, 4, 'stops comparing after the error');
  assert.deepEqual(array, [5, 4, 3, 2, 1], 'does not write back a partial sort');

  array = [undefined, 2, 1];
  assert.throws(() => array.sort(() => { throw error; }), caught => caught === error, 'throws on the first comparison');
  assert.deepEqual(array, [undefined, 2, 1], 'does not move undefined before comparing');
  assert.true(Object.hasOwn(array, 0), 'keeps the explicit undefined after the error');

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

  expected = {
    0: -1,
    1: object,
    2: 1,
    3: 2,
    4: Infinity,
    5: NaN,
    6: 'X',
    7: 'a',
    8: true,
    9: undefined,
    length: 11,
  };

  assert.deepEqual(sort.call(array), expected, 'custom generic');
  */

  let index, mod, code, chr, value;
  expected = Array(516);
  array = Array(516);

  for (index = 0; index < 516; index++) {
    mod = index % 4;
    array[index] = 515 - index;
    expected[index] = index - 2 * mod + 3;
  }

  array.sort((a, b) => (a / 4 | 0) - (b / 4 | 0));

  assert.deepEqual([2, 1].sort(() => -0), [2, 1], 'treats a comparator result of -0 as a tie');
  assert.true(1 / [0, -0].sort()[0] > 0, '-0');

  assert.arrayEqual(array, expected, 'stable #1');

  // Rhino's sort can leave 32 or more elements unsorted when ties produce NaN.
  const alternating = [];
  for (index = 0; index < 32; index++) alternating.push(index % 2);
  assert.same(alternating.sort((a, b) => a - b || undefined).join(''), '00000000000000001111111111111111', 'treats undefined as a tie');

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

  array.sort((a, b) => b.v - a.v);

  for (index = 0; index < array.length; index++) {
    chr = array[index].k.charAt(0);
    if (result.charAt(result.length - 1) !== chr) result += chr;
  }

  assert.same(result, 'DGBEFHACIJK', 'stable #2');

  // default comparator returns 0 for equal string representations
  const obj1 = { toString() { return 'a'; } };
  const obj2 = { toString() { return 'a'; } };
  assert.same([obj1, obj2].sort()[0], obj1, 'stable sort for equal string representations');

  assert.returns(() => [1, 2, 3].sort(undefined).length, 3, 'works with undefined');
  assert.throws(() => [1, 2, 3].sort(null), TypeError, 'throws on null');
  assert.throws(() => [1, 2, 3].sort({}), TypeError, 'throws on {}');

  if (typeof Symbol == 'function' && !Symbol.sham) {
    assert.throws(() => [Symbol(1), Symbol(2)].sort(), 'w/o cmp throws on symbols');
  }

  if (STRICT_CALL) {
    assert.throws(() => sort.call(null), TypeError, 'ToObject(this)');
    assert.throws(() => sort.call(undefined), TypeError, 'ToObject(this)');
  }

  checkNoArraySpecies(assert, () => [8, 7, 6, 5, 4, 3, 2, 1].sort());
  checkArraySortSingleElement(assert, (target, ...args) => sort.apply(target, args));
});

// Safari 5.1 DFG JIT could miscompile post-incremented merge indices after OSR exit on a cold branch.
QUnit.test('Array#sort, cold merge branches after warmup', assert => {
  const warm = [];
  for (let i = 0; i < 128; i++) warm.push({ v: 127 - i });
  function byValue(a, b) { return a.v - b.v; }
  for (let round = 0; round < 5; round++) warm.slice().sort(byValue);

  const values = [];
  const order = [];
  const expected = [];
  for (let i = 0; i < 128; i++) {
    const value = i * 67 % 128;
    values.push(value);
    order.push(i);
    expected[value] = i;
  }
  order.sort((a, b) => values[a] - values[b] || a - b);
  assert.arrayEqual(order, expected, 'permutation after descending object warmup');

  assert.arrayEqual([1, 2, 3, 4, 10, 20, 30, 40].sort((a, b) => a - b), [1, 2, 3, 4, 10, 20, 30, 40], 'sorted halves');
  assert.arrayEqual([10, 20, 30, 40, 1, 2, 3, 4].sort((a, b) => a - b), [1, 2, 3, 4, 10, 20, 30, 40], 'reversed halves');

  const duplicates = [
    { k: 2, i: 0 },
    { k: 1, i: 1 },
    { k: 2, i: 2 },
    { k: 1, i: 3 },
    { k: 2, i: 4 },
    { k: 1, i: 5 },
    { k: 2, i: 6 },
    { k: 1, i: 7 },
    { k: 0, i: 8 },
  ];
  duplicates.sort((a, b) => a.k - b.k);
  const ids = [];
  for (let i = 0; i < duplicates.length; i++) ids.push(duplicates[i].i);
  assert.arrayEqual(ids, [8, 1, 3, 5, 7, 0, 2, 4, 6], 'odd-length stability');
});
