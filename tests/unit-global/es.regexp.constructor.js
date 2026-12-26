/* eslint-disable regexp/no-invalid-regexp, regexp/sort-flags -- required for testing */
/* eslint-disable regexp/no-useless-assertions, regexp/no-useless-character-class, regexp/no-useless-flag -- required for testing */
import {
  CLASS_NAMED_REFERENCE_BUG,
  DENO_ASTRAL_GROUP_NAME_BUG,
  DESCRIPTORS,
  GLOBAL,
  PROTO,
  REDEFINABLE_PROTO,
  RHINO,
  SAFARI_NAMED_GROUPS_PROTOTYPE_BUG,
  SAFARI_NAMED_REFERENCE_BUG,
  V8_PROTO_READ_BUG,
} from '../helpers/constants.js';
import { nativeSubclass } from '../helpers/helpers.js';

const { create, defineProperty, getOwnPropertyDescriptor, getPrototypeOf, hasOwn, setPrototypeOf } = Object;

if (DESCRIPTORS) {
  function canSetGetter(key, value) {
    const re = /a/g;
    try {
      defineProperty(re, key, { configurable: true, get: () => value });
      return re[key] === value;
    } catch { return false; }
  }
  const hasSourceGetter = !!getOwnPropertyDescriptor(RegExp.prototype, 'source')?.get;
  const canSetSourceGetter = canSetGetter('source', 'b');
  const canSetFlagsGetter = canSetGetter('flags', 'i');
  const canSetGlobalGetter = canSetGetter('global', false);
  const canSetDotAllGetter = canSetGetter('dotAll', true);
  const canSetStickyGetter = canSetGetter('sticky', true);

  QUnit.test('RegExp constructor', assert => {
    const Symbol = GLOBAL.Symbol || {};
    assert.isFunction(RegExp);
    assert.arity(RegExp, 2);
    assert.name(RegExp, 'RegExp');
    assert.looksNative(RegExp);
    assert.same({}.toString.call(RegExp()).slice(8, -1), 'RegExp');
    assert.same({}.toString.call(new RegExp()).slice(8, -1), 'RegExp');
    let regexp = /a/g;
    assert.notSame(regexp, new RegExp(regexp), 'new RegExp(regexp) is not regexp');
    assert.same(regexp, RegExp(regexp), 'RegExp(regexp) is regexp');
    regexp[Symbol.match] = false;
    assert.notSame(regexp, RegExp(regexp), 'RegExp(regexp) is not regexp, changed Symbol.match');
    const object = {};
    assert.notSame(object, RegExp(object), 'RegExp(O) is not O');
    object[Symbol.match] = true;
    object.constructor = RegExp;
    assert.same(object, RegExp(object), 'RegExp(O) is O, changed Symbol.match');
    assert.same(String(regexp), '/a/g', 'regexp is /a/g');
    assert.same(String(new RegExp(/a/g, 'mi')), '/a/im', 'Allows a regex with flags');
    assert.true(new RegExp(/a/g, 'im') instanceof RegExp, 'Works with instanceof');
    assert.same(new RegExp(/a/g, 'im').constructor, RegExp, 'Has the right constructor');

    const orig = /^https?:\/\//i;
    regexp = new RegExp(orig);
    assert.notSame(regexp, orig, 'new + re + no flags #1');
    assert.same(String(regexp), '/^https?:\\/\\//i', 'new + re + no flags #2');
    let result = regexp.exec('http://github.com');
    assert.deepEqual(result, ['http://'], 'new + re + no flags #3');

    /(b)(c)(d)(e)(f)(g)(h)(i)(j)(k)(l)(m)(n)(o)(p)/.exec('abcdefghijklmnopq');
    result = true;
    const characters = 'bcdefghij';
    for (let i = 0, { length } = characters; i < length; ++i) {
      const chr = characters[i];
      if (RegExp[`$${ i + 1 }`] !== chr) {
        result = false;
      }
    }
    assert.true(result, 'Updates RegExp globals');
    if (nativeSubclass) {
      const Subclass = nativeSubclass(RegExp);
      assert.true(new Subclass() instanceof Subclass, 'correct subclassing with native classes #1');
      assert.true(new Subclass() instanceof RegExp, 'correct subclassing with native classes #2');
      assert.true(new Subclass('^abc$').test('abc'), 'correct subclassing with native classes #3');
    }

    assert.throws(() => RegExp(Symbol(1)), 'throws on symbol argument');

    // non-RegExp inheriting from RegExp.prototype with falsy @@match uses ToString
    const inherited = create(RegExp.prototype);
    inherited[Symbol.match] = false;
    inherited.toString = () => 'ok';
    assert.same(String(new RegExp(inherited)), '/ok/', 'new RegExp converts non-RegExp with falsy @@match');
    assert.same(String(RegExp(inherited)), '/ok/', 'RegExp converts non-RegExp with falsy @@match');

    const inheritedMatch = create(RegExp.prototype);
    if (hasSourceGetter) {
      assert.throws(() => new RegExp(inheritedMatch), TypeError, 'non-RegExp inheriting @@match reads prototype source');
    }
    defineProperty(inheritedMatch, 'source', { value: 'custom' });
    defineProperty(inheritedMatch, 'flags', { value: 'i' });
    assert.same(String(new RegExp(inheritedMatch)), '/custom/i', 'non-RegExp inheriting @@match reads public source and flags');

    const order = [];
    const like = { [Symbol.match]: true };
    defineProperty(like, 'source', { get() {
      order.push('getSource');
      return { toString() {
        order.push('toStringSource');
        return 'a';
      } };
    } });
    defineProperty(like, 'flags', { get() {
      order.push('getFlags');
      return { toString() {
        order.push('toStringFlags');
        return 'i';
      } };
    } });
    assert.same(String(new RegExp(like)), '/a/i', 'RegExp-like reads public source and flags');
    assert.deepEqual(order, ['getSource', 'getFlags', 'toStringSource', 'toStringFlags'], 'RegExp-like read and coercion order');
    const likeExplicit = { [Symbol.match]: true, source: 'a' };
    defineProperty(likeExplicit, 'flags', { get() { throw new Error('unexpected flags read'); } });
    assert.same(String(new RegExp(likeExplicit, 'm')), '/a/m', 'RegExp-like with explicit flags skips flags read');

    if (PROTO && setPrototypeOf) {
      const nullProto = /a/g;
      nullProto[Symbol.match] = false;
      setPrototypeOf(nullProto, null);
      assert.same(String(new RegExp(nullProto)), '/a/g', 'new RegExp copies null-prototype RegExp with falsy @@match');
      assert.same(String(RegExp(nullProto)), '/a/g', 'RegExp copies null-prototype RegExp with falsy @@match');
    }

    if (typeof GLOBAL.Proxy == 'function') {
      // Rhino 1.8-1.9 invokes the Proxy `getPrototypeOf` trap when default `[[Get]]` misses a property (e.g. `@@toPrimitive`).
      if (!RHINO) {
        const proxyNonRegExp = new GLOBAL.Proxy({
          [Symbol.match]: false,
          toString: () => 'ok',
        }, {
          getPrototypeOf() { throw new Error('unexpected getPrototypeOf'); },
        });
        assert.same(String(new RegExp(proxyNonRegExp)), '/ok/', 'Proxy with falsy @@match does not trigger getPrototypeOf');
      }

      // ES5 RegExp instances with a non-configurable own `source` data property (Firefox 25-40, Rhino 1.8-1.9)
      // reject overriding `source` in a Proxy `get` trap per the `[[Get]]` invariant;
      // Firefox 25-35 also transparently unwrap scripted proxies in native `RegExp.prototype.exec`.
      if (hasSourceGetter) {
        const proxyRegExp = new GLOBAL.Proxy(/a/g, {
          get(target, key) {
            if (key === Symbol.match) return true;
            if (key === 'source') return 'px';
            if (key === 'flags') return 'i';
            return target[key];
          },
        });
        assert.same(String(new RegExp(proxyRegExp)), '/px/i', 'Proxy wrapping RegExp uses public source and flags');
      }
    }

    if (canSetFlagsGetter) {
      const withFlagsGetter = /a/g;
      defineProperty(withFlagsGetter, 'flags', { configurable: true, get() { throw new Error('unexpected flags read'); } });
      assert.same(String(new RegExp(withFlagsGetter)), '/a/g', 'new RegExp ignores own flags getter on RegExp');
      assert.same(String(new RegExp(withFlagsGetter, 'i')), '/a/i', 'new RegExp with explicit flags ignores own flags getter');
      withFlagsGetter[Symbol.match] = false;
      assert.same(String(RegExp(withFlagsGetter)), '/a/g', 'RegExp ignores own flags getter on RegExp with falsy @@match');
    }

    if (canSetGlobalGetter) {
      const withGlobalGetter = /a/g;
      defineProperty(withGlobalGetter, 'global', { configurable: true, get() { throw new Error('unexpected global read'); } });
      assert.same(String(new RegExp(withGlobalGetter)), '/a/g', 'new RegExp ignores own global getter on RegExp');
    }

    if (nativeSubclass) {
      const FlagsSubclass = nativeSubclass(RegExp);
      defineProperty(FlagsSubclass.prototype, 'flags', { configurable: true, get: () => 'i' });
      defineProperty(FlagsSubclass.prototype, 'global', { configurable: true, get: () => false });
      const sub = new FlagsSubclass('a', 'g');
      assert.same(String(new RegExp(sub)), '/a/g', 'new RegExp ignores subclass flags and global getters');
      assert.same(String(RegExp(sub)), '/a/g', 'RegExp ignores subclass flags and global getters');
    }

    const withDotAll = RegExp('.', 'gs');
    withDotAll.lastIndex = 2;
    if (canSetFlagsGetter) defineProperty(withDotAll, 'flags', { configurable: true, get() { throw new Error('unexpected flags read'); } });
    if (canSetDotAllGetter) defineProperty(withDotAll, 'dotAll', { configurable: true, get() { throw new Error('unexpected dotAll read'); } });
    if (Symbol.toStringTag) defineProperty(withDotAll, Symbol.toStringTag, { configurable: true, get() { throw new Error('unexpected tag read'); } });
    const dotAllCopy = new RegExp(withDotAll);
    assert.same(dotAllCopy.source, '.', 'dotAll copy preserves source without public getters');
    assert.true(dotAllCopy.global, 'dotAll copy preserves global without public getters');
    assert.true(dotAllCopy.dotAll, 'dotAll copy preserves dotAll without public getters');
    assert.same(dotAllCopy.lastIndex, 0, 'dotAll copy resets lastIndex');
    assert.same(withDotAll.lastIndex, 2, 'dotAll copy preserves original lastIndex');
    assert.true(dotAllCopy.test('\n'), 'dotAll copy matches newline');

    const withSticky = RegExp('a', 'iy');
    if (canSetFlagsGetter) defineProperty(withSticky, 'flags', { configurable: true, get() { throw new Error('unexpected flags read'); } });
    if (canSetStickyGetter) defineProperty(withSticky, 'sticky', { configurable: true, get() { throw new Error('unexpected sticky read'); } });
    const stickyCopy = new RegExp(withSticky);
    assert.same(stickyCopy.source, 'a', 'sticky copy preserves source without public getters');
    assert.true(stickyCopy.ignoreCase, 'sticky copy preserves ignoreCase without public getters');
    assert.true(stickyCopy.sticky, 'sticky copy preserves sticky without public getters');

    if ('$1' in RegExp) {
      const patterns = ['a/b', 'a\nb', 'a\rb', 'a\u2028b', 'a\u2029b', 'a\\\nb'];
      const hasLastMatch = 'lastMatch' in RegExp;
      const hasInput = 'input' in RegExp;
      const snapshots = [];
      for (const source of patterns) {
        /(marker)/.exec('marker');
        // eslint-disable-next-line regexp/no-legacy-features -- Rhino leaves RegExp.input empty after exec
        const initialInput = hasInput ? RegExp.input : undefined;
        new RegExp(source);
        // eslint-disable-next-line regexp/no-legacy-features -- observe native legacy RegExp statics
        snapshots.push([RegExp.$1, hasLastMatch ? RegExp.lastMatch : 'marker', hasInput ? RegExp.input : undefined, initialInput]);
      }
      if (typeof RegExp.prototype.compile == 'function') {
        const compiled = /x/;
        /(marker)/.exec('marker');
        // eslint-disable-next-line regexp/no-legacy-features -- Rhino leaves RegExp.input empty after exec
        const initialInput = hasInput ? RegExp.input : undefined;
        // eslint-disable-next-line regexp/no-legacy-features -- check compile side effects on legacy RegExp statics
        compiled.compile('a/b');
        // eslint-disable-next-line regexp/no-legacy-features -- observe native legacy RegExp statics
        snapshots.push([RegExp.$1, hasLastMatch ? RegExp.lastMatch : 'marker', hasInput ? RegExp.input : undefined, initialInput]);
      }
      for (let i = 0; i < snapshots.length; i++) {
        assert.same(snapshots[i][0], 'marker', `preserves RegExp.$1 for ordinary pattern #${ i + 1 }`);
        assert.same(snapshots[i][1], 'marker', `preserves RegExp.lastMatch for ordinary pattern #${ i + 1 }`);
        assert.same(snapshots[i][2], snapshots[i][3], `preserves RegExp.input for ordinary pattern #${ i + 1 }`);
      }
    }
  });

  QUnit.test('RegExp dotAll', assert => {
    assert.false(RegExp('.', '').test('\n'), 'dotAll missed');
    assert.true(RegExp('.', 's').test('\n'), 'dotAll basic');
    assert.false(RegExp('[.]', 's').test('\n'), 'dotAll brackets #1');
    assert.false(RegExp('[.].', '').test('.\n'), 'dotAll brackets #2');
    assert.true(RegExp('[.].', 's').test('.\n'), 'dotAll brackets #3');
    assert.true(RegExp('[[].', 's').test('[\n'), 'dotAll brackets #4');
    assert.same(RegExp('.[.[].\\..', 's').source, '.[.[].\\..', 'dotAll correct source');

    const string = '123\n456789\n012';
    const re = RegExp('(\\d{3}).\\d{3}', 'sy');

    let match = re.exec(string);
    assert.same(match[1], '123', 's with y #1');
    assert.same(re.lastIndex, 7, 's with y #2');

    match = re.exec(string);
    assert.same(match[1], '789', 's with y #3');
    assert.same(re.lastIndex, 14, 's with y #4');

    // dotAll combined with NCG - groups should be populated
    const dotAllNCG = RegExp('(?<a>.).(?<b>.)', 's').exec('a\nb');
    assert.same(dotAllNCG?.groups?.a, 'a', 'dotAll + NCG groups #1');
    assert.same(dotAllNCG?.groups?.b, 'b', 'dotAll + NCG groups #2');

    let unicode = true;
    try {
      RegExp('', 'u');
    } catch {
      unicode = false;
    }
    if (unicode) {
      const astral = '\uD83D\uDE00';
      assert.same(RegExp('.', 'su').exec(astral)?.[0], astral, 'dotAll with u, an astral symbol #1');
      assert.true(RegExp('^.$', 'su').test(astral), 'dotAll with u, an astral symbol #2');
      assert.true(RegExp('^.$', 'su').test('\u2028'), 'dotAll with u, a line terminator');
    }
    const mixed = RegExp('(?<part>[./]\\.)/.\n', 's');
    assert.same(mixed.exec('/./\n\n')?.groups?.part, '/.', 'dotAll preserves character classes and escapes');
  });

  QUnit.test('RegExp NCG', assert => {
    assert.same(RegExp('(?<a>b)').exec('b').groups?.a, 'b', 'NCG #1');
    // eslint-disable-next-line regexp/no-unused-capturing-group -- required for testing
    assert.same(RegExp('(b)').exec('b').groups, undefined, 'NCG #2');
    const { groups } = RegExp('foo:(?<foo>\\w+),bar:(?<bar>\\w+)').exec('foo:abc,bar:def');
    if (!SAFARI_NAMED_GROUPS_PROTOTYPE_BUG) assert.same(getPrototypeOf(groups), null, 'null prototype');
    assert.deepEqual(groups, { foo: 'abc', bar: 'def' }, 'NCG #3');
    // eslint-disable-next-line regexp/no-useless-non-capturing-group -- required for testing
    const { groups: nonCaptured, length } = RegExp('foo:(?:value=(?<foo>\\w+)),bar:(?:value=(?<bar>\\w+))').exec('foo:value=abc,bar:value=def');
    assert.deepEqual(nonCaptured, { foo: 'abc', bar: 'def' }, 'NCG #4');
    assert.same(length, 3, 'incorrect number of matched entries #1');

    // eslint-disable-next-line regexp/no-unused-capturing-group -- required for testing
    const { groups: skipBar } = RegExp('foo:(?<foo>\\w+),bar:(\\w+),buz:(?<buz>\\w+)').exec('foo:abc,bar:def,buz:ghi');
    assert.deepEqual(skipBar, { foo: 'abc', buz: 'ghi' }, 'NCG #5');

    assert.same('foo:abc,bar:def'.replace(RegExp('foo:(?<foo>\\w+),bar:(?<bar>\\w+)'), '$<bar>,$<foo>'), 'def,abc', 'replace #1');
    assert.same('foo:abc,bar:def'.replace(RegExp('foo:(?<foo>\\w+),bar:(?<bar>\\w+)'), (...args) => {
      const { foo, bar } = args.pop();
      return `${ bar },${ foo }`;
    }), 'def,abc', 'replace #2');
    assert.same('12345'.replaceAll(RegExp('(?<d>[2-4])', 'g'), '$<d>$<d>'), '12233445', 'replaceAll');
    assert.throws(() => RegExp('(?<1a>b)'), SyntaxError, 'incorrect group name #1');
    assert.throws(() => RegExp('(?<a#>b)'), SyntaxError, 'incorrect group name #2');
    assert.throws(() => RegExp('(?< a >b)'), SyntaxError, 'incorrect group name #3');
    assert.throws(() => RegExp('(?<a-b>b)'), SyntaxError, 'incorrect group name #4');
    assert.throws(() => RegExp('(?<a.b>b)'), SyntaxError, 'incorrect group name #5');
    assert.throws(() => RegExp('(?<a)b>b)'), SyntaxError, 'incorrect group name #6');
    assert.throws(() => RegExp('(?<a[b>b)'), SyntaxError, 'incorrect group name #7');
    assert.throws(() => RegExp('(?<\\u0031>b)'), SyntaxError, 'incorrect group name #8');
    assert.throws(() => RegExp('(?<\\u{110000}>b)'), SyntaxError, 'incorrect group name #9');
    assert.throws(() => RegExp('(?<\\U0061>b)'), SyntaxError, 'incorrect group name #10');
    assert.throws(() => RegExp('(?<\\x61>b)'), SyntaxError, 'incorrect group name #11');
    assert.throws(() => RegExp('(?<\\uD835>b)'), SyntaxError, 'incorrect group name #12');
    assert.throws(() => RegExp('(?<a\uDC9C>b)'), SyntaxError, 'incorrect group name #13');
    assert.throws(() => RegExp('(?<\uD835\\uDC9C>b)'), SyntaxError, 'incorrect group name #14');
    assert.throws(() => RegExp('(?<a>b)(?<\\u0061>c)'), SyntaxError, 'duplicate escaped group name');
    if ('$1' in RegExp) {
      /(marker)/.exec('marker');
      let rejected = false;
      try {
        RegExp('(?<a\u00A0b>b)');
      } catch (error) {
        rejected = error instanceof SyntaxError;
      }
      // eslint-disable-next-line regexp/no-legacy-features -- observe the native last capture
      const capture = RegExp.$1;
      assert.true(rejected, 'incorrect group name #16');
      assert.same(capture, 'marker', 'a rejected group name preserves the last capture');
    }
    assert.same(RegExp('(?<$_a1>b)').exec('b').groups?.$_a1, 'b', 'group name with `$`, `_` and a digit');
    assert.same(RegExp('(?<\u03C0>b)').exec('b').groups?.['\u03C0'], 'b', 'non-ASCII group name');
    assert.same(RegExp('(?<\\u0061>b)').exec('b').groups?.a, 'b', 'escaped group name #1');
    // before ES2020, `\u{...}` and surrogate pairs in group names were allowed only with the `u` flag
    let unicode = true;
    try {
      RegExp('', 'u');
    } catch {
      unicode = false;
    }
    if (unicode) {
      assert.throws(() => RegExp('(?<\\u{D835}\\u{DC9C}>b)', 'u'), SyntaxError, 'incorrect group name #15');
      assert.same(RegExp('(?<\\u{61}>b)', 'u').exec('b').groups?.a, 'b', 'escaped group name #2');
      if (!DENO_ASTRAL_GROUP_NAME_BUG) {
        assert.same(RegExp('(?<\\u{1D49C}>b)', 'u').exec('b').groups?.['\uD835\uDC9C'], 'b', 'escaped group name #3');
        assert.same(RegExp('(?<\\uD835\\uDC9C>b)', 'u').exec('b').groups?.['\uD835\uDC9C'], 'b', 'escaped group name #4');
        assert.same(RegExp('(?<\\u{0001d49c}>b)', 'u').exec('b').groups?.['\uD835\uDC9C'], 'b', 'escaped group name #5');
      }
      assert.same(RegExp('(?<a>x)\\k<\\u{61}>', 'u').exec('xx')?.[0], 'xx', 'NCG escaped \\k backreference #1');
    }

    // the constructor does not call `RegExp.prototype[@@replace]` or read `RegExp.prototype[@@match]` on internal regexes
    const replaceMethod = RegExp.prototype[Symbol.replace];
    const matchDescriptor = Object.getOwnPropertyDescriptor(RegExp.prototype, Symbol.match);
    let escaped;
    // eslint-disable-next-line no-extend-native -- required for testing
    RegExp.prototype[Symbol.replace] = () => {
      throw new Error('unexpected @@replace');
    };
    // eslint-disable-next-line no-extend-native -- required for testing
    Object.defineProperty(RegExp.prototype, Symbol.match, {
      configurable: true,
      get() {
        throw new Error('unexpected @@match');
      },
    });
    try {
      escaped = RegExp('(?<\\u0061>x)\\k<\\u0061>').exec('xx');
    } finally {
      // eslint-disable-next-line no-extend-native -- required for testing
      RegExp.prototype[Symbol.replace] = replaceMethod;
      // eslint-disable-next-line no-extend-native -- required for testing
      Object.defineProperty(RegExp.prototype, Symbol.match, matchDescriptor);
    }
    assert.same(escaped?.[0], 'xx', 'escaped group name without @@replace and @@match');

    // regression — lookahead / lookbehind assertions should not increment group counter
    assert.same(RegExp('(?=b)(?<a>b)').exec('b').groups?.a, 'b', 'NCG with positive lookahead');
    assert.same(RegExp('(?!c)(?<a>b)').exec('b').groups?.a, 'b', 'NCG with negative lookahead');
    // ancient engines without lookbehind support throw on it
    let lookbehind = true;
    try {
      RegExp('(?<=a)b');
    } catch {
      lookbehind = false;
    }
    if (lookbehind) {
      assert.same(RegExp('(?<=a)(?<b>b)').exec('ab').groups?.b, 'b', 'NCG with positive lookbehind');
      assert.same(RegExp('(?<!c)(?<a>b)').exec('ab').groups?.a, 'b', 'NCG with negative lookbehind');
    }
    // eslint-disable-next-line regexp/no-unused-capturing-group -- required for testing
    assert.same(RegExp('(?=b)(b)(?<a>c)').exec('bc').groups?.a, 'c', 'NCG with lookahead and capturing group');

    // named backreferences
    assert.same(RegExp('(?<year>\\d{4})-\\k<year>').exec('2024-2024')?.[0], '2024-2024', 'NCG \\k backreference #1');
    assert.same(RegExp('(?<year>\\d{4})-\\k<year>').exec('2024-2025'), null, 'NCG \\k backreference #2');
    assert.same(RegExp('(?<a>.)(?<b>.)\\k<b>\\k<a>').exec('abba')?.[0], 'abba', 'NCG \\k multiple backreferences');
    assert.same(RegExp('(?<\\u0061>x)\\k<a>').exec('xx')?.[0], 'xx', 'NCG \\k backreference to an escaped group name');
    assert.same(RegExp('(?<a>x)\\k<\\u0061>').exec('xx')?.[0], 'xx', 'NCG escaped \\k backreference #2');
    assert.same(RegExp('(?<a>x)\\k<a>+').exec('xxx')?.[0], 'xxx', 'NCG \\k backreference with a quantifier');
    assert.same(RegExp('(?<a>x)\\k<a>1').exec('xx1')?.[0], 'xx1', 'NCG \\k backreference followed by a digit #1');
    assert.same(RegExp('(?<a>x)\\k<a>1').exec('x\t'), null, 'NCG \\k backreference followed by a digit #2');
    // eslint-disable-next-line regexp/no-unused-capturing-group -- required for testing
    assert.same(RegExp('(?<a>a)(b)(c)(d)(e)(f)(g)(h)(i)(j)\\k<a>0').exec('abcdefghija0')?.[0], 'abcdefghija0', 'NCG \\k backreference followed by a digit #3');

    // escaped backslash before `k<name>` should not be treated as backreference
    // eslint-disable-next-line regexp/no-unused-capturing-group -- required for testing
    assert.same(RegExp('(?<a>x)\\\\k<a>').exec('x\\k<a>')?.[0], 'x\\k<a>', 'NCG \\\\k not confused with \\k backreference');
    assert.same(RegExp('(?<a>x)\\\\\\k<a>').exec('x\\x')?.[0], 'x\\x', 'NCG escaped backslash before backreference');

    // with named groups, `\k` is only a backreference to an existing group
    if (!SAFARI_NAMED_REFERENCE_BUG) {
      assert.throws(() => RegExp('(?<a>x)\\k<b>'), SyntaxError, 'NCG \\k backreference to an unknown name #1');
      assert.throws(() => RegExp('\\k<b>(?<a>x)'), SyntaxError, 'NCG \\k backreference to an unknown name #2');
      assert.throws(() => RegExp('(?<a>x)\\k<a'), SyntaxError, 'NCG unterminated \\k backreference');
      assert.throws(() => RegExp('(?<a>x)\\k'), SyntaxError, 'NCG \\k without a name #1');
      assert.throws(() => RegExp('(?<a>x)\\k<a>\\k'), SyntaxError, 'NCG \\k without a name #2');
      assert.throws(() => RegExp('(?<a>x)\\k<toString>'), SyntaxError, 'NCG \\k backreference to an Object.prototype name');
      assert.throws(() => RegExp('(?<a>x)\\k<__proto__>'), SyntaxError, 'NCG \\k backreference to __proto__');
    }
    assert.throws(() => RegExp('(?<__proto__>a)(?<__proto__>b)'), SyntaxError, 'duplicate __proto__ group name');
    const protoMatch = RegExp('(?<__proto__>a)(?<$__proto__>b)\\k<__proto__>').exec('aba');
    assert.same(protoMatch?.[0], 'aba', 'NCG __proto__ backreference');
    if (REDEFINABLE_PROTO) {
      assert.same(getOwnPropertyDescriptor(protoMatch.groups, '__proto__')?.value, 'a', 'NCG __proto__ group value');
      assert.same(getOwnPropertyDescriptor(protoMatch.groups, '$__proto__')?.value, 'b', 'NCG $__proto__ group value');
      if (!V8_PROTO_READ_BUG) {
        assert.same('ab'.replace(RegExp('(?<__proto__>a)(?<$__proto__>b)'), '$<$__proto__>:$<__proto__>'), 'b:a', 'NCG __proto__ replace');
      }
    }
    // with named groups, `\k` is not allowed in a character class
    if (!CLASS_NAMED_REFERENCE_BUG) {
      assert.throws(() => RegExp('(?<a>x)[\\k<a>]'), SyntaxError, 'NCG \\k in a character class #1');
      assert.throws(() => RegExp('(?<a>x)[\\k]'), SyntaxError, 'NCG \\k in a character class #2');
      assert.throws(() => RegExp('[\\k<a>](?<a>x)'), SyntaxError, 'NCG \\k in a character class #3');
    }
    // eslint-disable-next-line regexp/no-unused-capturing-group, regexp/sort-character-class-elements -- required for testing
    assert.same(RegExp('(?<a>x)[\\\\k<a>]').exec('xk')?.[0], 'xk', 'NCG escaped backslash before k in a character class');
    // eslint-disable-next-line regexp/no-useless-escape, regexp/strict -- required for testing
    assert.same(RegExp('\\k<a>').exec('k<a>')?.[0], 'k<a>', '\\k without named groups');
    // eslint-disable-next-line regexp/no-useless-escape, regexp/strict, regexp/sort-character-class-elements -- required for testing
    assert.same(RegExp('[\\k<a>]').exec('k')?.[0], 'k', '\\k in a character class without named groups');
    // eslint-disable-next-line regexp/no-useless-escape, regexp/strict, regexp/sort-character-class-elements -- required for testing
    assert.same(RegExp('[(?<a>x)]\\k<a>').exec('ak<a>')?.[0], 'ak<a>', '\\k with (?< in a character class and without named groups');
  });

  QUnit.test('RegExp copies named groups', assert => {
    const re = RegExp('(?<letter>b)\\k<letter>', 'g');
    re.lastIndex = 2;
    const copy = new RegExp(re);
    assert.same(copy.lastIndex, 0);
    assert.same(copy.exec('bb')?.groups?.letter, 'b');
    assert.same(RegExp(copy, 'i').exec('BB')?.groups?.letter, 'B');
    assert.same('bb'.replace(new RegExp(copy), '<$<letter>>'), '<b>');
    assert.same(re.lastIndex, 2);
    assert.same(hasOwn(RegExp('a\\\\/b'), 'source'), hasOwn(/a/, 'source'), 'untranslated patterns keep the native source');

    if (canSetSourceGetter) {
      assert.same(re.source, '(?<letter>b)\\k<letter>');
      let reads = 0;
      defineProperty(re, 'source', { configurable: true, get() {
        reads++;
        return 'other';
      } });
      assert.same(new RegExp(re).exec('bb')?.groups?.letter, 'b', 'copies the original pattern');
      re.lastIndex = 0;
      assert.same(re.exec('bb')?.groups?.letter, 'b');
      assert.same(reads, 0, 'copy and exec use the original pattern');
      assert.same(String(re), '/other/g', 'toString reads the public source');
      assert.same(reads, 1);
    }
  });

  // eslint-disable-next-line es/no-regexp-prototype-compile -- test Annex B reinitialization
  const { compile } = RegExp.prototype;

  if (RHINO && GLOBAL.java) QUnit.test('RegExp constructor: Java strings', assert => {
    const { lang, util } = GLOBAL.java;
    const pattern = new lang.String('a+');
    const flags = new lang.String('g');
    const map = new util.HashMap();
    map.put('pattern', pattern);
    assert.same(RegExp(pattern).source, 'a+');
    assert.true(new RegExp('a', flags).global);
    assert.same(RegExp(new lang.StringBuilder('a+')).source, 'a+');
    assert.same(RegExp(new lang.Long(27)).source, '27');
    assert.same(String(new RegExp(map.get('pattern'), flags)), '/a+/g');
    assert.same(String(new RegExp({ [Symbol.match]: true, source: pattern, flags })), '/a+/g');
    assert.same(String(new RegExp(/b/, flags)), '/b/g');
    if (compile) assert.same(String(compile.call(/b/, pattern, flags)), '/a+/g');
    assert.throws(() => new RegExp(new lang.String('[')), SyntaxError);
    assert.throws(() => new RegExp(pattern, new lang.String('gg')), SyntaxError);
    assert.same(new RegExp({ toString: () => null }).source, 'null');
    assert.same(new RegExp({ toString: () => pattern, valueOf: () => 'b' }).source, 'b');

    const hints = [];
    const object = { [Symbol.toPrimitive](hint) {
      hints.push(hint);
      return 'i';
    } };
    assert.same(String(new RegExp(object, object)), '/i/i');
    assert.deepEqual(hints, ['string', 'string']);
    let calls = 0;
    assert.throws(() => RegExp({ toString() {
      calls++;
      throw 42;
    } }), error => error === 42);
    assert.same(calls, 1);
    if (typeof GLOBAL.Proxy == 'function') {
      const proxy = new GLOBAL.Proxy({ toString: () => 'g' }, {
        get: (target, key) => target[key],
        has: () => assert.avoid('unexpected has'),
        getPrototypeOf: () => assert.avoid('unexpected getPrototypeOf'),
      });
      assert.true(new RegExp('a', proxy).global);
      if (compile) assert.true(compile.call(/b/, 'a', proxy).global);
    }

    let source;
    defineProperty(String.prototype, Symbol.toPrimitive, { configurable: true, value: () => 'custom' });
    try {
      source = new RegExp(pattern).source;
    } finally {
      delete String.prototype[Symbol.toPrimitive];
    }
    assert.same(source, 'custom', 'inherited @@toPrimitive');
  });

  if (compile) QUnit.test('RegExp#compile reinitializes emulated patterns and flags', assert => {
    const re = /a/;
    const pattern = { toString: () => '(?<part>.)\\k<part>' };
    defineProperty(pattern, GLOBAL.Symbol.match, { get: () => assert.avoid('compile should not read @@match') });
    defineProperty(pattern, GLOBAL.Symbol.toStringTag, { get: () => assert.avoid('compile should not read @@toStringTag') });
    assert.throws(() => compile.call(RegExp.prototype, pattern, 'sy'), TypeError);
    const inherited = Object.create(/original/);
    inherited.toString = () => 'converted';
    assert.throws(() => compile.call(inherited, pattern), TypeError);
    assert.true(compile.call(re, inherited).test('converted'), 'an object inheriting from a RegExp is converted to a string');
    assert.same(compile.call(re, pattern, 'sy'), re);
    assert.same(re.exec('\n\n')?.groups?.part, '\n');
    assert.same(re.lastIndex, 2);
    assert.throws(() => compile.call(re, /b/, 'i'), TypeError);
    assert.throws(() => compile.call(re, '['), SyntaxError);
    assert.same(re.lastIndex, 2, 'a failed compile keeps lastIndex');
    for (const flags of ['ss', 'yy', 'sys']) {
      assert.throws(() => RegExp('.', flags), SyntaxError);
      assert.throws(() => compile.call(re, '.', flags), SyntaxError);
    }

    for (const flag of ['s', 'y']) {
      const from = RegExp('.', `g${ flag }`);
      from.lastIndex = 3;
      compile.call(re, from);
      assert.same(from.lastIndex, 3, 'checking the matcher keeps the argument lastIndex');
      assert.same(re.flags, from.flags, 'copies the flags from a RegExp');
      assert.same(re.test('\n'), flag === 's');
      compile.call(from, 'b');
      assert.same(from.flags, '', 'clears the flag without a saved source');
      assert.false(from.test('\n'));
      assert.true(from.test('ab'));
      assert.same(re.flags, `g${ flag }`, 'recompiling the argument leaves the copy intact');
    }

    const stickyDescriptor = getOwnPropertyDescriptor(RegExp.prototype, 'sticky');
    const flagsDescriptor = getOwnPropertyDescriptor(RegExp.prototype, 'flags');
    if (stickyDescriptor?.configurable && flagsDescriptor?.configurable) {
      let flagReads = 0;
      const source = RegExp('a.', 'siy');
      source.lastIndex = 2;
      const fromString = /x/;
      const fromRegExp = /x/;
      const selfCopy = RegExp('a.', 'siy');
      try {
        defineProperty(RegExp.prototype, 'sticky', { configurable: true, get: () => { flagReads++; } });
        defineProperty(RegExp.prototype, 'flags', {
          configurable: true,
          get() {
            flagReads++;
            return '';
          },
        });
        compile.call(fromString, 'a.', 'siy');
        compile.call(fromRegExp, source);
        compile.call(selfCopy, selfCopy);
      } finally {
        defineProperty(RegExp.prototype, 'sticky', stickyDescriptor);
        defineProperty(RegExp.prototype, 'flags', flagsDescriptor);
      }
      assert.same(flagReads, 0, 'compile does not read public sticky or flags getters');
      assert.same(source.lastIndex, 2, 'compile preserves source lastIndex');
      assert.same(fromString.exec('ba\n'), null, 'compile from string preserves sticky with a silent getter');
      assert.same(fromRegExp.exec('ba\n'), null, 'compile from RegExp preserves sticky with a silent getter');
      assert.same(selfCopy.exec('ba\n'), null, 'self compile preserves sticky with a silent getter');
      compile.call(source, 'z');
      fromString.lastIndex = fromRegExp.lastIndex = selfCopy.lastIndex = 1;
      assert.same(fromString.exec('bA\n')?.[0], 'A\n', 'compile from string preserves dotAll and ignoreCase');
      assert.same(fromString.lastIndex, 3, 'compile from string advances lastIndex');
      assert.same(fromRegExp.exec('bA\n')?.[0], 'A\n', 'compile from RegExp stays intact after source recompilation');
      assert.same(fromRegExp.lastIndex, 3, 'compile from RegExp advances lastIndex');
      assert.same(selfCopy.exec('bA\n')?.[0], 'A\n', 'self compile preserves dotAll and ignoreCase');
      assert.same(selfCopy.lastIndex, 3, 'self compile advances lastIndex');
    }
  });

  if (compile) QUnit.test('RegExp copies after recompiling named groups', assert => {
    const re = RegExp('(?<letter>b)');
    re.lastIndex = 3;
    compile.call(re, re);
    assert.same(re.lastIndex, 0, 'self copy resets lastIndex');
    assert.same(re.exec('b')?.groups?.letter, 'b', 'self copy');
    const other = /a/;
    re.lastIndex = 3;
    compile.call(other, re);
    assert.same(other.lastIndex, 0, 'the target starts at zero');
    assert.same(re.lastIndex, 3, 'the source retains its lastIndex');
    assert.same(other.exec('b')?.groups?.letter, 'b', 'copy into a different regexp');
    assert.same(String(other), '/(?<letter>b)/');
    if (canSetSourceGetter) assert.same(other.source, '(?<letter>b)', 'recompilation preserves the named source');
    const frozenIndex = /a/;
    defineProperty(frozenIndex, 'lastIndex', { writable: false });
    try {
      compile.call(frozenIndex, re);
    } catch (error) { assert.true(error instanceof TypeError); }
    assert.same(new RegExp(frozenIndex).exec('b')?.groups?.letter, 'b', 'the matcher changes before resetting lastIndex');
    assert.throws(() => compile.call(re, '['), SyntaxError);
    assert.same(new RegExp(re).exec('b')?.groups?.letter, 'b', 'failed compilation preserves the pattern');
    const nested = /a/;
    compile.call(nested, { toString() {
      compile.call(nested, re);
      return 'c';
    } });
    assert.same(String(nested), '/c/', 'outer compilation wins after coercion');
    assert.true(new RegExp(nested).test('c'));
    compile.call(re, '(b)');
    assert.same(re.source, '(b)', 'recompilation drops the old source');
    assert.same(new RegExp(re).exec('b').groups, undefined, 'recompiling the same native pattern drops the name');
    assert.same(String(re), '/(b)/');
    compile.call(re, 'c');
    assert.same(new RegExp(re).exec('c').groups, undefined);
    if (canSetSourceGetter) {
      defineProperty(other, 'source', { configurable: true, get: () => 'public\nsource' });
      compile.call(other, RegExp('(?<letter>d)'));
      assert.same(other.source, 'public\nsource', 'recompiling a named pattern preserves the own getter');
      assert.same(other.exec('d')?.groups?.letter, 'd');
      compile.call(other, 'c');
      assert.same(String(other), '/public\nsource/', 'toString preserves the public getter after compile');
      if (GLOBAL.Symbol?.toStringTag) defineProperty(other, GLOBAL.Symbol.toStringTag, { get() {
        throw new Error('unexpected toStringTag access');
      } });
      assert.same(new RegExp(other, 'i').source, 'c', 'a copy uses the recompiled matcher');
    }
  });
}
