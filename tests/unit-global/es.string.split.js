/* eslint-disable regexp/no-empty-group, regexp/no-empty-capturing-group -- required for testing */
/* eslint-disable regexp/optimal-lookaround-quantifier, regexp/no-lazy-ends -- required for testing */
import {
  DESCRIPTORS,
  GLOBAL,
  IE8_UNMATCHED_CAPTURES_BUG,
  NATIVE,
  RHINO_ACCEPTS_INVALID_EXEC_RESULT,
  RHINO_UNBOXES_STRING_RECEIVER,
  STRICT,
} from '../helpers/constants.js';

const Symbol = GLOBAL.Symbol || {};
// In Safari 11.1-13.1, even a restored RegExp prototype can disable the native split fast path.
const splitLines = 'a\r\nb\nc'.split(/\n|\r\n/);

QUnit.test('String#split regression', assert => {
  assert.isFunction(''.split);
  assert.arity(''.split, 2);
  assert.name(''.split, 'split');
  assert.looksNative(''.split);
  assert.nonEnumerable(String.prototype, 'split');
  assert.arrayEqual('ab'.split(), ['ab'], 'If "separator" is undefined must return Array with one String - "this" string');
  assert.arrayEqual('ab'.split(undefined), ['ab'], 'If "separator" is undefined must return Array with one String - "this" string');
  assert.arrayEqual('ab'.split(undefined, 0), [], 'If "separator" is undefined and "limit" set to 0 must return Array[]');
  // V8 3.14-3.22 returned the whole string even when the limit converted to zero.
  assert.arrayEqual('ab'.split(undefined, null), [], 'null limit converts to zero');
  assert.arrayEqual('ab'.split(undefined, { valueOf() { return 0; } }), [], 'object limit converts to zero');
  assert.arrayEqual('ab'.split(undefined, 2 ** 32), [], 'limit wraps to zero');
  assert.arrayEqual('ab'.split(undefined, 2 ** 32 + 1), ['ab'], 'limit wraps to one');
  assert.arrayEqual(''.split(), [''], "''.split() results in ['']");
  assert.arrayEqual(''.split(/./), [''], "''.split(/./) results in ['']");
  assert.arrayEqual(''.split(/.?/), [], "''.split(/.?/) results in []");
  assert.arrayEqual(''.split(/.??/), [], "''.split(/.??/) results in []");
  assert.arrayEqual('ab'.split(/a*/), ['', 'b'], "'ab'.split(/a*/) results in ['', 'b']");
  assert.arrayEqual('ab'.split(/a*?/), ['a', 'b'], "'ab'.split(/a*?/) results in ['a', 'b']");
  // eslint-disable-next-line regexp/no-useless-non-capturing-group -- required for testing
  assert.arrayEqual('ab'.split(/(?:ab)/), ['', ''], "'ab'.split(/(?:ab)/) results in ['', '']");
  assert.arrayEqual('ab'.split(/(?:ab)*/), ['', ''], "'ab'.split(/(?:ab)*/) results in ['', '']");
  assert.arrayEqual('ab'.split(/(?:ab)*?/), ['a', 'b'], "'ab'.split(/(?:ab)*?/) results in ['a', 'b']");
  assert.arrayEqual('test'.split(''), ['t', 'e', 's', 't'], "'test'.split('') results in ['t', 'e', 's', 't']");
  assert.arrayEqual('test'.split(), ['test'], "'test'.split() results in ['test']");
  assert.arrayEqual('111'.split(1), ['', '', '', ''], "'111'.split(1) results in ['', '', '', '']");
  assert.arrayEqual('test'.split(/(?:)/, 2), ['t', 'e'], "'test'.split(/(?:)/, 2) results in ['t', 'e']");
  assert.arrayEqual('test'.split(/(?:)/, -1), ['t', 'e', 's', 't'], "'test'.split(/(?:)/, -1) results in ['t', 'e', 's', 't']");
  assert.arrayEqual('test'.split(/(?:)/, undefined), ['t', 'e', 's', 't'], "'test'.split(/(?:)/, undefined) results in ['t', 'e', 's', 't']");
  assert.arrayEqual('test'.split(/(?:)/, null), [], "'test'.split(/(?:)/, null) results in []");
  assert.arrayEqual('test'.split(/(?:)/, NaN), [], "'test'.split(/(?:)/, NaN) results in []");
  assert.arrayEqual('test'.split(/(?:)/, true), ['t'], "'test'.split(/(?:)/, true) results in ['t']");
  assert.arrayEqual('test'.split(/(?:)/, '2'), ['t', 'e'], "'test'.split(/(?:)/, '2') results in ['t', 'e']");
  assert.arrayEqual('test'.split(/(?:)/, 'two'), [], "'test'.split(/(?:)/, 'two') results in []");
  assert.arrayEqual('a'.split(/-/), ['a'], "'a'.split(/-/) results in ['a']");
  assert.arrayEqual('a'.split(/-?/), ['a'], "'a'.split(/-?/) results in ['a']");
  assert.arrayEqual('a'.split(/-??/), ['a'], "'a'.split(/-??/) results in ['a']");
  assert.arrayEqual('a'.split(/a/), ['', ''], "'a'.split(/a/) results in ['', '']");
  assert.arrayEqual('a'.split(/a?/), ['', ''], "'a'.split(/a?/) results in ['', '']");
  assert.arrayEqual('a'.split(/a??/), ['a'], "'a'.split(/a??/) results in ['a']");
  assert.arrayEqual('ab'.split(/-/), ['ab'], "'ab'.split(/-/) results in ['ab']");
  assert.arrayEqual('ab'.split(/-?/), ['a', 'b'], "'ab'.split(/-?/) results in ['a', 'b']");
  assert.arrayEqual('ab'.split(/-??/), ['a', 'b'], "'ab'.split(/-??/) results in ['a', 'b']");
  assert.arrayEqual('a-b'.split(/-/), ['a', 'b'], "'a-b'.split(/-/) results in ['a', 'b']");
  assert.arrayEqual('a-b'.split(/-?/), ['a', 'b'], "'a-b'.split(/-?/) results in ['a', 'b']");
  assert.arrayEqual('a-b'.split(/-??/), ['a', '-', 'b'], "'a-b'.split(/-??/) results in ['a', '-', 'b']");
  assert.arrayEqual('a--b'.split(/-/), ['a', '', 'b'], "'a--b'.split(/-/) results in ['a', '', 'b']");
  assert.arrayEqual('a--b'.split(/-?/), ['a', '', 'b'], "'a--b'.split(/-?/) results in ['a', '', 'b']");
  assert.arrayEqual('a--b'.split(/-??/), ['a', '-', '-', 'b'], "'a--b'.split(/-??/) results in ['a', '-', '-', 'b']");
  assert.arrayEqual(''.split(/()()/), [], "''.split(/()()/) results in []");
  assert.arrayEqual('.'.split(/()()/), ['.'], "'.'.split(/()()/) results in ['.']");
  assert.arrayEqual('.'.split(/(.?)(.?)/), ['', '.', '', ''], "'.'.split(/(.?)(.?)/) results in ['', '.', '', '']");
  assert.arrayEqual('.'.split(/(.??)(.??)/), ['.'], "'.'.split(/(.??)(.??)/) results in ['.']");
  if (!IE8_UNMATCHED_CAPTURES_BUG) {
    // eslint-disable-next-line regexp/optimal-quantifier-concatenation -- ignore
    assert.arrayEqual('.'.split(/(.)?(.)?/), ['', '.', undefined, ''], "'.'.split(/(.)?(.)?/) results in ['', '.', undefined, '']");
    assert.arrayEqual('A<B>bold</B>and<CODE>coded</CODE>'.split(/<(\/)?([^<>]+)>/), ['A', undefined, 'B', 'bold', '/', 'B', 'and', undefined, 'CODE', 'coded', '/', 'CODE', ''], "'A<B>bold</B>and<CODE>coded</CODE>'.split(/<(\\/)?([^<>]+)>/) results in ['A', undefined, 'B', 'bold', '/', 'B', 'and', undefined, 'CODE', 'coded', '/', 'CODE', '']");
    assert.arrayEqual('tesst'.split(/(s)*/), ['t', undefined, 'e', 's', 't'], "'tesst'.split(/(s)*/) results in ['t', undefined, 'e', 's', 't']");
    assert.arrayEqual('tesst'.split(/(s)*?/), ['t', undefined, 'e', undefined, 's', undefined, 's', undefined, 't'], "'tesst'.split(/(s)*?/) results in ['t', undefined, 'e', undefined, 's', undefined, 's', undefined, 't']");
  }
  assert.arrayEqual('tesst'.split(/(s*)/), ['t', '', 'e', 'ss', 't'], "'tesst'.split(/(s*)/) results in ['t', '', 'e', 'ss', 't']");
  assert.arrayEqual('tesst'.split(/(s*?)/), ['t', '', 'e', '', 's', '', 's', '', 't'], "'tesst'.split(/(s*?)/) results in ['t', '', 'e', '', 's', '', 's', '', 't']");
  assert.arrayEqual('tesst'.split(/s*/), ['t', 'e', 't'], "'tesst'.split(/s*/) results in ['t', 'e', 't']");
  assert.arrayEqual('tesst'.split(/(?=s+)/), ['te', 's', 'st'], "'tesst'.split(/(?=s+)/) results in ['te', 's', 'st']");
  assert.arrayEqual('test'.split('t'), ['', 'es', ''], "'test'.split('t') results in ['', 'es', '']");
  assert.arrayEqual('test'.split('es'), ['t', 't'], "'test'.split('es') results in ['t', 't']");
  assert.arrayEqual('test'.split(/t/), ['', 'es', ''], "'test'.split(/t/) results in ['', 'es', '']");
  assert.arrayEqual('test'.split(/es/), ['t', 't'], "'test'.split(/es/) results in ['t', 't']");
  assert.arrayEqual('test'.split(/(t)/), ['', 't', 'es', 't', ''], "'test'.split(/(t)/) results in ['', 't', 'es', 't', '']");
  assert.arrayEqual('test'.split(/(es)/), ['t', 'es', 't'], "'test'.split(/(es)/) results in ['t', 'es', 't']");
  assert.arrayEqual('test'.split(/(t)(e)(s)(t)/), ['', 't', 'e', 's', 't', ''], "'test'.split(/(t)(e)(s)(t)/) results in ['', 't', 'e', 's', 't', '']");
  assert.arrayEqual('.'.split(/(((.((.??)))))/), ['', '.', '.', '.', '', '', ''], "'.'.split(/(((.((.??)))))/) results in ['', '.', '.', '.', '', '', '']");
  assert.arrayEqual('.'.split(/(((((.??)))))/), ['.'], "'.'.split(/(((((.??)))))/) results in ['.']");
  assert.arrayEqual('a b c d'.split(/ /, -(2 ** 32) + 1), ['a'], "'a b c d'.split(/ /, -(2 ** 32) + 1) results in ['a']");
  assert.arrayEqual('a b c d'.split(/ /, 2 ** 32 + 1), ['a'], "'a b c d'.split(/ /, 2 ** 32 + 1) results in ['a']");
  assert.arrayEqual('a b c d'.split(/ /, Infinity), [], "'a b c d'.split(/ /, Infinity) results in []");
  let instance = Object(true);
  instance.split = String.prototype.split;
  let split = instance.split(true, false);
  assert.same(typeof split, 'object', 'S15.5.4.14_A1_T1 #1');
  assert.same(split.constructor, Array, 'S15.5.4.14_A1_T1 #2');
  assert.same(split.length, 0, 'S15.5.4.14_A1_T1 #3');
  instance = Object(false);
  instance.split = String.prototype.split;
  split = instance.split(false, 0, null);
  assert.same(typeof split, 'object', 'S15.5.4.14_A1_T2 #1');
  assert.same(split.constructor, Array, 'S15.5.4.14_A1_T2 #2');
  assert.same(split.length, 0, 'S15.5.4.14_A1_T2 #3');
  split = ''.split();
  assert.same(typeof split, 'object', 'S15.5.4.14_A1_T4 #1');
  assert.same(split.constructor, Array, 'S15.5.4.14_A1_T4 #2');
  assert.same(split.length, 1, 'S15.5.4.14_A1_T4 #3');
  assert.same(split[0], '', 'S15.5.4.14_A1_T4 #4');
  split = 'gnulluna'.split(null);
  assert.same(typeof split, 'object', 'S15.5.4.14_A1_T5 #1');
  assert.same(split.constructor, Array, 'S15.5.4.14_A1_T5 #2');
  assert.same(split.length, 2, 'S15.5.4.14_A1_T5 #3');
  assert.same(split[0], 'g', 'S15.5.4.14_A1_T5 #4');
  assert.same(split[1], 'una', 'S15.5.4.14_A1_T5 #5');
  if (NATIVE) {
    split = Object('1undefined').split(undefined);
    assert.same(typeof split, 'object', 'S15.5.4.14_A1_T6 #1');
    assert.same(split.constructor, Array, 'S15.5.4.14_A1_T6 #2');
    assert.same(split.length, 1, 'S15.5.4.14_A1_T6 #3');
    assert.same(split[0], '1undefined', 'S15.5.4.14_A1_T6 #4');
    split = 'undefinedd'.split(undefined);
    assert.same(typeof split, 'object', 'S15.5.4.14_A1_T7 #1');
    assert.same(split.constructor, Array, 'S15.5.4.14_A1_T7 #2');
    assert.same(split.length, 1, 'S15.5.4.14_A1_T7 #3');
    assert.same(split[0], 'undefinedd', 'S15.5.4.14_A1_T7 #4');
    split = String({
      toString() { /* empty */ },
    }).split(undefined);
    assert.same(typeof split, 'object', 'S15.5.4.14_A1_T8 #1');
    assert.same(split.constructor, Array, 'S15.5.4.14_A1_T8 #2');
    assert.same(split.length, 1, 'S15.5.4.14_A1_T8 #3');
    assert.same(split[0], 'undefined', 'S15.5.4.14_A1_T8 #4');
  }
  split = new String({
    valueOf() { /* empty */ },
    toString: undefined,
  }).split(() => { /* empty */ });
  assert.same(typeof split, 'object', 'S15.5.4.14_A1_T9 #1');
  assert.same(split.constructor, Array, 'S15.5.4.14_A1_T9 #2');
  assert.same(split.length, 1, 'S15.5.4.14_A1_T9 #3');
  assert.same(split[0], 'undefined', 'S15.5.4.14_A1_T9 #4');
  split = 'ABB\u0041BABAB'.split({
    toString() {
      return '\u0042B';
    },
  }, {
    valueOf() {
      return true;
    },
  });
  assert.same(typeof split, 'object', 'S15.5.4.14_A1_T10 #1');
  assert.same(split.constructor, Array, 'S15.5.4.14_A1_T10 #2');
  assert.same(split.length, 1, 'S15.5.4.14_A1_T10 #3');
  assert.same(split[0], 'A', 'S15.5.4.14_A1_T10 #4');
  try {
    'ABB\u0041BABAB'.split({
      toString() {
        return '\u0041B';
      },
    }, {
      valueOf() {
        throw new Error('intointeger');
      },
    });
    assert.avoid('S15.5.4.14_A1_T11 #1 lead to throwing exception');
  } catch (error) {
    assert.same(error.message, 'intointeger', 'S15.5.4.14_A1_T11 #2');
  }
  if (NATIVE) {
    try {
      new String('ABB\u0041BABAB').split({
        toString() {
          return '\u0041B';
        },
      }, {
        valueOf() {
          return {};
        },
        toString() {
          throw new Error('intointeger');
        },
      });
      assert.avoid('S15.5.4.14_A1_T12 #1 lead to throwing exception');
    } catch (error) {
      assert.same(error.message, 'intointeger', 'S15.5.4.14_A1_T12 #2');
    }
  }
  split = 'ABB\u0041BABAB\u0042cc^^\u0042Bvv%%B\u0042xxx'.split({
    toString() {
      return '\u0042\u0042';
    },
  }, {
    valueOf() {
      return {};
    },
    toString() {
      return '2';
    },
  });
  assert.same(typeof split, 'object', 'S15.5.4.14_A1_T13 #1');
  assert.same(split.constructor, Array, 'S15.5.4.14_A1_T13 #2');
  assert.same(split.length, 2, 'S15.5.4.14_A1_T13 #3');
  assert.same(split[0], 'A', 'S15.5.4.14_A1_T13 #4');
  assert.same(split[1], 'ABABA', 'S15.5.4.14_A1_T13 #5');
  if (NATIVE) {
    try {
      instance = Object(10001.10001);
      instance.split = String.prototype.split;
      instance.split({
        toString() {
          throw new Error('intostr');
        },
      }, {
        valueOf() {
          throw new Error('intoint');
        },
      });
      assert.avoid('S15.5.4.14_A1_T14 #1 lead to throwing exception');
    } catch (error) {
      assert.same(error.message, 'intoint', 'S15.5.4.14_A1_T14 #2');
    }
    try {
      class F {
        constructor(value) {
          this.value = value;
        }
        valueOf() {
          return `${ this.value }`;
        }
        toString() {
          return new Number();
        }
      }
      F.prototype.split = String.prototype.split;
      new F().split({
        toString() {
          return {};
        },
        valueOf() {
          throw new Error('intostr');
        },
      }, {
        valueOf() {
          throw new Error('intoint');
        },
      });
      assert.avoid('S15.5.4.14_A1_T15 #1 lead to throwing exception');
    } catch (error) {
      assert.same(error.message, 'intoint', 'S15.5.4.14_A1_T15 #2');
    }
  }
  try {
    String.prototype.split.call(6776767677.006771, {
      toString() {
        return /77/g;
      },
    });
    assert.avoid('S15.5.4.14_A1_T16 #1 lead to throwing exception');
  } catch (error) {
    assert.true(error instanceof TypeError, 'S15.5.4.14_A1_T16 #2');
  }
  split = String.prototype.split.call(6776767677.006771, /77/g);
  assert.same(typeof split, 'object', 'S15.5.4.14_A1_T17 #1');
  assert.same(split.constructor, Array, 'S15.5.4.14_A1_T17 #2');
  assert.same(split.length, 4, 'S15.5.4.14_A1_T17 #3');
  assert.same(split[0], '6', 'S15.5.4.14_A1_T17 #4');
  assert.same(split[1], '67676', 'S15.5.4.14_A1_T17 #5');
  assert.same(split[2], '.006', 'S15.5.4.14_A1_T17 #6');
  assert.same(split[3], '1', 'S15.5.4.14_A1_T17 #7');
  split = String.prototype.split.call(6776767677.006771, /00/, 1);
  assert.same(typeof split, 'object', 'S15.5.4.14_A1_T18 #1');
  assert.same(split.constructor, Array, 'S15.5.4.14_A1_T18 #2');
  assert.same(split.length, 1, 'S15.5.4.14_A1_T18 #3');
  assert.same(split[0], '6776767677.', 'S15.5.4.14_A1_T18 #4');
  split = Object('one,two,three,four,five').split(',');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T1 #1');
  assert.same(split.length, 5, 'S15.5.4.14_A2_T1 #2');
  assert.same(split[0], 'one', 'S15.5.4.14_A2_T1 #3');
  assert.same(split[1], 'two', 'S15.5.4.14_A2_T1 #4');
  assert.same(split[2], 'three', 'S15.5.4.14_A2_T1 #5');
  assert.same(split[3], 'four', 'S15.5.4.14_A2_T1 #6');
  assert.same(split[4], 'five', 'S15.5.4.14_A2_T1 #7');
  split = Object('one two three four five').split(' ');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T2 #1');
  assert.same(split.length, 5, 'S15.5.4.14_A2_T2 #2');
  assert.same(split[0], 'one', 'S15.5.4.14_A2_T2 #3');
  assert.same(split[1], 'two', 'S15.5.4.14_A2_T2 #4');
  assert.same(split[2], 'three', 'S15.5.4.14_A2_T2 #5');
  assert.same(split[3], 'four', 'S15.5.4.14_A2_T2 #6');
  assert.same(split[4], 'five', 'S15.5.4.14_A2_T2 #7');
  split = Object('one two three four five').split(RegExp(' '), 2);
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T3 #1');
  assert.same(split.length, 2, 'S15.5.4.14_A2_T3 #2');
  assert.same(split[0], 'one', 'S15.5.4.14_A2_T3 #3');
  assert.same(split[1], 'two', 'S15.5.4.14_A2_T3 #4');
  split = Object('one two three').split('');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T4 #1');
  assert.same(split.length, 'one two three'.length, 'S15.5.4.14_A2_T4 #2');
  assert.same(split[0], 'o', 'S15.5.4.14_A2_T4 #3');
  assert.same(split[1], 'n', 'S15.5.4.14_A2_T4 #4');
  assert.same(split[11], 'e', 'S15.5.4.14_A2_T4 #5');
  assert.same(split[12], 'e', 'S15.5.4.14_A2_T4 #6');
  split = Object('one-1,two-2,four-4').split(/,/);
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T5 #1');
  assert.same(split.length, 3, 'S15.5.4.14_A2_T5 #2');
  assert.same(split[0], 'one-1', 'S15.5.4.14_A2_T5 #3');
  assert.same(split[1], 'two-2', 'S15.5.4.14_A2_T5 #4');
  assert.same(split[2], 'four-4', 'S15.5.4.14_A2_T5 #5');
  let string = Object('one-1 two-2 three-3');
  split = string.split('');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T6 #1');
  assert.same(split.length, string.length, 'S15.5.4.14_A2_T6 #2');
  for (let i = 0, { length } = split; i < length; ++i) {
    assert.same(split[i], string.charAt(i), `S15.5.4.14_A2_T6 #${ i + 3 }`);
  }
  if (NATIVE) {
    string = 'thisundefinedisundefinedaundefinedstringundefinedobject';
    split = string.split(undefined);
    assert.same(split.constructor, Array, 'S15.5.4.14_A2_T7 #1');
    assert.same(split.length, 1, 'S15.5.4.14_A2_T7 #2');
    assert.same(split[0], string, 'S15.5.4.14_A2_T7 #3');
  }
  string = 'thisnullisnullanullstringnullobject';
  let expected = ['this', 'is', 'a', 'string', 'object'];
  split = string.split(null);
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T8 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A2_T8 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A2_T8 #${ i + 3 }`);
  }
  string = 'thistrueistrueatruestringtrueobject';
  expected = ['this', 'is', 'a', 'string', 'object'];
  split = string.split(true);
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T9 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A2_T9 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A2_T9 #${ i + 3 }`);
  }
  string = 'this123is123a123string123object';
  expected = ['this', 'is', 'a', 'string', 'object'];
  split = string.split(123);
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T10 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A2_T10 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A2_T10 #${ i + 3 }`);
  }
  split = Object('one-1,two-2,four-4').split(':');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T11 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A2_T11 #2');
  assert.same(split[0], 'one-1,two-2,four-4', 'S15.5.4.14_A2_T11 #3');
  split = Object('one-1 two-2 four-4').split('r-42');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T12 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A2_T12 #2');
  assert.same(split[0], 'one-1 two-2 four-4', 'S15.5.4.14_A2_T12 #3');
  split = Object('one-1 two-2 four-4').split('-4');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T13 #1');
  assert.same(split.length, 2, 'S15.5.4.14_A2_T13 #2');
  assert.same(split[0], 'one-1 two-2 four', 'S15.5.4.14_A2_T13 #3');
  assert.same(split[1], '', 'S15.5.4.14_A2_T13 #4');
  split = Object('one-1 two-2 four-4').split('on');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T14 #1');
  assert.same(split.length, 2, 'S15.5.4.14_A2_T14 #2');
  assert.same(split[0], '', 'S15.5.4.14_A2_T14 #3');
  assert.same(split[1], 'e-1 two-2 four-4', 'S15.5.4.14_A2_T14 #4');
  split = new String().split('');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T15 #1');
  assert.same(split.length, 0, 'S15.5.4.14_A2_T15 #2');
  assert.same(split[0], undefined, 'S15.5.4.14_A2_T15 #3');
  split = new String().split(' ');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T16 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A2_T16 #2');
  assert.same(split[0], '', 'S15.5.4.14_A2_T16 #3');
  split = Object(' ').split('');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T17 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A2_T17 #2');
  assert.same(split[0], ' ', 'S15.5.4.14_A2_T17 #3');
  split = Object(' ').split(' ');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T18 #1');
  assert.same(split.length, 2, 'S15.5.4.14_A2_T18 #2');
  assert.same(split[0], '', 'S15.5.4.14_A2_T18 #3');
  assert.same(split[1], '', 'S15.5.4.14_A2_T18 #4');
  split = ''.split('x');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T19 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A2_T19 #2');
  assert.same(split[0], '', 'S15.5.4.14_A2_T19 #3');
  string = Object('one-1 two-2 three-3');
  split = string.split(new RegExp());
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T20 #1');
  assert.same(split.length, string.length, 'S15.5.4.14_A2_T20 #2');
  for (let i = 0, { length } = split; i < length; ++i) {
    assert.same(split[i], string.charAt(i), `S15.5.4.14_A2_T20 #${ i + 3 }`);
  }
  split = Object('hello').split('ll');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T21 #1');
  assert.same(split.length, 2, 'S15.5.4.14_A2_T21 #2');
  assert.same(split[0], 'he', 'S15.5.4.14_A2_T21 #3');
  assert.same(split[1], 'o', 'S15.5.4.14_A2_T21 #4');
  split = Object('hello').split('l');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T22 #1');
  assert.same(split.length, 3, 'S15.5.4.14_A2_T22 #2');
  assert.same(split[0], 'he', 'S15.5.4.14_A2_T22 #3');
  assert.same(split[1], '', 'S15.5.4.14_A2_T22 #4');
  assert.same(split[2], 'o', 'S15.5.4.14_A2_T22 #5');
  split = Object('hello').split('x');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T23 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A2_T23 #2');
  assert.same(split[0], 'hello', 'S15.5.4.14_A2_T23 #3');
  split = Object('hello').split('h');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T24 #1');
  assert.same(split.length, 2, 'S15.5.4.14_A2_T24 #2');
  assert.same(split[0], '', 'S15.5.4.14_A2_T24 #3');
  assert.same(split[1], 'ello', 'S15.5.4.14_A2_T24 #4');
  split = Object('hello').split('o');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T25 #1');
  assert.same(split.length, 2, 'S15.5.4.14_A2_T25 #2');
  assert.same(split[0], 'hell', 'S15.5.4.14_A2_T25 #3');
  assert.same(split[1], '', 'S15.5.4.14_A2_T25 #4');
  split = Object('hello').split('hello');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T26 #1');
  assert.same(split.length, 2, 'S15.5.4.14_A2_T26 #2');
  assert.same(split[0], '', 'S15.5.4.14_A2_T26 #3');
  assert.same(split[1], '', 'S15.5.4.14_A2_T26 #4');
  split = Object('hello').split(undefined);
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T27 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A2_T27 #2');
  assert.same(split[0], 'hello', 'S15.5.4.14_A2_T27 #3');
  split = Object('hello').split('hellothere');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T28 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A2_T28 #2');
  assert.same(split[0], 'hello', 'S15.5.4.14_A2_T28 #3');
  instance = Object(100111122133144160);
  instance.split = String.prototype.split;
  split = instance.split(1);
  expected = ['', '00', '', '', '', '22', '33', '44', '60'];
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T29 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A2_T29 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A2_T29 #${ i + 3 }`);
  }
  instance = Object(100111122133144160);
  instance.split = String.prototype.split;
  split = instance.split(1, 1);
  expected = [''];
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T30 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A2_T30 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A2_T30 #${ i + 3 }`);
  }
  instance = Object(100111122133144160);
  instance.split = String.prototype.split;
  split = instance.split(1, 2);
  expected = ['', '00'];
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T31 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A2_T31 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A2_T31 #${ i + 3 }`);
  }
  instance = Object(100111122133144160);
  instance.split = String.prototype.split;
  split = instance.split(1, 0);
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T32 #1');
  assert.same(split.length, 0, 'S15.5.4.14_A2_T32 #2');
  instance = Object(100111122133144160);
  instance.split = String.prototype.split;
  split = instance.split(1, 100);
  expected = ['', '00', '', '', '', '22', '33', '44', '60'];
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T33 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A2_T33 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A2_T33 #${ i + 3 }`);
  }
  instance = Object(100111122133144160);
  instance.split = String.prototype.split;
  split = instance.split(1, undefined);
  expected = ['', '00', '', '', '', '22', '33', '44', '60'];
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T34 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A2_T34 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A2_T34 #${ i + 3 }`);
  }
  instance = Object(100111122133144160);
  instance.split = String.prototype.split;
  split = instance.split(1, 2 ** 32 - 1);
  expected = ['', '00', '', '', '', '22', '33', '44', '60'];
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T35 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A2_T35 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A2_T35 #${ i + 3 }`);
  }
  instance = Object(100111122133144160);
  instance.split = String.prototype.split;
  split = instance.split(1, 'boo');
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T36 #1');
  assert.same(split.length, 0, 'S15.5.4.14_A2_T36 #2');
  instance = Object(100111122133144160);
  instance.split = String.prototype.split;
  split = instance.split(1, -(2 ** 32) + 1);
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T37 #1');
  assert.arrayEqual(split, [''], 'S15.5.4.14_A2_T37 #2');
  instance = Object(100111122133144160);
  instance.split = String.prototype.split;
  split = instance.split(1, NaN);
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T38 #1');
  assert.same(split.length, 0, 'S15.5.4.14_A2_T38 #2');
  split = Object('hello').split('l', 0);
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T39 #1');
  assert.same(split.length, 0, 'S15.5.4.14_A2_T39 #2');
  split = Object('hello').split('l', 1);
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T40 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A2_T40 #2');
  assert.same(split[0], 'he', 'S15.5.4.14_A2_T40 #3');
  split = Object('hello').split('l', 2);
  expected = ['he', ''];
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T41 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A2_T41 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A2_T41 #${ i + 3 }`);
  }
  split = Object('hello').split('l', 3);
  expected = ['he', '', 'o'];
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T42 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A2_T42 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A2_T42 #${ i + 3 }`);
  }
  split = Object('hello').split('l', 4);
  expected = ['he', '', 'o'];
  assert.same(split.constructor, Array, 'S15.5.4.14_A2_T43 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A2_T43 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A2_T43 #${ i + 3 }`);
  }
  split = Object('one,two,three,four,five').split();
  assert.same(split.constructor, Array, 'S15.5.4.14_A3_T1 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A3_T1 #2');
  assert.same(split[0], 'one,two,three,four,five', 'S15.5.4.14_A3_T1 #3');
  split = String.prototype.split.call({});
  assert.same(split.constructor, Array, 'S15.5.4.14_A3_T2 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A3_T2 #2');
  assert.same(split[0], '[object Object]', 'S15.5.4.14_A3_T2 #3');
  split = String.prototype.split.call({
    toString() {
      return 'function(){}';
    },
  });
  assert.same(split.constructor, Array, 'S15.5.4.14_A3_T3 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A3_T3 #2');
  assert.same(split[0], 'function(){}', 'S15.5.4.14_A3_T3 #3');
  split = String.prototype.split.call(Object(NaN));
  assert.same(split.constructor, Array, 'S15.5.4.14_A3_T4 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A3_T4 #2');
  assert.same(split[0], 'NaN', 'S15.5.4.14_A3_T4 #3');
  split = String.prototype.split.call(Object(-1234567890));
  assert.same(split.constructor, Array, 'S15.5.4.14_A3_T5 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A3_T5 #2');
  assert.same(split[0], '-1234567890', 'S15.5.4.14_A3_T5 #3');
  instance = Object(-1e21);
  split = String.prototype.split.call(instance);
  assert.same(split.constructor, Array, 'S15.5.4.14_A3_T6 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A3_T6 #2');
  assert.same(split[0], instance.toString(), 'S15.5.4.14_A3_T6 #3');
  split = String.prototype.split.call(Math);
  assert.same(split.constructor, Array, 'S15.5.4.14_A3_T7 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A3_T7 #2');
  assert.same(split[0], '[object Math]', 'S15.5.4.14_A3_T7 #3');
  split = String.prototype.split.call([1, 2, 3, 4, 5]);
  assert.same(split.constructor, Array, 'S15.5.4.14_A3_T8 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A3_T8 #2');
  assert.same(split[0], '1,2,3,4,5', 'S15.5.4.14_A3_T8 #3');
  split = String.prototype.split.call(Object(false));
  assert.same(split.constructor, Array, 'S15.5.4.14_A3_T9 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A3_T9 #2');
  assert.same(split[0], 'false', 'S15.5.4.14_A3_T9 #3');
  split = String.prototype.split.call(new String());
  assert.same(split.constructor, Array, 'S15.5.4.14_A3_T10 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A3_T10 #2');
  assert.same(split[0], '', 'S15.5.4.14_A3_T10 #3');
  split = String.prototype.split.call(Object(' '));
  assert.same(split.constructor, Array, 'S15.5.4.14_A3_T11 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A3_T11 #2');
  assert.same(split[0], ' ', 'S15.5.4.14_A3_T11 #3');
  if (NATIVE) {
    split = Object('hello').split(/l/);
    assert.same(split.constructor, Array, 'S15.5.4.14_A4_T1 #1');
    assert.same(split.length, 3, 'S15.5.4.14_A4_T1 #2');
    assert.same(split[0], 'he', 'S15.5.4.14_A4_T1 #3');
    assert.same(split[1], '', 'S15.5.4.14_A4_T1 #4');
    assert.same(split[2], 'o', 'S15.5.4.14_A4_T1 #5');
  }
  split = Object('hello').split(/l/, 0);
  assert.same(split.constructor, Array, 'S15.5.4.14_A4_T2 #1');
  assert.same(split.length, 0, 'S15.5.4.14_A4_T2 #2');
  split = Object('hello').split(/l/, 1);
  assert.same(split.constructor, Array, 'S15.5.4.14_A4_T3 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A4_T3 #2');
  assert.same(split[0], 'he', 'S15.5.4.14_A4_T3 #3');
  if (NATIVE) {
    split = Object('hello').split(/l/, 2);
    assert.same(split.constructor, Array, 'S15.5.4.14_A4_T4 #1');
    assert.same(split.length, 2, 'S15.5.4.14_A4_T4 #2');
    assert.same(split[0], 'he', 'S15.5.4.14_A4_T4 #3');
    assert.same(split[1], '', 'S15.5.4.14_A4_T4 #4');
    split = Object('hello').split(/l/, 3);
    assert.same(split.constructor, Array, 'S15.5.4.14_A4_T5 #1');
    assert.same(split.length, 3, 'S15.5.4.14_A4_T5 #2');
    assert.same(split[0], 'he', 'S15.5.4.14_A4_T5 #3');
    assert.same(split[1], '', 'S15.5.4.14_A4_T5 #4');
    assert.same(split[2], 'o', 'S15.5.4.14_A4_T5 #5');
    split = Object('hello').split(/l/, 4);
    assert.same(split.constructor, Array, 'S15.5.4.14_A4_T6 #1');
    assert.same(split.length, 3, 'S15.5.4.14_A4_T6 #2');
    assert.same(split[0], 'he', 'S15.5.4.14_A4_T6 #3');
    assert.same(split[1], '', 'S15.5.4.14_A4_T6 #4');
    assert.same(split[2], 'o', 'S15.5.4.14_A4_T6 #5');
    split = Object('hello').split(/l/, undefined);
    assert.same(split.constructor, Array, 'S15.5.4.14_A4_T7 #1');
    assert.same(split.length, 3, 'S15.5.4.14_A4_T7 #2');
    assert.same(split[0], 'he', 'S15.5.4.14_A4_T7 #3');
    assert.same(split[1], '', 'S15.5.4.14_A4_T7 #4');
    assert.same(split[2], 'o', 'S15.5.4.14_A4_T7 #5');
  }
  split = Object('hello').split(/l/, 'hi');
  assert.same(split.constructor, Array, 'S15.5.4.14_A4_T8 #1');
  assert.same(split.length, 0, 'S15.5.4.14_A4_T8 #2');
  split = Object('hello').split(new RegExp());
  expected = ['h', 'e', 'l', 'l', 'o'];
  assert.same(split.constructor, Array, 'S15.5.4.14_A4_T10 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A4_T10 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A4_T10 #${ i + 3 }`);
  }
  split = Object('hello').split(new RegExp(), 0);
  assert.same(split.constructor, Array, 'S15.5.4.14_A4_T11 #1');
  assert.same(split.length, 0, 'S15.5.4.14_A4_T11 #2');
  split = Object('hello').split(new RegExp(), 1);
  assert.same(split.constructor, Array, 'S15.5.4.14_A4_T12 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A4_T12 #2');
  assert.same(split[0], 'h', 'S15.5.4.14_A4_T12 #3');
  split = Object('hello').split(new RegExp(), 2);
  expected = ['h', 'e'];
  assert.same(split.constructor, Array, 'S15.5.4.14_A4_T13 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A4_T13 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A4_T13 #${ i + 3 }`);
  }
  split = Object('hello').split(new RegExp(), 3);
  expected = ['h', 'e', 'l'];
  assert.same(split.constructor, Array, 'S15.5.4.14_A4_T14 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A4_T14 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A4_T14 #${ i + 3 }`);
  }
  split = Object('hello').split(new RegExp(), 4);
  expected = ['h', 'e', 'l', 'l'];
  assert.same(split.constructor, Array, 'S15.5.4.14_A4_T15 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A4_T15 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A4_T15 #${ i + 3 }`);
  }
  split = Object('hello').split(new RegExp(), undefined);
  expected = ['h', 'e', 'l', 'l', 'o'];
  assert.same(split.constructor, Array, 'S15.5.4.14_A4_T16 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A4_T16 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A4_T16 #${ i + 3 }`);
  }
  split = Object('hello').split(new RegExp(), 'hi');
  assert.same(split.constructor, Array, 'S15.5.4.14_A4_T18 #1');
  assert.same(split.length, 0, 'S15.5.4.14_A4_T18 #2');
  split = Object('a b c de f').split(/\s/);
  expected = ['a', 'b', 'c', 'de', 'f'];
  assert.same(split.constructor, Array, 'S15.5.4.14_A4_T19 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A4_T19 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A4_T19 #${ i + 3 }`);
  }
  split = Object('a b c de f').split(/\s/, 3);
  expected = ['a', 'b', 'c'];
  assert.same(split.constructor, Array, 'S15.5.4.14_A4_T20 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A4_T20 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A4_T20 #${ i + 3 }`);
  }
  split = Object('a b c de f').split(/X/);
  assert.same(split.constructor, Array, 'S15.5.4.14_A4_T21 #1');
  assert.same(split.length, 1, 'S15.5.4.14_A4_T21 #2');
  assert.same(split[0], 'a b c de f', 'S15.5.4.14_A4_T21 #3');
  split = Object('dfe23iu 34 =+65--').split(/\d+/);
  expected = ['dfe', 'iu ', ' =+', '--'];
  assert.same(split.constructor, Array, 'S15.5.4.14_A4_T22 #1');
  assert.same(split.length, expected.length, 'S15.5.4.14_A4_T22 #2');
  for (let i = 0, { length } = expected; i < length; ++i) {
    assert.same(expected[i], split[i], `S15.5.4.14_A4_T22 #${ i + 3 }`);
  }
  if (NATIVE) {
    split = Object('abc').split(/[a-z]/);
    expected = ['', '', '', ''];
    assert.same(split.constructor, Array, 'S15.5.4.14_A4_T24 #1');
    assert.same(split.length, expected.length, 'S15.5.4.14_A4_T24 #2');
    for (let i = 0, { length } = expected; i < length; ++i) {
      assert.same(expected[i], split[i], `S15.5.4.14_A4_T24 #${ i + 3 }`);
    }
  }

  assert.throws(() => ''.split.call(Symbol('split test'), /./), 'throws on symbol context');
});

