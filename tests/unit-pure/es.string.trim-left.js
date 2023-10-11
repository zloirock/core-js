import { STRICT, WHITESPACES } from '../helpers/constants.js';

import Symbol from '@core-js/pure/es/symbol';
import trimLeft from '@core-js/pure/es/string/trim-left';

QUnit.test('String#trimLeft', assert => {
  assert.isFunction(trimLeft);
  assert.same(trimLeft(' \n  q w e \n  '), 'q w e \n  ', 'removes whitespaces at left side of string');
  assert.same(trimLeft(WHITESPACES), '', 'removes all whitespaces');
  for (const symbol of ['\u0085', '\u180E', '\u200B']) {
    assert.same(trimLeft(symbol), symbol, `shouldn't remove U+${ symbol.charCodeAt(0).toString(16) }`);
  }

  assert.throws(() => trimLeft(Symbol('trimLeft test')), 'throws on symbol context');

  if (STRICT) {
    assert.throws(() => trimLeft(null, 0), TypeError);
    assert.throws(() => trimLeft(undefined, 0), TypeError);
  }
});
