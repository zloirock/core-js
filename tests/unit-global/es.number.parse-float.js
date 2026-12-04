import { GLOBAL, WHITESPACES } from '../helpers/constants.js';

QUnit.test('Number.parseFloat', assert => {
  const { parseFloat } = Number;
  assert.isFunction(parseFloat);
  assert.name(parseFloat, 'parseFloat');
  assert.arity(parseFloat, 1);
  assert.looksNative(parseFloat);
  assert.nonEnumerable(Number, 'parseFloat');
  assert.same(parseFloat, GLOBAL.parseFloat);
  assert.same(parseFloat('0'), 0);
  assert.same(parseFloat(' 0'), 0);
  assert.same(parseFloat('+0'), 0);
  assert.same(parseFloat(' +0'), 0);
  assert.same(parseFloat('-0'), -0);
  assert.same(parseFloat(' -0'), -0);
  assert.same(parseFloat(`${ WHITESPACES }+0`), 0);
  assert.same(parseFloat(`${ WHITESPACES }-0`), -0);
  for (const symbol of ['\u0085', '\u180E', '\u200B']) {
    const code = symbol.charCodeAt(0).toString(16);
    assert.same(parseFloat(`${ symbol }4.2`), NaN, `U+${ code } is not a whitespace #1`);
    assert.same(parseFloat(` ${ symbol }-0`), NaN, `U+${ code } is not a whitespace #2`);
    assert.same(parseFloat(`4.2${ symbol }`), 4.2, `ignores U+${ code } after a number`);
  }
  assert.same(parseFloat(null), NaN);
  assert.same(parseFloat(undefined), NaN);

  if (typeof Symbol == 'function' && !Symbol.sham) {
    const symbol = Symbol('Number.parseFloat test');
    assert.throws(() => parseFloat(symbol), 'throws on symbol argument');
    assert.throws(() => parseFloat(Object(symbol)), 'throws on boxed symbol argument');
  }
});