QUnit.test('String#split ignores an empty match at the end of the string', assert => {
  assert.arrayEqual('ab'.split(/$/), ['ab'], 'end anchor');
  assert.arrayEqual('a\nb'.split(/$/m), ['a', '\nb'], 'multiline end anchor');
  assert.arrayEqual('a\n'.split(/^/m), ['a\n'], 'multiline start anchor');
  assert.arrayEqual('ab'.split(/\b/), ['ab'], 'word boundary');
  assert.arrayEqual('a,b'.split(/,|$/), ['a', 'b'], 'alternative');
  assert.arrayEqual('ab'.split(/($)/), ['ab'], 'captures');
  assert.arrayEqual('ab'.split(/$/, 1), ['ab'], 'limit of 1');
  assert.arrayEqual('ab'.split(/$/, 2), ['ab'], 'limit of 2');
  assert.arrayEqual('a,b'.split(/,|$/, 2), ['a', 'b'], 'limit that cuts the match off');
  assert.arrayEqual('ab'.split(/(x)?$/, 2), ['ab'], 'limit inside captures');
  assert.arrayEqual(''.split(/$/), [], 'empty string');
  // The last match is not empty here.
  assert.arrayEqual('ab '.split(/\s*$/), ['ab', ''], 'usual match at the end');
  assert.arrayEqual('a,b,'.split(/,|$/), ['a', 'b', ''], 'usual match before the end anchor');
  assert.arrayEqual('a,b,'.split(/,/, 3), ['a', 'b', ''], 'usual match at the end, limit of 3');
});

