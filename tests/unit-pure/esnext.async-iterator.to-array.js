import { DESCRIPTORS, STRICT } from '../helpers/constants.js';
import { createIterator } from '../helpers/helpers.js';

import Promise from 'core-js-pure/es/promise';
import defineProperty from 'core-js-pure/es/object/define-property';
import AsyncIterator from 'core-js-pure/actual/async-iterator';

QUnit.test('AsyncIterator#toArray', assert => {
  const { toArray } = AsyncIterator.prototype;

  assert.isFunction(toArray);
  assert.arity(toArray, 0);
  assert.name(toArray, 'toArray');
  assert.nonEnumerable(AsyncIterator.prototype, 'toArray');

  return toArray.call(createIterator([1, 2, 3])).then(it => {
    assert.arrayEqual(it, [1, 2, 3]);
  });
});

if (STRICT || DESCRIPTORS) QUnit.test('AsyncIterator#toArray, rejection on validation errors', assert => {
  const { toArray } = AsyncIterator.prototype;
  const promises = [];

  // promise callbacks convert synchronous errors to rejections, so call the method outside of them
  function rejects(promise, Type) {
    promises.push(promise.then(() => assert.avoid(), error => assert.true(error instanceof Type)));
  }

  if (STRICT) {
    rejects(toArray.call(undefined), TypeError);
    rejects(toArray.call(null), TypeError);
  }

  if (DESCRIPTORS) {
    let read = false;
    const iterator = defineProperty({}, 'next', { get() {
      read = true;
      throw new RangeError();
    } });

    rejects(toArray.call(iterator), RangeError);
    assert.true(read, '`next` is read synchronously');
  }

  return Promise.all(promises);
});
