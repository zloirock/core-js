import { STRICT, WHITESPACES } from '../helpers/constants.js';

import Symbol from '@core-js/pure/es/symbol';
import trimRight from '@core-js/pure/es/string/trim-right';

QUnit.test('String#trimRight', assert => {
  assert.isFunction(trimRight);
  assert.same(trimRight(' \n  q w e \n  '), ' \n  q w e', 'removes whitespaces at right side of string');
  assert.same(trimRight(WHITESPACES), '', 'removes all whitespaces');
  for (const symbol of ['\u0085', '\u180E', '\u200B']) {
    assert.same(trimRight(symbol), symbol, `shouldn't remove U+${ symbol.charCodeAt(0).toString(16) }`);
  }

  assert.throws(() => trimRight(Symbol('trimRight test')), 'throws on symbol context');

  if (STRICT) {
    assert.throws(() => trimRight(null, 0), TypeError);
    assert.throws(() => trimRight(undefined, 0), TypeError);
  }
});