QUnit.test('String#split counts captures toward the limit', assert => {
  const re = /(,)/;
  assert.arrayEqual('a,b,c'.split(re, 0), []);
  assert.arrayEqual('a,b,c'.split(re, 1), ['a'], 'before a capture');
  assert.arrayEqual('a,b,c'.split(re, 2), ['a', ','], 'on a capture');
  assert.arrayEqual('a,b,c'.split(re, 2 ** 32 + 2), ['a', ','], 'wrapped limit');
  assert.arrayEqual('a,b,c'.split(re, -1), ['a', ',', 'b', ',', 'c'], 'above the result length');
  assert.arrayEqual('a/b/c/b/d'.split(/(b)(.)/, 2), ['a/', 'b'], 'between captures');
  assert.arrayEqual('a/b/c/b/d'.split(/(b)(.)/, 3), ['a/', 'b', '/'], 'after both captures');
  assert.arrayEqual('abc'.split(/()/, 2), ['a', ''], 'empty match');
  if (!IE8_UNMATCHED_CAPTURES_BUG) {
    assert.arrayEqual('a/b/cb'.split(/(b)(x)?/, 3), ['a/', 'b', undefined], 'unmatched capture');
  }
});

QUnit.test('RegExp#@@split appearance', assert => {
  const split = /./[Symbol.split];
  assert.isFunction(split);
  // assert.name(split, '[Symbol.split]');
  assert.arity(split, 2);
  assert.looksNative(split);
  assert.nonEnumerable(RegExp.prototype, Symbol.split);
});

