/* eslint-disable prefer-numeric-literals -- required for testing */
import { WHITESPACES } from '../helpers/constants.js';

/* eslint-disable radix -- required for testing */
QUnit.test('parseInt', assert => {
  assert.isFunction(parseInt);
  assert.name(parseInt, 'parseInt');
  assert.arity(parseInt, 2);
  assert.looksNative(parseInt);
  for (let radix = 2; radix <= 36; ++radix) {
    assert.same(parseInt('10', radix), radix, `radix ${ radix }`);
  }
  const strings = ['01', '08', '10', '42'];
  for (const string of strings) {
    assert.same(parseInt(string), parseInt(string, 10), `default radix is 10: ${ string }`);
  }
  assert.same(parseInt('0x16'), parseInt('0x16', 16), 'default radix is 16: 0x16');
  assert.same(parseInt('  0x16'), parseInt('0x16', 16), 'ignores leading whitespace #1');
  assert.same(parseInt('  42'), parseInt('42', 10), 'ignores leading whitespace #2');
  assert.same(parseInt('  08'), parseInt('08', 10), 'ignores leading whitespace #3');
  assert.same(parseInt(`${ WHITESPACES }08`), parseInt('08', 10), 'ignores leading whitespace #4');
  assert.same(parseInt(`${ WHITESPACES }0x16`), parseInt('0x16', 16), 'ignores leading whitespace #5');
  for (const symbol of ['\u0085', '\u180E', '\u200B']) {
    const code = symbol.charCodeAt(0).toString(16);
    assert.same(parseInt(`${ symbol }42`), NaN, `U+${ code } is not a whitespace #1`);
    assert.same(parseInt(` ${ symbol }42`, 10), NaN, `U+${ code } is not a whitespace #2`);
    assert.same(parseInt(`${ symbol }0x16`, 16), NaN, `U+${ code } is not a whitespace #3`);
    assert.same(parseInt(`42${ symbol }`), 42, `ignores U+${ code } after a number`);
  }
  if ('$1' in RegExp) {
    /(marker)/.exec('marker');
    parseInt(' 0x1F');
    // eslint-disable-next-line regexp/no-legacy-features -- observe the native last capture
    assert.same(RegExp.$1, 'marker', 'preserves the last capture');
  }
  let radixConverted = false;
  parseInt('\u180E42', {
    valueOf() {
      radixConverted = true;
      return 10;
    },
  });
  assert.true(radixConverted, 'converts radix of an invalid string');
  const fakeZero = {
    valueOf() {
      return 0;
    },
  };
  assert.same(parseInt('08', fakeZero), parseInt('08', 10), 'valueOf #1');
  assert.same(parseInt('0x16', fakeZero), parseInt('0x16', 16), 'valueOf #2');
  assert.same(parseInt('-0xF'), -15, 'signed hex #1');
  assert.same(parseInt('-0xF', 16), -15, 'signed hex #2');
  assert.same(parseInt('+0xF'), 15, 'signed hex #3');
  assert.same(parseInt('+0xF', 16), 15, 'signed hex #4');
  assert.same(parseInt('10', -4294967294), 2, 'radix uses ToUint32');
  // eslint-disable-next-line math/no-static-nan-calculations -- feature detection
  assert.same(parseInt(null), NaN);
  // eslint-disable-next-line math/no-static-nan-calculations -- feature detection
  assert.same(parseInt(undefined), NaN);

  if (typeof Symbol == 'function' && !Symbol.sham) {
    const symbol = Symbol('parseInt test');
    assert.throws(() => parseInt(symbol), 'throws on symbol argument');
    assert.throws(() => parseInt(Object(symbol)), 'throws on boxed symbol argument');
  }
});

