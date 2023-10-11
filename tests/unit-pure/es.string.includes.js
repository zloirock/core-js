import { STRICT_CALL } from '../helpers/constants.js';

import Symbol from '@core-js/pure/es/symbol';
import includes from '@core-js/pure/es/string/includes';

QUnit.test('String#includes', assert => {
  assert.isFunction(includes);
  assert.false(includes('abc'));
  assert.true(includes('aundefinedb'));
  assert.true(includes('abcd', 'b', 1));
  assert.false(includes('abcd', 'b', 2));

  if (!Symbol.sham) {
    const symbol = Symbol('includes test');
    assert.throws(() => includes(symbol, 'b'), 'throws on symbol context');
    assert.throws(() => includes('a', symbol), 'throws on symbol argument');
  }

  if (STRICT_CALL) {
    assert.throws(() => includes(null, '.'), TypeError);
    assert.throws(() => includes(undefined, '.'), TypeError);
  }

  const re = /./;
  assert.throws(() => includes('/./', re), TypeError);
  re[Symbol.match] = false;
  assert.returns(() => includes('/./', re), true);
  const O = {};
  assert.returns(() => includes('[object Object]', O), true);
  O[Symbol.match] = true;
  assert.throws(() => includes('[object Object]', O), TypeError);
});