QUnit.test('RegExp#@@split basic behavior', assert => {
  assert.same(/\s/[Symbol.split]('a b c de f').length, 5);
  assert.same(/\s/[Symbol.split]('a b c de f', undefined).length, 5);
  assert.same(/\s/[Symbol.split]('a b c de f', 1).length, 1);
  assert.same(/\s/[Symbol.split]('a b c de f', 10).length, 5);
  assert.arrayEqual(/$/[Symbol.split]('ab'), ['ab'], 'empty match at the end');
  assert.arrayEqual(/(b)/[Symbol.split]('a/b/cb', 2), ['a/', 'b'], 'limit reached on a capture');

  // ChakraCore can split surrogate pairs after empty Unicode matches.
  let unicodeRe;
  try {
    // avoid Babel stripping the `u` flag from a regex literal
    unicodeRe = RegExp('(?:)', 'u');
  } catch { /* no native u flag */ }
  if (unicodeRe) {
    const boundary = RegExp('\\B', 'u');
    boundary.exec = function (string) { return RegExp.prototype.exec.call(this, string); };
    assert.arrayEqual('a\uD83D\uDE00b1\uD83D\uDE00'.split(boundary), ['a\uD83D\uDE00b', '1\uD83D\uDE00'], 'no boundary inside a surrogate pair');
    assert.arrayEqual('\uD83D\uDE00'.split(unicodeRe), ['\uD83D\uDE00'], 'advances past surrogate pair on empty unicode split');
  }
  let gvRe;
  try {
    gvRe = RegExp('(?:)', 'gv');
  } catch { /* no native v flag */ }
  if (gvRe) {
    gvRe.lastIndex = 1;
    assert.arrayEqual('a\uD83D\uDE00b'.split(gvRe), ['a', '\uD83D\uDE00', 'b'], 'global unicodeSets preserves surrogate pair');
    assert.same(gvRe.lastIndex, 1, 'unicodeSets preserves lastIndex');
    assert.arrayEqual('a\uD83D\uDE00b'.split(gvRe, 2), ['a', '\uD83D\uDE00'], 'unicodeSets with a limit');
    for (const flags of ['v', 'vy', 'gvy']) {
      assert.arrayEqual('a\uD83D\uDE00b'.split(RegExp('(?:)', flags)), ['a', '\uD83D\uDE00', 'b'], `${ flags } preserves surrogate pair`);
    }
    const ownSourceRe = Object.defineProperty(RegExp('b', 'v'), 'source', { value: 'a' });
    assert.arrayEqual('abc'.split(ownSourceRe), ['a', 'c'], 'unicodeSets with an own `source`');
    // eslint-disable-next-line regexp/no-useless-set-operand -- testing the `v` syntax
    assert.arrayEqual('aB\uD83D\uDE00'.split(RegExp('([[ab]&&b])|(?:)', 'iv')), ['a', 'B', '\uD83D\uDE00'], 'unicodeSets with a capture, a set operation and other flags');
  }
});

