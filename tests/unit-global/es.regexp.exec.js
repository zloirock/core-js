import { DESCRIPTORS, IE8_UNMATCHED_CAPTURES_BUG, NODE, RHINO, STRICT } from '../helpers/constants.js';

QUnit.test('RegExp#exec lastIndex updating', assert => {
  let re = /b/;
  assert.same(re.lastIndex, 0, '.lastIndex starts at 0 for non-global regexps');
  re.exec('abc');
  assert.same(re.lastIndex, 0, '.lastIndex is not updated for non-global regexps');

  re = /b/g;
  assert.same(re.lastIndex, 0, '.lastIndex starts at 0 for global regexps');
  re.exec('abc');
  assert.same(re.lastIndex, 2, '.lastIndex is updated for global regexps');

  re = /b*/;
  re.exec('a');
  assert.same(re.lastIndex, 0, '.lastIndex is not updated for non-global regexps if the match is empty');

  re = /b*/g;
  re.exec('a');
  assert.same(re.lastIndex, 0, '.lastIndex is not updated for global regexps if the match is empty');
});

QUnit.test('RegExp#exec checks its receiver before converting the argument', assert => {
  let calls = 0;
  const input = {
    toString() {
      calls++;
      return 'a';
    },
  };
  const { exec } = RegExp.prototype;
  assert.throws(() => exec.call({}, input), TypeError);
  assert.throws(() => exec.call(1, input), TypeError);
  assert.same(calls, 0);
  assert.same(exec.call(/a/, input)[0], 'a');
  assert.same(calls, 1);
  assert.throws(() => exec.call({ global: true, lastIndex: input }, 'abc'), TypeError);
  assert.same(calls, 1, 'does not convert lastIndex on an incompatible receiver');
  assert.throws(() => exec.call({ sticky: true, source: 'a', lastIndex: 0 }, 'abc'), TypeError);
});

QUnit.test('RegExp#exec and RegExp#test start at zero for -0 and -0.5', assert => {
  const re = /a/g;
  re.lastIndex = -0;
  assert.same(re.exec('a').index, 0);
  assert.same(re.lastIndex, 1);
  re.lastIndex = -0.5;
  assert.true(re.test('a'));
  assert.same(re.lastIndex, 1);
});

QUnit.test('RegExp#exec and RegExp#test reset large positions past the end', assert => {
  const re = /a/g;
  re.lastIndex = Infinity;
  assert.same(re.exec('ba'), null);
  assert.same(re.lastIndex, 0);
  re.lastIndex = 2 ** 31;
  assert.false(re.test('ba'));
  assert.same(re.lastIndex, 0);
  re.lastIndex = '1e10';
  assert.same(re.exec('ba'), null);
  assert.same(re.lastIndex, 0);
  assert.same(re.exec('ba').index, 1);
});

// V8 < 4.8 and ChakraCore reject negative offsets. Safari 11.1-13.1 and Rhino 1.9 still use their native exec.
if (NODE) QUnit.test('RegExp#exec starts at zero for negative offsets in NodeJS', assert => {
  const global = /a/g;
  const sticky = new RegExp('a', 'y');
  global.lastIndex = sticky.lastIndex = -1;
  assert.same(global.exec('ba').index, 1);
  assert.same(sticky.exec('a').index, 0);
});

QUnit.test('RegExp#exec capturing groups', assert => {
  assert.deepEqual(/(a?)/.exec('x'), ['', ''], '/(a?)/.exec("x") returns ["", ""]');
  if (!IE8_UNMATCHED_CAPTURES_BUG) assert.deepEqual(/(a)?/.exec('x'), ['', undefined], '/(a)?/.exec("x") returns ["", undefined]');

  // @nicolo-ribaudo: I don't know how to fix this in IE8. For the `/(a)?/` case it is fixed using
  // #replace, but here also #replace is buggy :(
  // assert.deepEqual(/(a?)?/.exec('x'), ['', undefined], '/(a?)?/.exec("x") returns ["", undefined]');
});

