import { WHITESPACES } from '../helpers/constants.js';

import parseFloat from 'core-js-pure/es/number/parse-float';

QUnit.test('Number.parseFloat', assert => {
  assert.isFunction(parseFloat);
  assert.arity(parseFloat, 1);
  assert.name(parseFloat, 'parseFloat');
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

  /* eslint-disable es/no-symbol -- safe */
  if (typeof Symbol == 'function') {
    const symbol = Symbol('Number.parseFloat test');
    assert.throws(() => parseFloat(symbol), 'throws on symbol argument');
    assert.throws(() => parseFloat(Object(symbol)), 'throws on boxed symbol argument');
  }
});