QUnit.test('String#split delegates to @@split', assert => {
  const string = STRICT ? 'string' : Object('string');
  const number = STRICT ? 42 : Object(42);
  const object = {};
  object[Symbol.split] = function (a, b) {
    return { a, b };
  };
  if (!RHINO_UNBOXES_STRING_RECEIVER) assert.same(string.split(object, 42).a, string);
  assert.same(string.split(object, 42).b, 42);
  assert.same(''.split.call(number, object, 42).a, number);
  assert.same(''.split.call(number, object, 42).b, 42);
  const regexp = /./;
  regexp[Symbol.split] = function (a, b) {
    return { a, b };
  };
  if (!RHINO_UNBOXES_STRING_RECEIVER) assert.same(string.split(regexp, 42).a, string);
  assert.same(string.split(regexp, 42).b, 42);
  assert.same(''.split.call(number, regexp, 42).a, number);
  assert.same(''.split.call(number, regexp, 42).b, 42);
  if (DESCRIPTORS) {
    const tagged = { toString() { return 'b'; } };
    Object.defineProperty(tagged, Symbol.toStringTag, {
      get() { throw new Error('unexpected @@toStringTag access'); },
    });
    assert.arrayEqual('abc'.split(tagged), ['a', 'c'], 'does not read @@toStringTag');
    const probed = { lastIndex: 0, toString() { return 'b'; } };
    Object.defineProperty(probed, 'unicodeSets', {
      get() { probed.toString = () => 'a'; },
    });
    assert.arrayEqual('abc'.split(probed), ['a', 'c'], 'does not read `unicodeSets`');
  }
  // V8 5.0-5.9 and Firefox 49 call a null `@@split`.
  const withNull = { toString() { return 'b'; } };
  withNull[Symbol.split] = null;
  assert.arrayEqual('abc'.split(withNull), ['a', 'c'], 'null @@split falls back to string');
  // IE and pre-5.0 V8 still use the RegExp matcher with a null `@@split`.
  const maskedRe = /b/;
  maskedRe[Symbol.split] = null;
  assert.arrayEqual('x/b/y'.split(maskedRe), ['x', 'y'], 'regexp with null @@split coerces to literal string');
  // Rhino 1.8 skips separator coercion when the limit is zero.
  const order = [];
  const orderedSep = {
    toString() {
      order.push('sep');
      return 'b';
    },
  };
  orderedSep[Symbol.split] = null;
  const orderedLimit = {
    valueOf() {
      order.push('lim');
      return 0;
    },
  };
  assert.arrayEqual('abc'.split(orderedSep, orderedLimit), [], 'null @@split with zero limit returns empty array');
  assert.arrayEqual(order, ['lim', 'sep'], 'null @@split coerces limit before separator');
});

