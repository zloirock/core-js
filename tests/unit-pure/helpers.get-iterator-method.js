import { createIterable } from '../helpers/helpers.js';

import Symbol from '@core-js/pure/es/symbol';
import getIteratorMethod from '@core-js/pure/full/get-iterator-method';

QUnit.test('getIteratorMethod helper', assert => {
  assert.isFunction(getIteratorMethod);
  const iterable = createIterable([]);
  const iterFn = getIteratorMethod(iterable);
  assert.isFunction(iterFn);
  assert.isIterator(iterFn.call(iterable));
  assert.isFunction(getIteratorMethod([]));
  assert.isFunction(getIteratorMethod(function () {
    // eslint-disable-next-line prefer-rest-params -- required for testing
    return arguments;
  }()));
  assert.same(getIteratorMethod(Array.prototype), getIteratorMethod([]));
  assert.same(getIteratorMethod(String.prototype), getIteratorMethod(''));
  assert.same(getIteratorMethod({}), undefined);
  assert.same(getIteratorMethod({ '@@iterator': null }), undefined);
  assert.same(getIteratorMethod({ '@@iterator': 42 }), Symbol.sham ? 42 : undefined);
  const array = Object.defineProperty([], '@@iterator', { get() { assert.avoid(); } });
  assert.same(getIteratorMethod(array), getIteratorMethod([]), 'registered iterator before the string key');
});
