import { STRICT, WHITESPACES } from '../helpers/constants.js';

import trim from 'core-js-pure/es/string/trim';

QUnit.test('String#trim', assert => {
  assert.isFunction(trim);
  assert.same(trim(' \n  q w e \n  '), 'q w e', 'removes whitespaces at left & right side of string');
  assert.same(trim(WHITESPACES), '', 'removes all whitespaces');
  for (const symbol of ['\u0085', '\u180E', '\u200B']) {
    assert.same(trim(symbol), symbol, `shouldn't remove U+${ symbol.charCodeAt(0).toString(16) }`);
  }

  if ('$1' in RegExp) {
    /(marker)/.exec('marker');
    trim(' a ');
    // eslint-disable-next-line regexp/no-legacy-features -- observe the native last capture
    assert.same(RegExp.$1, 'marker', 'preserves the last capture');
  }
  /* eslint-disable es/no-symbol -- safe */
  if (typeof Symbol == 'function') {
    assert.throws(() => trim(Symbol('trim test')), 'throws on symbol context');
  }

  if (STRICT) {
    assert.throws(() => trim(null, 0), TypeError);
    assert.throws(() => trim(undefined, 0), TypeError);
  }
});