if (DESCRIPTORS) QUnit.test('RegExp#@@split observes patched exec without reading @@match after limit coercion', assert => {
  const matchDescriptor = Object.getOwnPropertyDescriptor(RegExp.prototype, Symbol.match);
  const { exec } = RegExp.prototype;
  const positions = [];
  let reads = 0;
  try {
    'a1b2c'.split(/\d/, {
      valueOf() {
        // eslint-disable-next-line no-extend-native -- required for testing
        Object.defineProperty(RegExp.prototype, Symbol.match, {
          configurable: true,
          get() {
            reads++;
            return matchDescriptor.value;
          },
        });
        return 5;
      },
    });
  } finally {
    // eslint-disable-next-line no-extend-native -- required for testing
    Object.defineProperty(RegExp.prototype, Symbol.match, matchDescriptor);
  }
  assert.same(reads, 0, 'does not read @@match after limit coercion');

  try {
    // eslint-disable-next-line no-extend-native -- required for testing
    RegExp.prototype.exec = function () {
      positions.push(this.lastIndex);
      return null;
    };
    'a1b2c'.split(/\d/);
  } finally {
    // eslint-disable-next-line no-extend-native -- required for testing
    RegExp.prototype.exec = exec;
  }
  assert.deepEqual(positions, [0, 1, 2, 3, 4], 'calls a patched exec at every position');
});

