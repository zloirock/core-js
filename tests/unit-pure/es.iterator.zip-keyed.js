import { createIterator, nullProto, observableReturn } from '../helpers/helpers.js';
import { DESCRIPTORS, GLOBAL } from '../helpers/constants.js';

import defineProperty from 'core-js-pure/es/object/define-property';
import from from 'core-js-pure/es/array/from';
import getPrototypeOf from 'core-js-pure/es/object/get-prototype-of';
import keys from 'core-js-pure/es/object/keys';
import Symbol from 'core-js-pure/es/symbol';
import Iterator from 'core-js-pure/es/iterator';
import zipKeyed from 'core-js-pure/es/iterator/zip-keyed';

QUnit.test('Iterator.zipKeyed', assert => {
  assert.isFunction(zipKeyed);
  assert.arity(zipKeyed, 1);
  assert.name(zipKeyed, 'zipKeyed');

  const expected = [
    nullProto({ a: 0, b: 3, c: 7 }),
    nullProto({ a: 1, b: 4, c: 8 }),
    nullProto({ a: 2, b: 5, c: 9 }),
  ];
  let result = zipKeyed({ a: [0, 1, 2], b: [3, 4, 5], c: [7, 8, 9] });
  assert.true(result instanceof Iterator, 'Iterator instance');
  const rows = from(result);
  assert.deepEqual(rows, expected);
  assert.same(getPrototypeOf(rows[0]), null, 'row has null prototype');
  result = zipKeyed({ a: [0, 1, 2], b: [3, 4, 5, 6], c: [7, 8, 9] });
  assert.deepEqual(from(result), expected);
  result = zipKeyed({ a: [0, 1, 2], b: [3, 4, 5, 6], c: [7, 8, 9] }, { mode: 'longest', padding: { c: 10 } });
  assert.deepEqual(from(result), expected.concat(nullProto({ a: undefined, b: 6, c: 10 })));
  result = zipKeyed({ a: [0, 1, 2], b: [3, 4, 5, 6], c: [7, 8, 9] }, { mode: 'strict' });
  assert.throws(() => from(result), TypeError);

  if (DESCRIPTORS) {
    let obj = {};
    defineProperty(obj, 'a', { get: () => [0, 1, 2], enumerable: true });
    defineProperty(obj, 'b', { get: () => [3, 4, 5], enumerable: true });
    defineProperty(obj, 'c', { get: () => [7, 8, 9], enumerable: true });
    defineProperty(obj, Symbol('d'), { get: () => [10, 11, 12] });
    assert.deepEqual(from(zipKeyed(obj)), expected);

    const it = createIterator([1, 2], observableReturn);
    obj = { a: it };
    defineProperty(obj, 'b', { get: () => { throw new Error(); }, enumerable: true });
    assert.throws(() => from(zipKeyed(obj)), Error);
    assert.same(it.returnCalls, 1, 'iterator return called');

    const padded = createIterator([1, 2], observableReturn);
    const padding = defineProperty({}, 'a', { get: () => { throw new Error(); } });
    assert.throws(() => zipKeyed({ a: padded }, { mode: 'longest', padding }), Error);
    assert.same(padded.returnCalls, 1, 'iterator return called on padding error');

    const foo = Symbol('foo');
    const bar = Symbol('bar');
    const zipped = zipKeyed({ [foo]: [1, 2, 3], [bar]: [4, 5, 6], baz: [7, 8, 9] });
    result = from(zipped);
    assert.same(result[0][foo], 1);
    assert.same(result[0][bar], 4);
    assert.same(result[0].baz, 7);

    assert.same(result[1][foo], 2);
    assert.same(result[1][bar], 5);
    assert.same(result[1].baz, 8);

    assert.same(result[2][foo], 3);
    assert.same(result[2][bar], 6);
    assert.same(result[2].baz, 9);
  }

  {
    const $result = zipKeyed({
      a: [0, 1, 2],
      b: [3, 4, 5, 6, 7],
      c: [8, 9],
    }, {
      mode: 'longest',
    });

    assert.deepEqual(from($result), [
      nullProto({ a: 0, b: 3, c: 8 }),
      nullProto({ a: 1, b: 4, c: 9 }),
      nullProto({ a: 2, b: 5, c: undefined }),
      nullProto({ a: undefined, b: 6, c: undefined }),
      nullProto({ a: undefined, b: 7, c: undefined }),
    ]);
  }

  {
    const $result = zipKeyed({
      a: [0, 1, 2],
      b: [3, 4, 5, 6, 7],
      c: [8, 9],
    }, {
      mode: 'longest',
      padding: { a: 'A', b: 'B', c: 'C' },
    });

    assert.deepEqual(from($result), [
      nullProto({ a: 0, b: 3, c: 8 }),
      nullProto({ a: 1, b: 4, c: 9 }),
      nullProto({ a: 2, b: 5, c: 'C' }),
      nullProto({ a: 'A', b: 6, c: 'C' }),
      nullProto({ a: 'A', b: 7, c: 'C' }),
    ]);
  }

  {
    const keyOrder = 'qwertyuiopasdfghjklz';
    const iterables = {};
    for (let i = 0; i < keyOrder.length; i++) iterables[keyOrder.charAt(i)] = [i];
    const [row] = from(zipKeyed(iterables));
    assert.same(keys(row).join(''), keyOrder, 'preserves key order');
  }

  assert.throws(() => zipKeyed({ a: [1, 2], b: 'hello' }), TypeError, 'rejects string iterables');
  assert.throws(() => zipKeyed({ a: [1, 2], b: 42 }), TypeError, 'rejects number iterables');
  assert.throws(() => zipKeyed({ a: [1, 2], b: null }), TypeError, 'rejects null');
  assert.deepEqual(from(zipKeyed({ a: [1], b: undefined })), [nullProto({ a: 1 })], 'skips undefined');
  if (GLOBAL.document?.all !== undefined) assert.deepEqual(from(zipKeyed({ a: [1, 2], b: [3] }, document.all)), [nullProto({ a: 1, b: 3 })], 'document.all as options');
  assert.throws(() => zipKeyed({ a: [1] }, null), TypeError, 'rejects non-object options');
  assert.throws(() => zipKeyed({ a: [1] }, { mode: 'Shortest' }), TypeError, 'rejects incorrect mode');
  assert.throws(() => zipKeyed({ a: [1] }, { mode: 'longest', padding: 'a' }), TypeError, 'rejects non-object padding');
  assert.deepEqual(from(zipKeyed({ a: [1] }, { padding: 'a' })), [nullProto({ a: 1 })], 'ignores padding in other modes');
});
