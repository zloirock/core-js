/* eslint-disable unicorn/prefer-string-trim-start-end -- required for testing */
import { STRICT, WHITESPACES } from '../helpers/constants.js';

QUnit.test('String#trimLeft', assert => {
  const { trimLeft } = String.prototype;
  assert.isFunction(trimLeft);
  assert.arity(trimLeft, 0);
  assert.name(trimLeft, 'trimStart');
  assert.looksNative(trimLeft);
  assert.nonEnumerable(String.prototype, 'trimLeft');
  assert.same(' \n  q w e \n  '.trimLeft(), 'q w e \n  ', 'removes whitespaces at left side of string');
  assert.same(WHITESPACES.trimLeft(), '', 'removes all whitespaces');
  for (const symbol of ['\u0085', '\u180E', '\u200B']) {
    assert.same(symbol.trimLeft(), symbol, `shouldn't remove U+${ symbol.charCodeAt(0).toString(16) }`);
  }

  assert.throws(() => trimLeft.call(Symbol('trimLeft test')), 'throws on symbol context');

  if (STRICT) {
    assert.throws(() => trimLeft.call(null, 0), TypeError);
    assert.throws(() => trimLeft.call(undefined, 0), TypeError);
  }
});