QUnit.test('RegExp#@@split delegates to exec', assert => {
  let execCalled = false;
  let speciesCalled = false;
  let execSpeciesCalled = false;
  const re = /[24]/;
  re.exec = function (...args) {
    execCalled = true;
    return /./.exec.apply(this, args);
  };
  re.constructor = {
    // eslint-disable-next-line object-shorthand -- constructor
    [Symbol.species]: function (source, flags) {
      const re2 = new RegExp(source, flags);
      speciesCalled = true;
      re2.exec = function (...args) {
        execSpeciesCalled = true;
        return /./.exec.apply(this, args);
      };
      return re2;
    },
  };
  assert.deepEqual(re[Symbol.split]('123451234'), ['1', '3', '51', '3', '']);
  assert.false(execCalled);
  assert.true(speciesCalled);
  assert.true(execSpeciesCalled);

  re.constructor = {
    // eslint-disable-next-line object-shorthand -- constructor
    [Symbol.species]: function (source, flags) {
      const re2 = new RegExp(source, flags);
      // Not a function, should be ignored
      re2.exec = 3;
      return re2;
    },
  };
  assert.deepEqual(re[Symbol.split]('123451234'), ['1', '3', '51', '3', '']);

  re.constructor = {
    // eslint-disable-next-line object-shorthand -- constructor
    [Symbol.species]: function (source, flags) {
      const re2 = new RegExp(source, flags);
      // Does not return an object, should throw
      re2.exec = () => 3;
      return re2;
    },
  };
  if (!RHINO_ACCEPTS_INVALID_EXEC_RESULT) assert.throws(() => re[Symbol.split]('123451234'));
});

if (DESCRIPTORS) QUnit.test('RegExp#@@split preserves named groups in the splitter', assert => {
  const re = RegExp('(?<sep>,)');
  let separator;
  assert.deepEqual('a,b'.split(re), ['a', ',', 'b']);
  assert.deepEqual('a\nb'.split(RegExp('(?<sep>.)', 's'), 4), ['', 'a', '', '\n']);
  re.constructor = {
    // eslint-disable-next-line object-shorthand -- constructor
    [Symbol.species]: function (pattern, flags) {
      const splitter = new RegExp(pattern, flags);
      splitter.exec = function (string) {
        const match = RegExp.prototype.exec.call(this, string);
        if (match) separator = match.groups?.sep;
        return match;
      };
      return splitter;
    },
  };
  assert.deepEqual(re[Symbol.split]('a,b'), ['a', ',', 'b']);
  assert.same(separator, ',');
  Object.defineProperty(re, 'exec', {
    get() { return assert.avoid('should not read exec on the original regexp'); },
  });
  assert.deepEqual(re[Symbol.split]('a,b'), ['a', ',', 'b']);
});

if (DESCRIPTORS) QUnit.test('RegExp#@@split reads and converts the length of a custom match once', assert => {
  const re = /a/;
  const first = {};
  const reads = [];
  const match = { 0: 'a', 1: first, 2: 'second', 3: 'extra', index: 0 };
  Object.defineProperty(match, 'length', {
    get() {
      reads.push('length');
      return {
        valueOf() {
          reads.push('valueOf');
          return reads.length === 2 ? 3.5 : 1;
        },
      };
    },
  });
  re.constructor = {
    // eslint-disable-next-line object-shorthand -- constructor
    [Symbol.species]: function () { return re; },
  };
  re.exec = () => {
    re.lastIndex = 1;
    return match;
  };
  assert.arrayEqual('a'.split(re, 1), ['']);
  assert.arrayEqual(reads, [], 'the limit is reached before reading the length');
  assert.arrayEqual('a'.split(re), ['', first, 'second', '']);
  assert.arrayEqual(reads, ['length', 'valueOf']);
});

QUnit.test('RegExp#@@split applies the limit to captures returned by the splitter', assert => {
  const re = /(,)/;
  let calls = 0;
  let sticky;
  re.exec = () => assert.avoid('the original regexp should not be executed');
  re.constructor = {
    // eslint-disable-next-line object-shorthand -- constructor
    [Symbol.species]: function (source, flags) {
      // without native sticky, the polyfill passes 'g' and accepts the first match directly without a duplicate exec
      sticky = flags.indexOf('y') !== -1;
      const splitter = new RegExp(source, flags);
      splitter.exec = function (string) {
        calls++;
        const match = RegExp.prototype.exec.call(this, string);
        if (match) match[1] = 'capture';
        return match;
      };
      return splitter;
    },
  };
  assert.deepEqual('a,b,c'.split(re, 2), ['a', 'capture']);
  assert.same(calls, sticky ? 2 : 1, 'stops executing the splitter at the limit');

  // Safari 10-11.0 can pick the second alternative in a global search but the first in a sticky match.
  if (sticky) {
    // eslint-disable-next-line regexp/no-dupe-disjunctions -- both alternatives must match at the same position
    const alternatives = /(a)+|a+x|^z/;
    alternatives.exec = () => assert.avoid('the original regexp should not be executed');
    assert.deepEqual('xaax'.split(alternatives), ['x', 'a', 'x'], 'captures come from the sticky match');
  }
});

