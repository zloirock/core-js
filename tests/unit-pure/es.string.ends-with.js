import { STRICT_CALL } from '../helpers/constants.js';
import Symbol from '@core-js/pure/es/symbol';
import endsWith from '@core-js/pure/es/string/ends-with';

QUnit.test('String#endsWith', assert => {
  assert.isFunction(endsWith);
  assert.true(endsWith('undefined'));
  assert.false(endsWith('undefined', null));
  assert.true(endsWith('abc', ''));
  assert.true(endsWith('abc', 'c'));
  assert.true(endsWith('abc', 'bc'));
  assert.false(endsWith('abc', 'ab'));
  assert.true(endsWith('abc', '', NaN));
  assert.false(endsWith('abc', 'c', -1));
  assert.true(endsWith('abc', 'a', 1));
  assert.true(endsWith('abc', 'c', Infinity));
  assert.true(endsWith('abc', 'a', true));
  assert.false(endsWith('abc', 'c', 'x'));
  assert.false(endsWith('abc', 'a', 'x'));

  if (!Symbol.sham) {
    const symbol = Symbol('endsWith test');
    assert.throws(() => endsWith(symbol, 'b'), 'throws on symbol context');
    assert.throws(() => endsWith('a', symbol), 'throws on symbol argument');
  }

  if (STRICT_CALL) {
    assert.throws(() => endsWith(null, '.'), TypeError);
    assert.throws(() => endsWith(undefined, '.'), TypeError);
  }

  const regexp = /./;
  assert.throws(() => endsWith('/./', regexp), TypeError);
  regexp[Symbol.match] = false;
  assert.returns(() => endsWith('/./', regexp), true);
  const object = {};
  assert.returns(() => endsWith('[object Object]', object), true);
  object[Symbol.match] = true;
  assert.throws(() => endsWith('[object Object]', object), TypeError);
  // side-effect ordering: ToString(searchString) should happen before ToIntegerOrInfinity(endPosition)
  const order = [];
  endsWith(
    'abc',
    { toString() { order.push('search'); return 'c'; } },
    { valueOf() { order.push('pos'); return 3; } },
  );
  assert.deepEqual(order, ['search', 'pos'], 'ToString(searchString) before ToIntegerOrInfinity(endPosition)');
});