if (DESCRIPTORS) {
  QUnit.test('RegExp#exec rejects incompatible receivers before reading lastIndex or global', assert => {
    const { exec } = RegExp.prototype;
    function fail() { throw new RangeError(); }
    const fake = Object.create(RegExp.prototype, { sticky: { value: false }, lastIndex: { get: fail } });
    assert.throws(() => exec.call(fake, 'a'), TypeError);
    assert.throws(() => exec.call(Object.defineProperty({}, 'lastIndex', { get: fail }), 'a'), TypeError);
    assert.throws(() => exec.call(Object.defineProperty({ lastIndex: -1 }, 'global', { get: fail }), 'a'), TypeError);
  });

  QUnit.test('RegExp#exec regression', assert => {
    assert.throws(() => /l/.exec(Symbol('RegExp#exec test')), 'throws on symbol argument');
  });

  QUnit.test('RegExp#exec and RegExp#test ignore an unrelated flag getter', assert => {
    const re = /a/g;
    let reads = 0;
    Object.defineProperty(re, 'hasIndices', {
      get() {
        reads++;
        return false;
      },
    });

    assert.same(re.exec('aa').index, 0);
    assert.same(re.lastIndex, 1);
    assert.same(reads, 0, 'exec does not read hasIndices');
    assert.true(re.test('aa'));
    assert.same(re.lastIndex, 2);
    assert.same(reads, 0, 'test does not read hasIndices');
  });

  QUnit.test('RegExp#exec sticky', assert => {
    const re = new RegExp('a', 'y');
    const str = 'bbabaab';
    assert.same(re.lastIndex, 0, '#1');

    assert.same(re.exec(str), null, '#2');
    assert.same(re.lastIndex, 0, '#3');

    re.lastIndex = 1;
    assert.same(re.exec(str), null, '#4');
    assert.same(re.lastIndex, 0, '#5');

    re.lastIndex = 2;
    const result = re.exec(str);
    assert.deepEqual(result, ['a'], '#6');
    assert.same(result.index, 2, '#7');
    assert.same(result.input, str, 'match.input is the original string');
    assert.same(re.lastIndex, 3, '#8');

    assert.same(re.exec(str), null, '#9');
    assert.same(re.lastIndex, 0, '#10');

    re.lastIndex = 4;
    assert.deepEqual(re.exec(str), ['a'], '#11');
    assert.same(re.lastIndex, 5, '#12');

    assert.deepEqual(re.exec(str), ['a'], '#13');
    assert.same(re.lastIndex, 6, '#14');

    assert.same(re.exec(str), null, '#15');
    assert.same(re.lastIndex, 0, '#16');
  });

  QUnit.test('RegExp#exec converts sticky lastIndex once', assert => {
    const re = new RegExp('a', 'y');
    let calls = 0;
    re.lastIndex = { valueOf() {
      calls++;
      return 1.5;
    } };
    assert.same(re.exec('ba').index, 1);
    assert.same(calls, 1);
    assert.same(re.lastIndex, 2);
    re.lastIndex = '1';
    assert.same(re.exec('ba').index, 1);
    assert.same(re.lastIndex, 2);
    re.lastIndex = 3;
    assert.same(re.exec('ba'), null);
    assert.same(re.lastIndex, 0);
  });

  if (typeof RegExp.prototype.compile == 'function') QUnit.test('RegExp#exec respects changes to a sticky pattern and flags after compile', assert => {
    const re = new RegExp('a', 'y');
    assert.same(re.exec('aa').index, 0);
    assert.same(re.exec('aa').index, 1);
    // eslint-disable-next-line regexp/no-legacy-features -- check that exec uses the recompiled pattern
    re.compile('b', 'y');
    assert.same(re.exec('aa'), null);
    re.lastIndex = 1;
    assert.same(re.exec('ab').index, 1);
    // eslint-disable-next-line regexp/no-legacy-features -- check that exec uses the recompiled pattern
    re.compile('b', 'iy');
    assert.same(re.exec('BB').index, 0);
    assert.same(re.exec('BB').index, 1);
  });

  if (typeof RegExp.prototype.compile == 'function') QUnit.test('RegExp#exec reads flags after converting the argument', assert => {
    const re = /x/;
    const string = {
      toString() {
        // eslint-disable-next-line regexp/no-legacy-features -- the conversion recompiles the regexp
        re.compile('a', 'y');
        return 'ba';
      },
    };
    assert.same(re.exec(string), null);
    assert.same(re.lastIndex, 0);
  });

  QUnit.test('RegExp#exec sticky anchored', assert => {
    const regex = new RegExp('^foo', 'y');
    assert.deepEqual(regex.exec('foo'), ['foo'], '#1');
    regex.lastIndex = 2;
    assert.same(regex.exec('..foo'), null, '#2');
    regex.lastIndex = 2;
    assert.same(regex.exec('.\nfoo'), null, '#3');

    const regex2 = new RegExp('^foo', 'my');
    regex2.lastIndex = 2;
    assert.same(regex2.exec('..foo'), null, '#4');
    regex2.lastIndex = 2;
    assert.deepEqual(regex2.exec('.\nfoo'), ['foo'], '#5');
    assert.same(regex2.lastIndex, 5, '#6');

    const end = RegExp('a$', 'y');
    end.lastIndex = 1;
    assert.same(end.exec('xba'), null, 'end anchor cannot skip ahead');
    assert.same(end.lastIndex, 0, 'resets lastIndex after a miss');
    end.lastIndex = 2;
    assert.deepEqual(end.exec('xba'), ['a'], 'end anchor at lastIndex');
    assert.same(end.lastIndex, 3, 'advances lastIndex after a match');
    assert.same(RegExp('$', 'y').exec('ab'), null, 'empty match at the end cannot skip ahead');

    const digit = RegExp('\\d', 'y');
    assert.same(digit.exec('a1'), null, 'character class cannot skip ahead');
    digit.lastIndex = 1;
    assert.deepEqual(digit.exec('a1'), ['1'], 'character class at lastIndex');

    // all line terminators should allow ^ to match in multiline+sticky mode
    const regex3 = new RegExp('^bar', 'my');
    regex3.lastIndex = 2;
    assert.deepEqual(regex3.exec('.\rbar'), ['bar'], 'multiline sticky after \\r');
    const regex4 = new RegExp('^bar', 'my');
    regex4.lastIndex = 2;
    assert.deepEqual(regex4.exec('.\u2028bar'), ['bar'], 'multiline sticky after \\u2028');
    const regex5 = new RegExp('^bar', 'my');
    regex5.lastIndex = 2;
    assert.deepEqual(regex5.exec('.\u2029bar'), ['bar'], 'multiline sticky after \\u2029');
  });

  QUnit.test('RegExp#exec multiline sticky misses and empty matches', assert => {
    const re = new RegExp('^(a|b)$', 'my');
    re.lastIndex = 1;
    assert.same(re.exec('xx\na'), null, 'cannot skip to a later line');
    assert.same(re.lastIndex, 0);
    re.lastIndex = 3;
    assert.same(re.exec('xx\na')[1], 'a');
    const empty = new RegExp('^', 'my');
    empty.lastIndex = 2;
    const match = empty.exec('x\na');
    assert.same(match[0], '');
    assert.same(match.index, 2);
    assert.same(empty.lastIndex, 2);
  });

  QUnit.test('RegExp#exec sticky with alternation', assert => {
    const re = new RegExp('a|b', 'y');
    re.lastIndex = 1;
    const result = re.exec('cb');
    assert.deepEqual(result, ['b'], 'alternation matches non-first alternative at lastIndex');
    assert.same(re.lastIndex, 2, 'lastIndex updated correctly');
  });

  QUnit.test('RegExp#exec dotAll, a frozen regexp', assert => {
    const re = new RegExp('a.', 's');
    re.lastIndex = NaN;
    Object.freeze(re);
    assert.deepEqual(re.exec('bab'), ['ab'], 'does not write lastIndex without the global and sticky flags');
  });

  // IE9 lacks strict mode, Rhino can ignore strict writes, and IE11, ChakraCore and Safari 5.1 keep a frozen lastIndex writable.
  // https://github.com/chakra-core/ChakraCore/issues/238
  if (STRICT && !RHINO && !Object.getOwnPropertyDescriptor(Object.freeze(/a/), 'lastIndex').writable) {
    QUnit.test('RegExp#exec sticky, a frozen regexp', assert => {
      const re = new RegExp('a', 'y');
      re.lastIndex = 1;
      Object.freeze(re);
      assert.throws(() => re.exec('ba'), TypeError, 'writes lastIndex after a match');
      const fractional = new RegExp('a', 'y');
      fractional.lastIndex = 1.5;
      Object.freeze(fractional);
      assert.throws(() => fractional.exec('ba'), TypeError, 'writes a fractional lastIndex');
    });
  }

  QUnit.test('RegExp#exec sticky left context', assert => {
    const boundary = new RegExp('\\bbar', 'y');
    boundary.lastIndex = 3;
    assert.same(boundary.exec('foobar'), null, '\\b inside a word');
    boundary.lastIndex = 4;
    assert.deepEqual(boundary.exec('foo bar'), ['bar'], '\\b after a space');
    const nonBoundary = new RegExp('\\Bbar', 'y');
    nonBoundary.lastIndex = 3;
    assert.deepEqual(nonBoundary.exec('foobar'), ['bar'], '\\B inside a word');
    nonBoundary.lastIndex = 4;
    assert.same(nonBoundary.exec('foo bar'), null, '\\B after a space');

    // eslint-disable-next-line regexp/no-useless-flag -- required for testing
    const multiline = new RegExp('b', 'my');
    assert.same(multiline.exec('a\nb'), null, 'multiline, a match at a later line');
    assert.same(multiline.lastIndex, 0, 'multiline, lastIndex is reset');
    multiline.lastIndex = 1;
    assert.same(multiline.exec('ax\n b'), null, 'multiline, a match at a later line, lastIndex');
    multiline.lastIndex = 2;
    const result = multiline.exec('a\nb');
    assert.deepEqual(result, ['b'], 'multiline, a match at lastIndex');
    assert.same(result.index, 2, 'multiline, index');

    let unicode = true;
    try {
      RegExp('', 'u');
    } catch {
      unicode = false;
    }
    if (unicode) {
      const astral = '\uD83D\uDE00';
      const middle = new RegExp('x', 'uy');
      middle.lastIndex = 1;
      assert.same(middle.exec(`${ astral }x`), null, 'unicode sticky, lastIndex inside a surrogate pair');
      assert.same(middle.lastIndex, 0, 'unicode sticky, lastIndex reset after miss inside a surrogate pair');
      // eslint-disable-next-line regexp/no-empty-group -- required for testing
      const empty = new RegExp('(?:)', 'uy');
      empty.lastIndex = 1;
      assert.deepEqual(empty.exec(astral), [''], 'unicode sticky, empty match inside a surrogate pair');
      const middleDotAll = new RegExp('x.', 'suy');
      middleDotAll.lastIndex = 1;
      assert.same(middleDotAll.exec(`${ astral }x\n`), null, 'unicode dotAll sticky, lastIndex inside a surrogate pair');
      assert.same(middleDotAll.lastIndex, 0, 'unicode dotAll sticky, lastIndex reset');
      middleDotAll.lastIndex = 2;
      assert.deepEqual(middleDotAll.exec(`${ astral }x\n`), ['x\n'], 'unicode dotAll sticky, after a surrogate pair');
      const afterPair = new RegExp('x', 'uy');
      afterPair.lastIndex = 2;
      const afterPairResult = afterPair.exec(`${ astral }x`);
      assert.deepEqual(afterPairResult, ['x'], 'unicode sticky, after a surrogate pair');
      assert.same(afterPairResult.index, 2, 'unicode sticky, after a surrogate pair index');
      assert.same(afterPair.lastIndex, 3, 'unicode sticky, after a surrogate pair lastIndex');
      const afterLead = new RegExp('\\ba', 'uy');
      afterLead.lastIndex = 1;
      assert.deepEqual(afterLead.exec('\uD83Da'), ['a'], 'unicode sticky, \\b after a lone leading surrogate');
      const afterLeadNonBoundary = new RegExp('\\Ba', 'uy');
      afterLeadNonBoundary.lastIndex = 1;
      assert.same(afterLeadNonBoundary.exec('\uD83Da'), null, 'unicode sticky, \\B after a lone leading surrogate');
    }

    const nonUnicodeTrail = new RegExp('\\uDE00x', 'y');
    nonUnicodeTrail.lastIndex = 1;
    const trailResult = nonUnicodeTrail.exec('\uD83D\uDE00x');
    assert.deepEqual(trailResult, ['\uDE00x'], 'non-unicode sticky, trailing surrogate at lastIndex');
    assert.same(trailResult.index, 1, 'non-unicode sticky, trailing surrogate index');
    assert.same(nonUnicodeTrail.lastIndex, 3, 'non-unicode sticky, trailing surrogate lastIndex');
  });
}