/* eslint-disable regexp/no-useless-flag -- required to test flag combinations in the fallback loop */
QUnit.test('RegExp#@@split preserves left context and full-string exec without native sticky', assert => {
  assert.same(RegExp.prototype[Symbol.split].sham, undefined, 'not marked as a sham');
  // a non-number limit bypasses the ES5 native split fast path
  assert.deepEqual('hello world'.split(/\b/, '10'), ['hello', ' ', 'world'], 'word boundary');
  assert.deepEqual('abc'.split(/\B/, '10'), ['a', 'b', 'c'], 'non-word boundary');
  assert.deepEqual('aXa'.split(/^a/, '10'), ['', 'Xa'], 'start anchor without multiline');
  assert.deepEqual('a\n---\nb'.split(/^---$/m, '10'), ['a\n', '\nb'], 'multiline line anchors');
  assert.deepEqual('x\nab'.split(/a/m, '10'), ['x\n', 'b'], 'multiline match on next line');
  assert.deepEqual('a\n,b'.split(/,/m, '10'), ['a\n', 'b'], 'multiline comma on next line');
  assert.deepEqual('ab'.split(/\b/, '10'), ['ab'], 'boundary at end does not append an empty entry');
  assert.deepEqual('a,b,'.split(/,$/), ['a,b', ''], 'comma at the end');
  assert.deepEqual('a1b2c'.split(/\d/), ['a', 'b', 'c'], 'digits after non-digits');
  assert.deepEqual(splitLines, ['a', 'b', 'c'], 'alternatives of different lengths');
  assert.deepEqual('ab'.split(/$/, '10'), ['ab'], 'end anchor does not append an empty entry');

  let saved;
  const endMatch = /x|$/;
  endMatch.constructor = {
    // eslint-disable-next-line object-shorthand -- constructor
    [Symbol.species]: function (source, flags) {
      saved = new RegExp(source, flags);
      return saved;
    },
  };
  assert.deepEqual('abc'.split(endMatch), ['abc'], 'end-of-string alternation match returns whole string');
  assert.same(saved.lastIndex, 0, 'resets splitter lastIndex after discarded end-of-string match');
  const next = saved.exec('x');
  assert.same(next && next[0], 'x', 'saved splitter matches again after split');

  let repeatedYFlags;
  RegExp.prototype[Symbol.split].call({
    source: 'a',
    flags: 'yy',
    constructor: {
      // eslint-disable-next-line object-shorthand -- constructor
      [Symbol.species]: function (source, flags) {
        repeatedYFlags = flags;
        return { lastIndex: 0, exec: () => null };
      },
    },
  }, 'bab');
  assert.notSame(repeatedYFlags.indexOf('yy'), -1, 'preserves repeated y flags for constructor validation');

  if (DESCRIPTORS) {
    const generic = Object.create(null);
    generic.flags = '';
    generic.constructor = {
      // eslint-disable-next-line object-shorthand -- constructor
      [Symbol.species]: function (pattern, flags) {
        return new RegExp('b', flags);
      },
    };
    assert.deepEqual(RegExp.prototype[Symbol.split].call(generic, 'abc'), ['a', 'c'], 'custom species of an object without toString');
  }
  assert.deepEqual('a\n'.split(/^/m, '10'), ['a\n'], 'trailing newline with multiline start anchor');
  assert.deepEqual('a\nb'.split(/^/m, '10'), ['a\n', 'b'], 'multiline start anchor between lines');
  if (DESCRIPTORS) {
    assert.deepEqual('x\na\nb'.split(RegExp('a.', 'ms')), ['x\n', 'b'], 'dotAll with multiline');
    assert.deepEqual('hello\nworld'.split(RegExp('\\b', 's')), ['hello', '\n', 'world'], 'dotAll with word boundary');
    assert.deepEqual('a\na'.split(RegExp('^a', 's')), ['', '\na'], 'dotAll with start anchor');
    assert.deepEqual('ba\n'.split(RegExp('a.', 'sy')), ['b', ''], 'dotAll with sticky');
    assert.deepEqual('hello world'.split(RegExp('\\b', 'sy')), ['hello', ' ', 'world'], 'dotAll and sticky word boundary');

    assert.deepEqual('a1b2c'.split(RegExp('\\d', 'y')), ['a', 'b', 'c'], 'sticky separator');
    // eslint-disable-next-line sonarjs/stateful-regex -- required for testing
    assert.deepEqual('a1b2c'.split(RegExp('\\d', 'gy')), ['a', 'b', 'c'], 'global sticky separator');

    const stickySpecies = /a/;
    stickySpecies.constructor = {
      // eslint-disable-next-line object-shorthand -- constructor
      [Symbol.species]: function () {
        return RegExp(',', 'y');
      },
    };
    assert.deepEqual('a,b'.split(stickySpecies), ['a', 'b'], 'does not break early when species returns a sticky regexp');

    const taggedDotAll = RegExp('[,:]', 's');
    taggedDotAll.constructor = {
      // eslint-disable-next-line object-shorthand -- constructor
      [Symbol.species]: function (source, flags) {
        const splitter = new RegExp(source, flags);
        splitter[Symbol.toStringTag] = 'TaggedRegExp';
        return splitter;
      },
    };
    assert.deepEqual('abc'.split(taggedDotAll), ['abc'], 'does not fail on dotAll splitter with custom @@toStringTag');
    assert.throws(() => RegExp.prototype[Symbol.split].call({ source: 'a', flags: 'yy' }, 'bab'), SyntaxError, 'rejects repeated y flags');
  }

  const withSpecies = /a/m;
  withSpecies.constructor = {
    // eslint-disable-next-line object-shorthand -- constructor
    [Symbol.species]: function (source, flags) {
      return new RegExp(source, flags);
    },
  };
  assert.deepEqual('x\nab'.split(withSpecies), ['x\n', 'b'], 'custom species keeps multiline left context');
  /* eslint-enable regexp/no-useless-flag -- re-enable after flag combination checks */

  const oneShot = /,/;
  oneShot.constructor = {
    // eslint-disable-next-line object-shorthand -- constructor
    [Symbol.species]: function (source, flags) {
      const real = new RegExp(source, flags);
      let used = false;
      return {
        lastIndex: 0,
        exec(string) {
          real.lastIndex = this.lastIndex;
          const match = real.exec(string);
          this.lastIndex = real.lastIndex;
          if (match && !used) {
            used = true;
            return match;
          }
          return null;
        },
      };
    },
  };
  assert.deepEqual('abc,def'.split(oneShot), ['abc', 'def'], 'does not re-execute splitter for the same match');

  const selfDeletingExec = /,/;
  selfDeletingExec.constructor = {
    // eslint-disable-next-line object-shorthand -- constructor
    [Symbol.species]: function (source, flags) {
      const splitter = new RegExp(source, flags);
      splitter.exec = function () {
        delete this.exec;
        return null;
      };
      return splitter;
    },
  };
  assert.deepEqual('a,b'.split(selfDeletingExec), ['a', 'b'], 'does not break early after a self-deleting exec returns null');

  const stringLastIndex = /,/;
  const seen = [];
  stringLastIndex.constructor = {
    // eslint-disable-next-line object-shorthand -- constructor
    [Symbol.species]: function () {
      return {
        lastIndex: 0,
        exec(string) {
          seen.push([this.lastIndex, string]);
          if (this.lastIndex === 1) {
            this.lastIndex = '2';
            return [','];
          }
          if (this.lastIndex === 3) {
            this.lastIndex = '4';
            return [','];
          }
          return null;
        },
      };
    },
  };
  assert.deepEqual('a,b,c'.split(stringLastIndex), ['a', 'b', 'c'], 'coerces non-numeric lastIndex with ToLength');
  assert.deepEqual(seen, [
    [0, 'a,b,c'],
    [1, 'a,b,c'],
    [2, 'a,b,c'],
    [3, 'a,b,c'],
    [4, 'a,b,c'],
  ], 'passes full string and lastIndex to custom splitter exec');
});
