import { STRICT, WHITESPACES } from '../helpers/constants.js';

QUnit.test('String#trim', assert => {
  const { trim } = String.prototype;
  assert.isFunction(''.trim);
  assert.arity(trim, 0);
  assert.name(trim, 'trim');
  assert.looksNative(trim);
  assert.nonEnumerable(String.prototype, 'trim');
  assert.same(' \n  q w e \n  '.trim(), 'q w e', 'removes whitespaces at left & right side of string');
  assert.same(WHITESPACES.trim(), '', 'removes all whitespaces');
  for (const symbol of ['\u0085', '\u180E', '\u200B']) {
    assert.same(symbol.trim(), symbol, `shouldn't remove U+${ symbol.charCodeAt(0).toString(16) }`);
  }

  if ('$1' in RegExp) {
    /(marker)/.exec('marker');
    ' a '.trim();
    // eslint-disable-next-line regexp/no-legacy-features -- observe the native last capture
    assert.same(RegExp.$1, 'marker', 'preserves the last capture');
  }
  if (typeof Symbol == 'function' && !Symbol.sham) {
    assert.throws(() => trim.call(Symbol('trim test')), 'throws on symbol context');
  }

  if (STRICT) {
    assert.throws(() => trim.call(null, 0), TypeError);
    assert.throws(() => trim.call(undefined, 0), TypeError);
  }
});
