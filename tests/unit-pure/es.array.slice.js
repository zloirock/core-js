import { DESCRIPTORS, FIREFOX_ARRAY_CONSTRUCTOR_BUG, GLOBAL, PROTO, STRICT, STRICT_CALL, V8_SLICE_SETTER_BUG } from '../helpers/constants.js';
import { createInheritingArray, createSpeciesShrinkingArray, withIndexSetter } from '../helpers/helpers.js';

import Symbol from 'core-js-pure/es/symbol';
import create from 'core-js-pure/es/object/create';
import defineProperty from 'core-js-pure/es/object/define-property';
import setPrototypeOf from 'core-js-pure/es/object/set-prototype-of';
import isArray from 'core-js-pure/es/array/is-array';
import slice from 'core-js-pure/es/array/slice';

QUnit.test('Array#slice', assert => {
  assert.isFunction(slice);
  let array = ['1', '2', '3', '4', '5'];
  assert.deepEqual(slice(array), array);
  assert.deepEqual(slice(array, 1, 3), ['2', '3']);
  assert.deepEqual(slice(array, 1, undefined), ['2', '3', '4', '5']);
  assert.deepEqual(slice(array, undefined, 2), ['1', '2']);
  assert.deepEqual(slice(array, null, 2), ['1', '2']);
  assert.deepEqual(slice(array, false, true), ['1']);
  assert.deepEqual(slice(array, '1', '3'), ['2', '3']);
  assert.deepEqual(slice(array, 1, -1), ['2', '3', '4']);
  assert.deepEqual(slice(array, -2, -1), ['4']);
  assert.deepEqual(slice(array, -2, -3), []);
  const string = '12345';
  assert.deepEqual(slice(string), array);
  assert.deepEqual(slice(string, 1, 3), ['2', '3']);
  assert.deepEqual(slice(string, 1, undefined), ['2', '3', '4', '5']);
  assert.deepEqual(slice(string, 1, -1), ['2', '3', '4']);
  assert.deepEqual(slice(string, -2, -1), ['4']);
  assert.deepEqual(slice(string, -2, -3), []);
  const sparse = slice({ length: 3, 1: 8 });
  assert.same(sparse.length, 3);
  assert.same(sparse[1], 8);
  assert.false(0 in sparse, 'preserves holes in array-like objects');
  const list = GLOBAL.document && document.body && document.body.childNodes;
  if (list) {
    assert.returns(() => isArray(slice(list)), true, 'works with NodeList');
  }
  if (STRICT_CALL) {
    assert.throws(() => slice(null), TypeError);
    assert.throws(() => slice(undefined), TypeError);
  }
  array = [];
  // eslint-disable-next-line object-shorthand -- constructor
  array.constructor = { [Symbol.species]: function () {
    return { foo: 1 };
  } };
  assert.same(slice(array).foo, 1, '@@species');
  array = [1, 2];
  // eslint-disable-next-line object-shorthand -- constructor
  array.constructor = { [Symbol.species]: function (length) {
    return { foo: length };
  } };
  assert.same(slice(array).foo, 2, 'species receives the count');
  if (PROTO) {
    const prototype = create(Array.prototype);
    // eslint-disable-next-line object-shorthand -- constructor
    prototype.constructor = { [Symbol.species]: function () {
      return { foo: 3 };
    } };
    assert.same(slice(setPrototypeOf([1], prototype)).foo, 3, '@@species on custom prototype');
  }
  if (typeof Symbol('slice') == 'symbol') {
    assert.throws(() => slice([1], Symbol('start')), TypeError, 'symbol start throws TypeError');
    assert.throws(() => slice([1], 0, Symbol('end')), TypeError, 'symbol end throws TypeError');
  }
});

if (DESCRIPTORS && !V8_SLICE_SETTER_BUG) QUnit.test('Array#slice creates own elements over inherited setters', assert => {
  const array = [1, 2, 3];
  const sparse = [1, 2, 3];
  delete sparse[0];
  let simple, converted, holey;
  withIndexSetter(assert, install => {
    install();
    simple = slice(array, 0);
    converted = slice(array, { valueOf() { return 0; } });
    holey = slice(sparse, 0);
  });
  assert.false(0 in holey, 'preserves a hole');
  assert.same(holey[1], 2, 'copies the element after a hole');
  assert.deepEqual(simple, [1, 2, 3], 'primitive bound');
  assert.deepEqual(converted, [1, 2, 3], 'object bound');
});

