/* eslint-disable unicorn/prefer-string-trim-start-end -- required for testing */
import { STRICT, WHITESPACES } from '../helpers/constants.js';

QUnit.test('String#trimRight', assert => {
  const { trimRight } = String.prototype;
  assert.isFunction(trimRight);
  assert.arity(trimRight, 0);
  assert.name(trimRight, 'trimEnd');
  assert.looksNative(trimRight);
  assert.nonEnumerable(String.prototype, 'trimRight');
  assert.same(' \n  q w e \n  '.trimRight(), ' \n  q w e', 'removes whitespaces at right side of string');
  assert.same(WHITESPACES.trimRight(), '', 'removes all whitespaces');
  for (const symbol of ['\u0085', '\u180E', '\u200B']) {
    assert.same(symbol.trimRight(), symbol, `shouldn't remove U+${ symbol.charCodeAt(0).toString(16) }`);
  }

  assert.throws(() => trimRight.call(Symbol('trimRight test')), 'throws on symbol context');

  if (STRICT) {
    assert.throws(() => trimRight.call(null, 0), TypeError);
    assert.throws(() => trimRight.call(undefined, 0), TypeError);
  }
});