QUnit.test('Array#slice snapshots the length before converting start and end', assert => {
  for (const atStart of [true, false]) {
    const array = [1, 2, 3];
    const bound = { valueOf() {
      array.length = 1;
      return atStart ? 0 : 3;
    } };
    const result = atStart ? slice(array, bound) : slice(array, 0, bound);
    assert.same(result.length, 3, atStart ? 'start' : 'end');
    assert.same(result[0], 1);
    assert.false(1 in result);
    assert.false(2 in result);
  }
});

if (DESCRIPTORS && PROTO) QUnit.test('Array#slice reads inherited elements after the source shrinks', assert => {
  let result = slice(createSpeciesShrinkingArray());
  assert.same(result.length, 3);
  assert.same(result[0], 1);
  assert.false(1 in result);
  assert.same(result[2], 'inherited');
  const array = createInheritingArray();
  result = slice(array, { valueOf() {
    array.length = 1;
    return 0;
  } });
  assert.same(result.length, 3, 'shrinks while converting the start');
  assert.same(result[0], 1);
  assert.false(1 in result);
  assert.same(result[2], 'inherited');
});

QUnit.test('Array#slice reads indices from 2 ** 32 - 1 up', assert => {
  const arrayLike = { length: 2 ** 32 + 2, [2 ** 32 - 1]: 'a', [2 ** 32]: 'b' };
  const result = slice(arrayLike, 2 ** 32 - 1);
  assert.same(result.length, 3);
  assert.same(result[0], 'a');
  assert.same(result[1], 'b');
  assert.false(2 in result);
});

QUnit.test('Array#slice, zero-length species', assert => {
  function check(array, args, onPrototype) {
    let calls = 0;
    function Species(length) {
      calls++;
      assert.same(length, 0, 'species receives positive zero');
      return {};
    }
    const constructor = { [Symbol.species]: Species };
    if (onPrototype) {
      const prototype = create(Array.prototype);
      prototype.constructor = constructor;
      setPrototypeOf(array, prototype);
    } else {
      array.constructor = constructor;
    }
    assert.same(slice(array, ...args).length, 0, 'the result gets positive zero length');
    assert.same(calls, 1, 'species is called once');
  }
  for (const args of [[0, 0], [0, -0], [0, -0.5], [0, '-0'], [undefined, -0], [-0, -0], [1, 0]]) check([], args);
  // V8 6.4 - 8.1 keep -0 only while elements follow the start, V8 5.1 - 6.3 skip the `length` for an end before it
  for (const args of [[0, -0], [0, -0.5], [0, '-0'], [undefined, -0], [1, -0], [1, 0], [2, 1], [1, 1]]) check([1, 2], args);
  if (PROTO && !FIREFOX_ARRAY_CONSTRUCTOR_BUG) {
    check([1, 2], [0, -0], true);
    check([1, 2], [0, '-0'], true);
    // Safari 10 passes the unsigned difference to the species constructor when the end precedes the start
    check([1, 2], [1, 0], true);
    check([1, 2], [2, 0], true);
  }
  assert.same(slice([1, 2], 0, -0).length, 0, 'plain array `-0` end gives positive zero length');
  assert.same(slice([1, 2], 0, '-0').length, 0, 'plain array `"-0"` end gives positive zero length');
  const hasOwn = Object.prototype.hasOwnProperty;
  for (const args of [[1, 0], [0, 0]]) {
    for (const onPrototype of PROTO && !FIREFOX_ARRAY_CONSTRUCTOR_BUG ? [false, true] : [false]) {
      function sliceWith(createResult) {
        const array = [1, 2];
        function Species() {
          return createResult();
        }
        const constructor = { [Symbol.species]: Species };
        if (onPrototype) {
          const prototype = create(Array.prototype);
          prototype.constructor = constructor;
          setPrototypeOf(array, prototype);
        } else {
          array.constructor = constructor;
        }
        return slice(array, ...args);
      }
      assert.same(sliceWith(() => ({ length: 5 })).length, 0, 'overwrites preset own length on empty slice');
      const inherited = sliceWith(() => create({ length: 5 }));
      assert.same(inherited.length, 0, 'overwrites inherited length on empty slice');
      assert.true(hasOwn.call(inherited, 'length'), 'defines own length over inherited one');
      if (DESCRIPTORS) {
        const written = [];
        sliceWith(() => defineProperty({}, 'length', {
          set(value) { written.push(value); },
        }));
        assert.same(written.length, 1, 'invokes length setter once on empty slice');
        assert.same(written[0], 0, 'length setter receives positive zero');
        if (STRICT) {
          assert.throws(() => {
            sliceWith(() => defineProperty({}, 'length', { value: 0, writable: false }));
          }, TypeError, 'throws on non-writable length on empty slice');
        }
      }
    }
  }
});
