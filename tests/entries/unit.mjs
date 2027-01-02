/* eslint-disable import/no-dynamic-require, node/global-require -- required */
import { deepEqual, ok, throws } from 'node:assert/strict';

const entries = await fs.readJson('packages/core-js-compat/entries.json');
const expected = new Set(Object.keys(entries));
const tested = new Set();
let PATH;

function load(...components) {
  const path = [PATH, ...components].join('/');
  tested.add(path);
  expected.delete(path);
  return require(path);
}

// Exercise cold public entries with third-party shims already installed.
function checkSpliceEntries() {
  const { splice, toSpliced } = Array.prototype;
  let largeCalls = 0;
  function wrap(method) {
    return function (...args) {
      if (this.length === Number.MAX_SAFE_INTEGER) {
        largeCalls++;
        return [];
      }
      return Reflect.apply(method, this, args);
    };
  }
  const spliceShim = wrap(splice);
  const toSplicedShim = wrap(toSpliced);
  /* eslint-disable no-extend-native -- simulate preinstalled shims during entry initialization */
  try {
    Array.prototype.splice = spliceShim;
    Array.prototype.toSpliced = toSplicedShim;
    deepEqual(load('es', 'array/splice')([1], 0, 1), [1]);
    deepEqual(load('es', 'array/to-spliced')([1], 0), []);
    ok(largeCalls === 0);
  } finally {
    if (Array.prototype.splice === spliceShim) Array.prototype.splice = splice;
    if (Array.prototype.toSpliced === toSplicedShim) Array.prototype.toSpliced = toSpliced;
  }
  /* eslint-enable no-extend-native -- end of the preinstalled shim fixture */
}

for (PATH of ['core-js-pure', 'core-js']) {
  checkSpliceEntries();
  for (const NS of ['es', 'stable', 'actual', 'full', 'features']) {
    let O;
    ok(load(NS, 'global-this').Math === Math);
    ok(new (load(NS, 'aggregate-error'))([42]).errors[0] === 42);
    ok(load(NS, 'object/assign')({ q: 1 }, { w: 2 }).w === 2);
    ok(load(NS, 'object/create')(Array.prototype) instanceof Array);
    ok(load(NS, 'object/define-property')({}, 'a', { value: 42 }).a === 42);
    ok(load(NS, 'object/define-properties')({}, { a: { value: 42 } }).a === 42);
    O = { a: 1 };
    ok(load(NS, 'object/freeze')(O) === O);
    ok(Object.isFrozen(O));
    ok(load(NS, 'object/get-own-property-descriptor')({ q: 1 }, 'q').enumerable);
    ok(load(NS, 'object/get-own-property-names')({ q: 42 })[0] === 'q');
    ok(load(NS, 'object/get-own-property-symbols')({ [Symbol('getOwnPropertySymbols test')]: 42 }).length === 1);
    ok(load(NS, 'object/get-prototype-of')([]) === Array.prototype);
    ok(load(NS, 'object/group-by')([1, 2, 3, 4, 5], it => it % 2 === 0 ? 'even' : 'odd').odd.length === 3);
    ok(load(NS, 'object/has-own')({ foo: 42 }, 'foo'));
    ok(load(NS, 'object/is')(NaN, NaN));
    ok(load(NS, 'object/is-extensible')({}));
    ok(!load(NS, 'object/is-frozen')({}));
    ok(!load(NS, 'object/is-sealed')({}));
    ok(load(NS, 'object/keys')({ q: 0 })[0] === 'q');
    O = { a: 1 };
    ok(load(NS, 'object/prevent-extensions')(O) === O);
    ok(!Object.isExtensible(O));
    ok(Object.getOwnPropertyDescriptor(O, 'a').configurable);
    load(NS, 'object/proto');
    O = { a: 1 };
    ok(load(NS, 'object/seal')(O) === O);
    ok(Object.isSealed(O));
    ok(Object.getOwnPropertyDescriptor(O, 'a').writable);
    ok(load(NS, 'object/set-prototype-of')({}, []) instanceof Array);
    ok(load(NS, 'object/to-string')([]) === '[object Array]');
    ok(load(NS, 'object/entries')({ q: 2 })[0][0] === 'q');
    ok(load(NS, 'object/from-entries')([['a', 42]]).a === 42);
    ok(load(NS, 'object/values')({ q: 2 })[0] === 2);
    ok(load(NS, 'object/get-own-property-descriptors')({ q: 1 }).q.enumerable);
    load(NS, 'object/define-getter')(O = {}, 'a', () => 42);
    ok(O.a === 42);
    load(NS, 'object/define-setter')(O = {}, 'a', function (value) { this.b = value; });
    O.a = 42;
    ok(O.b === 42);
    O = { get a() { return 42; } };
    ok(load(NS, 'object/lookup-getter')(O, 'a') === Object.getOwnPropertyDescriptor(O, 'a').get);
    O = { set a(value) { this.b = value; } };
    ok(load(NS, 'object/lookup-setter')(O, 'a') === Object.getOwnPropertyDescriptor(O, 'a').set);
    deepEqual(load(NS, 'object').values({ a: 1 }), [1]);
    ok(load(NS, 'function/bind')(function (a, b) {
      return this + a + b;
    }, 1, 2)(3) === 6);
    ok(load(NS, 'function/virtual/bind').call(function (a, b) {
      return this + a + b;
    }, 1, 2)(3) === 6);
    ok(load(NS, 'function/virtual').bind.call(function (a, b) {
      return this + a + b;
    }, 1, 2)(3) === 6);
    load(NS, 'function/name');
    ok(load(NS, 'function/has-instance')(Array, []) === true);
    ok(load(NS, 'function/has-instance')(Array, {}) === false);
    ok(load(NS, 'function/has-instance')({}, []) === false);
    const functionNamespace = load(NS, 'function');
    if (PATH === 'core-js-pure') {
      ok(functionNamespace.bind(function (a, b) {
        return this + a + b;
      }, 1, 2)(3) === 6);
    } else {
      ok(functionNamespace === Function);
    }
    deepEqual(load(NS, 'array/from')('qwe'), ['q', 'w', 'e']);
    deepEqual(await load(NS, 'array/from-async')([1, 2], async it => it + 1), [2, 3]);
    ok(load(NS, 'array/is-array')([]));
    deepEqual(load(NS, 'array/of')('q', 'w', 'e'), ['q', 'w', 'e']);
    ok(load(NS, 'array/at')([1, 2, 3], -2) === 2);
    ok(load(NS, 'array/join')('qwe', 1) === 'q1w1e');
    ok(load(NS, 'array/slice')('qwe', 1)[1] === 'e');
    ok(load(NS, 'array/sort')([1, 3, 2])[1] === 2);
    O = [];
    ok(load(NS, 'array/for-each')([1, 2], (value, index) => O.push(value + index)) === undefined);
    deepEqual(O, [1, 3]);
    deepEqual(load(NS, 'array/map')([1, 2, 3], it => it * 2), [2, 4, 6]);
    deepEqual(load(NS, 'array/filter')([1, 2, 3], it => it % 2), [1, 3]);
    deepEqual(load(NS, 'array/flat')([1, [2, [3]]]), [1, 2, [3]]);
    deepEqual(load(NS, 'array/flat-map')([1, 2], it => [it, it + 1]), [1, 2, 2, 3]);
    ok(load(NS, 'array/some')([1, 2, 3], it => it > 1) === true);
    ok(load(NS, 'array/every')([1, 2, 3], it => it > 1) === false);
    O = [1];
    ok(load(NS, 'array/push')(O, 2, 3) === 3);
    deepEqual(O, [1, 2, 3]);
    ok(load(NS, 'array/reduce')([1, 2, 3], (memo, it) => memo * 10 + it, 0) === 123);
    ok(load(NS, 'array/reduce-right')([1, 2, 3], (memo, it) => memo * 10 + it, 0) === 321);
    O = [1, 3, 2];
    ok(load(NS, 'array/reverse')(O) === O);
    deepEqual(O, [2, 3, 1]);
    ok(load(NS, 'array/index-of')([1, 2, 1], 1) === 0);
    ok(load(NS, 'array/last-index-of')([1, 2, 1], 1) === 2);
    O = [1];
    ok(load(NS, 'array/unshift')(O, 2, 3) === 3);
    deepEqual(O, [2, 3, 1]);
    ok(load(NS, 'array/concat')([1, 2, 3], [4, 5, 6]).length === 6);
    ok(load(NS, 'array/copy-within')([1, 2, 3, 4, 5], 0, 3)[0] === 4);
    deepEqual([...load(NS, 'array/entries')([42])], [[0, 42]]);
    ok(load(NS, 'array/fill')(Array(5), 2)[0] === 2);
    ok(load(NS, 'array/find')([2, 3, 4], it => it % 2) === 3);
    ok(load(NS, 'array/find-index')([2, 3, 4], it => it % 2) === 1);
    ok(load(NS, 'array/find-last')([1, 2, 3], it => it % 2) === 3);
    ok(load(NS, 'array/find-last-index')([1, 2, 3], it => it % 2) === 2);
    deepEqual([...load(NS, 'array/keys')([42])], [0]);
    deepEqual([...load(NS, 'array/values')([42])], [42]);
    ok(load(NS, 'array/includes')([1, 2, 3], 2));
    deepEqual([...load(NS, 'array/iterator')([42])], [42]);
    deepEqual(load(NS, 'array/with')([1, 2, 3], 1, 4), [1, 4, 3]);
    ok(load(NS, 'array/to-reversed')([1, 2, 3])[0] === 3);
    ok(load(NS, 'array/to-sorted')([3, 2, 1])[0] === 1);
    ok(load(NS, 'array/to-spliced')([3, 2, 1], 1, 1, 4, 5).length === 4);
    ok(load(NS, 'array/virtual/at').call([1, 2, 3], -2) === 2);
    ok(load(NS, 'array/virtual/join').call('qwe', 1) === 'q1w1e');
    ok(load(NS, 'array/virtual/slice').call('qwe', 1)[1] === 'e');
    ok(load(NS, 'array/virtual/splice').call([1, 2, 3], 1, 2)[0] === 2);
    ok(load(NS, 'array/virtual/sort').call([1, 3, 2])[1] === 2);
    O = [];
    ok(load(NS, 'array/virtual/for-each').call([1, 2], (value, index) => O.push(value + index)) === undefined);
    deepEqual(O, [1, 3]);
    deepEqual(load(NS, 'array/virtual/map').call([1, 2, 3], it => it * 2), [2, 4, 6]);
    deepEqual(load(NS, 'array/virtual/filter').call([1, 2, 3], it => it % 2), [1, 3]);
    deepEqual(load(NS, 'array/virtual/flat').call([1, [2, [3]]]), [1, 2, [3]]);
    deepEqual(load(NS, 'array/virtual/flat-map').call([1, 2], it => [it, it + 1]), [1, 2, 2, 3]);
    ok(load(NS, 'array/virtual/some').call([1, 2, 3], it => it > 1) === true);
    ok(load(NS, 'array/virtual/every').call([1, 2, 3], it => it > 1) === false);
    O = [1];
    ok(load(NS, 'array/virtual/push').call(O, 2, 3) === 3);
    deepEqual(O, [1, 2, 3]);
    ok(load(NS, 'array/virtual/reduce').call([1, 2, 3], (memo, it) => memo * 10 + it, 0) === 123);
    ok(load(NS, 'array/virtual/reduce-right').call([1, 2, 3], (memo, it) => memo * 10 + it, 0) === 321);
    O = [1, 3, 2];
    ok(load(NS, 'array/virtual/reverse').call(O) === O);
    deepEqual(O, [2, 3, 1]);
    ok(load(NS, 'array/virtual/index-of').call([1, 2, 1], 1) === 0);
    ok(load(NS, 'array/virtual/last-index-of').call([1, 2, 1], 1) === 2);
    O = [1];
    ok(load(NS, 'array/virtual/unshift').call(O, 2, 3) === 3);
    deepEqual(O, [2, 3, 1]);
    ok(load(NS, 'array/virtual/concat').call([1, 2, 3], [4, 5, 6]).length === 6);
    ok(load(NS, 'array/virtual/copy-within').call([1, 2, 3, 4, 5], 0, 3)[0] === 4);
    deepEqual([...load(NS, 'array/virtual/entries').call([42])], [[0, 42]]);
    ok(load(NS, 'array/virtual/fill').call(Array(5), 2)[0] === 2);
    ok(load(NS, 'array/virtual/find').call([2, 3, 4], it => it % 2) === 3);
    ok(load(NS, 'array/virtual/find-index').call([2, 3, 4], it => it % 2) === 1);
    ok(load(NS, 'array/virtual/find-last').call([1, 2, 3], it => it % 2) === 3);
    ok(load(NS, 'array/virtual/find-last-index').call([1, 2, 3], it => it % 2) === 2);
    deepEqual([...load(NS, 'array/virtual/keys').call([42])], [0]);
    deepEqual([...load(NS, 'array/virtual/values').call([42])], [42]);
    ok(load(NS, 'array/virtual/includes').call([1, 2, 3], 2));
    deepEqual([...load(NS, 'array/virtual/iterator').call([42])], [42]);
    deepEqual(load(NS, 'array/virtual/with').call([1, 2, 3], 1, 4), [1, 4, 3]);
    ok(load(NS, 'array/virtual/to-reversed').call([1, 2, 3])[0] === 3);
    ok(load(NS, 'array/virtual/to-sorted').call([3, 2, 1])[0] === 1);
    ok(load(NS, 'array/virtual/to-spliced').call([3, 2, 1], 1, 1, 4, 5).length === 4);
    deepEqual(load(NS, 'array/virtual').map.call([1, 2], it => it * 2), [2, 4]);
    deepEqual(load(NS, 'array').from('ab'), ['a', 'b']);
    ok(load(NS, 'array/splice')([1, 2, 3], 1, 2)[0] === 2);
    ok(new (load(NS, 'error/constructor').Error)(1, { cause: 7 }).cause === 7);
    ok(load(NS, 'error/is-error')(new Error()));
    ok(load(NS, 'error/to-string')(new Error('a')) === 'Error: a');
    ok(load(NS, 'error/to-string')({ name: 'Custom', message: 'a' }) === 'Custom: a');
    throws(() => load(NS, 'error/to-string')(null), TypeError);
    ok(new (load(NS, 'error').Error)(1, { cause: 7 }).cause === 7);
    ok(load(NS, 'math/acosh')(1) === 0);
    ok(Object.is(load(NS, 'math/asinh')(-0), -0));
    ok(load(NS, 'math/atanh')(1) === Infinity);
    ok(load(NS, 'math/cbrt')(-8) === -2);
    ok(load(NS, 'math/clz32')(0) === 32);
    ok(load(NS, 'math/cosh')(0) === 1);
    ok(load(NS, 'math/expm1')(-Infinity) === -1);
    ok(load(NS, 'math/fround')(0) === 0);
    ok(load(NS, 'math/f16round')(1.337) === 1.3369140625);
    ok(load(NS, 'math/hypot')(3, 4) === 5);
    ok(load(NS, 'math/imul')(2, 2) === 4);
    ok(load(NS, 'math/log10')(-0) === -Infinity);
    ok(load(NS, 'math/log1p')(-1) === -Infinity);
    ok(load(NS, 'math/log2')(1) === 0);
    ok(load(NS, 'math/sign')(-2) === -1);
    ok(Object.is(load(NS, 'math/sinh')(-0), -0));
    ok(load(NS, 'math/sum-precise')([1, 2, 3]) === 6);
    ok(load(NS, 'math/tanh')(Infinity) === 1);
    ok(load(NS, 'math/to-string-tag') === 'Math');
    ok(load(NS, 'math/trunc')(1.5) === 1);
    ok(load(NS, 'math').cbrt(8) === 2);
    ok(load(NS, 'number/constructor')('5') === 5);
    // eslint-disable-next-line math/prefer-number-epsilon -- test the value independently of the built-in
    ok(load(NS, 'number/epsilon') === 2 ** -52);
    ok(load(NS, 'number/is-finite')(42.5));
    ok(load(NS, 'number/is-integer')(42.5) === false);
    ok(load(NS, 'number/is-nan')(NaN));
    ok(load(NS, 'number/is-safe-integer')(42));
    // eslint-disable-next-line math/prefer-number-max-safe-integer -- test the value independently of the built-in
    ok(load(NS, 'number/max-safe-integer') === 0x1FFFFFFFFFFFFF);
    // eslint-disable-next-line math/prefer-number-min-safe-integer, math/prefer-number-max-safe-integer -- test the value independently of the built-in
    ok(load(NS, 'number/min-safe-integer') === -0x1FFFFFFFFFFFFF);
    ok(load(NS, 'number/parse-float')('1.5') === 1.5);
    ok(load(NS, 'number/parse-int')('2.1') === 2);
    ok(load(NS, 'number/to-exponential')(1, 1) === '1.0e+0');
    ok(load(NS, 'number/to-fixed')(1, 1) === '1.0');
    ok(load(NS, 'number/to-precision')(1) === '1');
    ok(load(NS, 'parse-float')('1.5') === 1.5);
    ok(load(NS, 'parse-int')('2.1') === 2);
    ok(load(NS, 'number/virtual/to-exponential').call(1, 1) === '1.0e+0');
    ok(load(NS, 'number/virtual/to-fixed').call(1, 1) === '1.0');
    ok(load(NS, 'number/virtual/to-precision').call(1) === '1');
    ok(load(NS, 'number/virtual').toPrecision.call(1.234, 3) === '1.23');
    ok(load(NS, 'number').isNaN(NaN) === true);
    ok(load(NS, 'reflect/apply')((a, b) => a + b, null, [1, 2]) === 3);
    ok(load(NS, 'reflect/construct')(function () {
      return this.a = 2;
    }, []).a === 2);
    load(NS, 'reflect/define-property')(O = {}, 'a', { value: 42 });
    ok(O.a === 42);
    O = { q: 1 };
    ok(load(NS, 'reflect/delete-property')(O, 'q') === true);
    ok(!('q' in O));
    ok(load(NS, 'reflect/get')({ q: 1 }, 'q') === 1);
    ok(load(NS, 'reflect/get-own-property-descriptor')({ q: 1 }, 'q').enumerable);
    ok(load(NS, 'reflect/get-prototype-of')([]) === Array.prototype);
    ok(load(NS, 'reflect/has')({ q: 1 }, 'q'));
    ok(load(NS, 'reflect/is-extensible')({}));
    ok(load(NS, 'reflect/own-keys')({ q: 1 })[0] === 'q');
    O = {};
    ok(load(NS, 'reflect/prevent-extensions')(O) === true);
    ok(!Object.isExtensible(O));
    O = {};
    ok(load(NS, 'reflect/set')(O, 'a', 42) === true);
    ok(O.a === 42);
    load(NS, 'reflect/set-prototype-of')(O = {}, []);
    ok(load(NS, 'reflect/to-string-tag') === 'Reflect');
    ok(O instanceof Array);
    ok(load(NS, 'reflect').has({ a: 1 }, 'a') === true);
    ok(load(NS, 'string/from-code-point')(97) === 'a');
    ok(load(NS, 'string/raw')({ raw: 'test' }, 0, 1, 2) === 't0e1s2t');
    ok(load(NS, 'string/at')('a', 0) === 'a');
    ok(load(NS, 'string/trim')(' ab ') === 'ab');
    ok(load(NS, 'string/trim-start')(' a ') === 'a ');
    ok(load(NS, 'string/trim-end')(' a ') === ' a');
    ok(load(NS, 'string/trim-left')(' a ') === 'a ');
    ok(load(NS, 'string/trim-right')(' a ') === ' a');
    ok(load(NS, 'string/code-point-at')('a', 0) === 97);
    ok(load(NS, 'string/ends-with')('qwe', 'we'));
    ok(load(NS, 'string/includes')('qwe', 'w'));
    ok(load(NS, 'string/repeat')('q', 3) === 'qqq');
    ok(load(NS, 'string/starts-with')('qwe', 'qw'));
    ok(load(NS, 'string/anchor')('a', 'b') === '<a name="b">a</a>');
    ok(load(NS, 'string/big')('a') === '<big>a</big>');
    ok(load(NS, 'string/blink')('a') === '<blink>a</blink>');
    ok(load(NS, 'string/bold')('a') === '<b>a</b>');
    ok(load(NS, 'string/fixed')('a') === '<tt>a</tt>');
    ok(load(NS, 'string/fontcolor')('a', 'b') === '<font color="b">a</font>');
    ok(load(NS, 'string/fontsize')('a', 'b') === '<font size="b">a</font>');
    ok(load(NS, 'string/italics')('a') === '<i>a</i>');
    ok(load(NS, 'string/link')('a', 'b') === '<a href="b">a</a>');
    ok(load(NS, 'string/small')('a') === '<small>a</small>');
    ok(load(NS, 'string/strike')('a') === '<strike>a</strike>');
    ok(load(NS, 'string/sub')('a') === '<sub>a</sub>');
    ok(load(NS, 'string/substr')('12345', 1, 3) === '234');
    ok(load(NS, 'string/sup')('a') === '<sup>a</sup>');
    ok(load(NS, 'string/replace-all')('aba', 'a', 'c') === 'cbc');
    ok(load(NS, 'string/pad-start')('a', 3) === '  a');
    ok(load(NS, 'string/pad-end')('a', 3) === 'a  ');
    ok(load(NS, 'string/is-well-formed')('a'));
    ok(load(NS, 'string/to-well-formed')('a') === 'a');
    deepEqual([...load(NS, 'string/iterator')('qwe')], ['q', 'w', 'e']);
    ok(load(NS, 'string/virtual/at').call('a', 0) === 'a');
    ok(load(NS, 'string/virtual/code-point-at').call('a', 0) === 97);
    ok(load(NS, 'string/virtual/ends-with').call('qwe', 'we'));
    ok(load(NS, 'string/virtual/includes').call('qwe', 'w'));
    deepEqual(Array.from(load(NS, 'string/virtual/match-all').call('a1b2', /\d/g), it => it[0]), ['1', '2']);
    ok(load(NS, 'string/virtual/replace-all').call('aba', 'a', 'c') === 'cbc');
    ok(load(NS, 'string/virtual/repeat').call('q', 3) === 'qqq');
    ok(load(NS, 'string/virtual/starts-with').call('qwe', 'qw'));
    ok(load(NS, 'string/virtual/trim').call(' ab ') === 'ab');
    ok(load(NS, 'string/virtual/trim-start').call(' a ') === 'a ');
    ok(load(NS, 'string/virtual/trim-end').call(' a ') === ' a');
    ok(load(NS, 'string/virtual/trim-left').call(' a ') === 'a ');
    ok(load(NS, 'string/virtual/trim-right').call(' a ') === ' a');
    ok(load(NS, 'string/virtual/anchor').call('a', 'b') === '<a name="b">a</a>');
    ok(load(NS, 'string/virtual/big').call('a') === '<big>a</big>');
    ok(load(NS, 'string/virtual/blink').call('a') === '<blink>a</blink>');
    ok(load(NS, 'string/virtual/bold').call('a') === '<b>a</b>');
    ok(load(NS, 'string/virtual/fixed').call('a') === '<tt>a</tt>');
    ok(load(NS, 'string/virtual/fontcolor').call('a', 'b') === '<font color="b">a</font>');
    ok(load(NS, 'string/virtual/fontsize').call('a', 'b') === '<font size="b">a</font>');
    ok(load(NS, 'string/virtual/italics').call('a') === '<i>a</i>');
    ok(load(NS, 'string/virtual/link').call('a', 'b') === '<a href="b">a</a>');
    ok(load(NS, 'string/virtual/small').call('a') === '<small>a</small>');
    ok(load(NS, 'string/virtual/strike').call('a') === '<strike>a</strike>');
    ok(load(NS, 'string/virtual/sub').call('a') === '<sub>a</sub>');
    ok(load(NS, 'string/virtual/substr').call('12345', 1, 3) === '234');
    ok(load(NS, 'string/virtual/sup').call('a') === '<sup>a</sup>');
    ok(load(NS, 'string/virtual/pad-start').call('a', 3) === '  a');
    ok(load(NS, 'string/virtual/pad-end').call('a', 3) === 'a  ');
    ok(load(NS, 'string/virtual/is-well-formed').call('a'));
    ok(load(NS, 'string/virtual/to-well-formed').call('a') === 'a');
    deepEqual([...load(NS, 'string/virtual/iterator').call('qwe')], ['q', 'w', 'e']);
    ok(load(NS, 'string/virtual').padEnd.call('a', 3, 'b') === 'abb');
    ok(load(NS, 'string').raw({ raw: ['a', 'b'] }, 1) === 'a1b');
    ok(String(load(NS, 'regexp/constructor')('a', 'g')) === '/a/g');
    ok(load(NS, 'regexp/escape')('10$') === '\\x310\\$');
    ok(load(NS, 'regexp/to-string')(/./g) === '/./g');
    ok(load(NS, 'regexp/flags')(/./g) === 'g');
    deepEqual(load(NS, 'regexp/match')(/a/g, 'aba'), ['a', 'a']);
    ok(load(NS, 'regexp/replace')(/a/g, 'aba', 'c') === 'cbc');
    ok(load(NS, 'regexp/search')(/b/, 'abc') === 1);
    deepEqual(load(NS, 'regexp/split')(/-/, 'a-b-c'), ['a', 'b', 'c']);
    ok(load(NS, 'regexp/dot-all')(/./s) === true);
    ok(load(NS, 'regexp/dot-all')(/./) === false);
    ok(load(NS, 'regexp/sticky')(/./y) === true);
    ok(load(NS, 'regexp/sticky')(/./) === false);
    ok(load(NS, 'regexp/test')(/a/, 'cat') === true);
    ok(load(NS, 'regexp/test')(/a/, 'dog') === false);
    load(NS, 'regexp');
    ok(load(NS, 'escape')('!q2ф') === '%21q2%u0444');
    ok(load(NS, 'unescape')('%21q2%u0444') === '!q2ф');
    ok(load(NS, 'json').stringify([1]) === '[1]');
    ok(load(NS, 'json/is-raw-json')({}) === false);
    ok(load(NS, 'json/parse')('[42]', (key, value, { source }) => typeof value == 'number' ? source + source : value)[0] === '4242');
    ok(load(NS, 'json/raw-json')(42).rawJSON === '42');
    ok(load(NS, 'json/stringify')([1]) === '[1]');
    ok(load(NS, 'json/to-string-tag') === 'JSON');
    ok(load(NS, 'date/now') === Date.now);
    const date = new Date();
    ok(load(NS, 'date/get-year')(date) === date.getFullYear() - 1900);
    load(NS, 'date/set-year')(date, 1);
    ok(date.getFullYear() === 1901);
    ok(load(NS, 'date/to-string')(date) === date.toString());
    ok(load(NS, 'date/to-gmt-string')(date) === date.toUTCString());
    ok(load(NS, 'date/to-primitive')(new Date(42), 'number') === 42);
    ok(load(NS, 'date/to-iso-string')(new Date(0)) === '1970-01-01T00:00:00.000Z');
    ok(load(NS, 'date/to-json')(Infinity) === null);
    ok(load(NS, 'date').now === Date.now);
    const symbol = load(NS, 'symbol')('entry');
    ok(typeof symbol === 'symbol');
    ok(symbol.description === 'entry');
    ok(Symbol.keyFor(symbol) === undefined);
    ok(load(NS, 'symbol/for')('entry') === Symbol.for('entry'));
    ok(load(NS, 'symbol/key-for')(Symbol.for('entry')) === 'entry');
    ok(load(NS, 'symbol/has-instance') === Symbol.hasInstance);
    ok(load(NS, 'symbol/is-concat-spreadable') === Symbol.isConcatSpreadable);
    ok(load(NS, 'symbol/iterator') === Symbol.iterator);
    ok(load(NS, 'symbol/match') === Symbol.match);
    ok(load(NS, 'symbol/match-all') === Symbol.matchAll);
    ok(load(NS, 'symbol/replace') === Symbol.replace);
    ok(load(NS, 'symbol/search') === Symbol.search);
    ok(load(NS, 'symbol/species') === Symbol.species);
    ok(load(NS, 'symbol/split') === Symbol.split);
    ok(load(NS, 'symbol/to-primitive') === Symbol.toPrimitive);
    ok(load(NS, 'symbol/to-string-tag') === Symbol.toStringTag);
    ok(load(NS, 'symbol/unscopables') === Symbol.unscopables);
    ok(load(NS, 'symbol/async-iterator') === Symbol.asyncIterator);
    load(NS, 'symbol/description');
    const Map = load(NS, 'map');
    deepEqual(load(NS, 'map/group-by')([1, 2, 3], it => it % 2).get(1), [1, 3]);
    ok(load(NS, 'map/get-or-insert')(new Map([[1, 2]]), 1, 3) === 2);
    ok(load(NS, 'map/get-or-insert-computed')(new Map([[1, 2]]), 1, key => key) === 2);
    const Set = load(NS, 'set');
    const WeakMap = load(NS, 'weak-map');
    ok(load(NS, 'weak-map/get-or-insert')(new WeakMap([[{}, 2]]), {}, 3) === 3);
    ok(load(NS, 'weak-map/get-or-insert-computed')(new WeakMap([[{}, 2]]), {}, () => 3) === 3);
    const WeakSet = load(NS, 'weak-set');
    ok(new Map([[1, 2], [3, 4]]).size === 2);
    // eslint-disable-next-line unicorn/no-duplicate-set-values -- test deduplication
    ok(new Set([1, 2, 3, 2, 1]).size === 3);
    ok(new WeakMap([[O = {}, 42]]).get(O) === 42);
    ok(new WeakSet([O = {}]).has(O));
    ok(load(NS, 'set/difference')(new Set([1, 2, 3]), new Set([3, 4, 5])).size === 2);
    ok(load(NS, 'set/intersection')(new Set([1, 2, 3]), new Set([1, 3, 4])).size === 2);
    ok(load(NS, 'set/is-disjoint-from')(new Set([1, 2, 3]), new Set([4, 5, 6])));
    ok(load(NS, 'set/is-subset-of')(new Set([1, 2, 3]), new Set([1, 2, 3, 4])));
    ok(load(NS, 'set/is-superset-of')(new Set([1, 2, 3, 4]), new Set([1, 2, 3])));
    ok(load(NS, 'set/symmetric-difference')(new Set([1, 2, 3]), new Set([3, 4, 5])).size === 4);
    ok(load(NS, 'set/union')(new Set([1, 2, 3]), new Set([3, 4, 5])).size === 5);
    const Promise = load(NS, 'promise');
    ok(await new Promise(resolve => resolve(42)) === 42);
    deepEqual(await load(NS, 'promise/all-settled')([1, Promise.reject(2)]), [
      { status: 'fulfilled', value: 1 },
      { status: 'rejected', reason: 2 },
    ]);
    ok(await load(NS, 'promise/any')([Promise.reject(1), 2]) === 2);
    O = 0;
    ok(await load(NS, 'promise/finally')(Promise.resolve(1), () => { O++; }) === 1);
    ok(O === 1);
    ok(await load(NS, 'promise/try')(() => 42) === 42);
    const { promise, resolve } = load(NS, 'promise/with-resolvers')();
    resolve(42);
    ok(await promise === 42);
    ok(load(NS, 'is-iterable')([]));
    ok(load(NS, 'get-iterator-method')([]).call([42]).next().value === 42);
    ok(load(NS, 'get-iterator')([42]).next().value === 42);
    ok(new (load(NS).Map)([[1, 2]]).get(1) === 2);
    const Iterator = load(NS, 'iterator');
    throws(() => new Iterator(), TypeError);
    deepEqual(Iterator.from([1, 2]).toArray(), [1, 2]);
    deepEqual([...load(NS, 'iterator/chunks')([1, 2, 3].values(), 2)], [[1, 2], [3]]);
    ok(load(NS, 'iterator/concat')([2]).next().value === 2);
    deepEqual([...load(NS, 'iterator/drop')([1, 2, 3].values(), 2)], [3]);
    ok(load(NS, 'iterator/every')([1, 2, 3].values(), it => it > 1) === false);
    deepEqual([...load(NS, 'iterator/filter')([1, 2, 3].values(), it => it > 1)], [2, 3]);
    ok(load(NS, 'iterator/find')([1, 2, 3].values(), it => it > 1) === 2);
    deepEqual([...load(NS, 'iterator/flat-map')([1, 2].values(), it => [it, it + 10])], [1, 11, 2, 12]);
    O = [];
    ok(load(NS, 'iterator/for-each')([1, 2].values(), it => O.push(it * 2)) === undefined);
    deepEqual(O, [2, 4]);
    deepEqual([...load(NS, 'iterator/from')([1, 2])], [1, 2]);
    ok(load(NS, 'iterator/includes')([1, 2].values(), 2) === true);
    ok(load(NS, 'iterator/join')([1, 2].values()) === '1,2');
    deepEqual([...load(NS, 'iterator/map')([1, 2, 3].values(), it => it * 2)], [2, 4, 6]);
    ok(load(NS, 'iterator/reduce')([1, 2, 3].values(), (memo, it) => memo * 10 + it, 0) === 123);
    ok(load(NS, 'iterator/some')([1, 2, 3].values(), it => it > 1) === true);
    deepEqual([...load(NS, 'iterator/take')([1, 2, 3].values(), 2)], [1, 2]);
    deepEqual(load(NS, 'iterator/to-array')([1, 2, 3].values()), [1, 2, 3]);
    deepEqual([...load(NS, 'iterator/windows')([1, 2, 3].values(), 2)], [[1, 2], [2, 3]]);
    const iteratorZip = load(NS, 'iterator/zip');
    ok([...iteratorZip([[1], [2]])][0][1] === 2);
    const iteratorZipKeyed = load(NS, 'iterator/zip-keyed');
    ok([...iteratorZipKeyed({ first: [1], second: [2] })][0].second === 2);
    ok(new (load(NS, 'suppressed-error'))(1, 2).suppressed === 2);
    const DisposableStack = load(NS, 'disposable-stack');
    const stack = new DisposableStack();
    let disposed = false;
    stack.defer(() => { disposed = true; });
    stack.dispose();
    ok(disposed);
    ok(load(NS, 'disposable-stack/constructor') === DisposableStack);
    load(NS, 'iterator/dispose');
    ok(typeof load(NS, 'symbol/async-dispose') === 'symbol');
    ok(load(NS, 'symbol/async-dispose') === load(NS, 'symbol').asyncDispose);
    ok(typeof load(NS, 'symbol/dispose') === 'symbol');
    ok(load(NS, 'symbol/dispose') === load(NS, 'symbol').dispose);
    load(NS, 'async-iterator');
    load(NS, 'async-iterator/async-dispose');
    const AsyncDisposableStack = load(NS, 'async-disposable-stack');
    const asyncStack = new AsyncDisposableStack();
    let asyncDisposed = false;
    asyncStack.defer(async () => { asyncDisposed = true; });
    await asyncStack.disposeAsync();
    ok(asyncDisposed);
    ok(load(NS, 'async-disposable-stack/constructor') === AsyncDisposableStack);

    const instanceAt = load(NS, 'instance/at');
    ok(typeof instanceAt == 'function');
    ok(instanceAt({}) === undefined);
    ok(typeof instanceAt([]) == 'function');
    ok(typeof instanceAt('') == 'function');
    ok(instanceAt([]).call([1, 2, 3], 2) === 3);
    ok(instanceAt('').call('123', 2) === '3');

    const instanceBind = load(NS, 'instance/bind');
    ok(typeof instanceBind == 'function');
    ok(instanceBind({}) === undefined);
    ok(typeof instanceBind(it => it) == 'function');
    ok(instanceBind(it => it).call(it => it, 1, 2)() === 2);

    const instanceCodePointAt = load(NS, 'instance/code-point-at');
    ok(typeof instanceCodePointAt == 'function');
    ok(instanceCodePointAt({}) === undefined);
    ok(typeof instanceCodePointAt('') == 'function');
    ok(instanceCodePointAt('').call('a', 0) === 97);

    const instanceConcat = load(NS, 'instance/concat');
    ok(typeof instanceConcat == 'function');
    ok(instanceConcat({}) === undefined);
    ok(typeof instanceConcat([]) == 'function');
    ok(instanceConcat([]).call([1, 2, 3], [4, 5, 6]).length === 6);

    const instanceCopyWithin = load(NS, 'instance/copy-within');
    ok(typeof instanceCopyWithin == 'function');
    ok(instanceCopyWithin({}) === undefined);
    ok(typeof instanceCopyWithin([]) == 'function');
    ok(instanceCopyWithin([]).call([1, 2, 3, 4, 5], 0, 3)[0] === 4);

    const instanceEndsWith = load(NS, 'instance/ends-with');
    ok(typeof instanceEndsWith == 'function');
    ok(instanceEndsWith({}) === undefined);
    ok(typeof instanceEndsWith('') == 'function');
    ok(instanceEndsWith('').call('qwe', 'we'));

    const instanceEntries = load(NS, 'instance/entries');
    ok(typeof instanceEntries == 'function');
    ok(instanceEntries({}) === undefined);
    ok(typeof instanceEntries([]) == 'function');
    ok(instanceEntries([]).call([1, 2, 3]).next().value[1] === 1);

    const instanceEvery = load(NS, 'instance/every');
    ok(typeof instanceEvery == 'function');
    ok(instanceEvery({}) === undefined);
    ok(typeof instanceEvery([]) == 'function');
    ok(instanceEvery([]).call([1, 2, 3], it => it > 1) === false);

    const instanceFill = load(NS, 'instance/fill');
    ok(typeof instanceFill == 'function');
    ok(instanceFill({}) === undefined);
    ok(typeof instanceFill([]) == 'function');
    ok(instanceFill([]).call(Array(5), 42)[3] === 42);

    const instanceFilter = load(NS, 'instance/filter');
    ok(typeof instanceFilter == 'function');
    ok(instanceFilter({}) === undefined);
    ok(typeof instanceFilter([]) == 'function');
    ok(instanceFilter([]).call([1, 2, 3], it => it % 2).length === 2);

    const instanceFind = load(NS, 'instance/find');
    ok(typeof instanceFind == 'function');
    ok(instanceFind({}) === undefined);
    ok(typeof instanceFind([]) == 'function');
    ok(instanceFind([]).call([1, 2, 3], it => it % 2) === 1);

    const instanceFindIndex = load(NS, 'instance/find-index');
    ok(typeof instanceFindIndex == 'function');
    ok(instanceFindIndex({}) === undefined);
    ok(typeof instanceFindIndex([]) == 'function');
    ok(instanceFindIndex([]).call([1, 2, 3], it => it % 2) === 0);

    const instanceFindLast = load(NS, 'instance/find-last');
    ok(typeof instanceFindLast == 'function');
    ok(instanceFindLast({}) === undefined);
    ok(typeof instanceFindLast([]) == 'function');
    ok(instanceFindLast([]).call([1, 2, 3], it => it % 2) === 3);

    const instanceFindLastIndex = load(NS, 'instance/find-last-index');
    ok(typeof instanceFindLastIndex == 'function');
    ok(instanceFindLastIndex({}) === undefined);
    ok(typeof instanceFindLastIndex([]) == 'function');
    ok(instanceFindLastIndex([]).call([1, 2, 3], it => it % 2) === 2);

    const instanceFlags = load(NS, 'instance/flags');
    ok(typeof instanceFlags == 'function');
    ok(instanceFlags({}) === undefined);
    ok(instanceFlags(/./g) === 'g');

    const instanceFlatMap = load(NS, 'instance/flat-map');
    ok(typeof instanceFlatMap == 'function');
    ok(instanceFlatMap({}) === undefined);
    ok(typeof instanceFlatMap([]) == 'function');
    ok(instanceFlatMap([]).call([1, 2, 3], (v, i) => [v, i]).length === 6);

    const instanceFlat = load(NS, 'instance/flat');
    ok(typeof instanceFlat == 'function');
    ok(instanceFlat({}) === undefined);
    ok(typeof instanceFlat([]) == 'function');
    ok(instanceFlat([]).call([1, [2, 3], [4, [5, [6]]]]).length === 5);

    const instanceForEach = load(NS, 'instance/for-each');
    ok(typeof instanceForEach == 'function');
    ok(instanceForEach({}) === undefined);
    ok(typeof instanceForEach([]) == 'function');
    O = [];
    ok(instanceForEach([]).call([1, 2], (value, index) => O.push(value + index)) === undefined);
    deepEqual(O, [1, 3]);

    const instanceIncludes = load(NS, 'instance/includes');
    ok(typeof instanceIncludes == 'function');
    ok(instanceIncludes({}) === undefined);
    ok(typeof instanceIncludes([]) == 'function');
    ok(typeof instanceIncludes('') == 'function');
    ok(instanceIncludes([]).call([1, 2, 3], 2));
    ok(instanceIncludes('').call('123', '2'));

    const instanceIndexOf = load(NS, 'instance/index-of');
    ok(typeof instanceIndexOf == 'function');
    ok(instanceIndexOf({}) === undefined);
    ok(typeof instanceIndexOf([]) == 'function');
    ok(instanceIndexOf([]).call([1, 2, 1], 1) === 0);

    const instanceKeys = load(NS, 'instance/keys');
    ok(typeof instanceKeys == 'function');
    ok(instanceKeys({}) === undefined);
    ok(typeof instanceKeys([]) == 'function');
    ok(instanceKeys([]).call([1, 2, 3]).next().value === 0);

    const instanceIsWellFormed = load(NS, 'instance/is-well-formed');
    ok(typeof instanceIsWellFormed == 'function');
    ok(instanceIsWellFormed({}) === undefined);
    ok(typeof instanceIsWellFormed('') == 'function');
    ok(instanceIsWellFormed('').call('a'));

    const instanceLastIndexOf = load(NS, 'instance/last-index-of');
    ok(typeof instanceLastIndexOf == 'function');
    ok(instanceLastIndexOf({}) === undefined);
    ok(typeof instanceLastIndexOf([]) == 'function');
    ok(instanceLastIndexOf([]).call([1, 2, 1], 1) === 2);

    const instanceMap = load(NS, 'instance/map');
    ok(typeof instanceMap == 'function');
    ok(instanceMap({}) === undefined);
    ok(typeof instanceMap([]) == 'function');
    ok(instanceMap([]).call([1, 2, 3], it => it % 2)[1] === 0);

    const instanceMatchAll = load(NS, 'instance/match-all');
    ok(typeof instanceMatchAll == 'function');
    ok(instanceMatchAll({}) === undefined);
    ok(typeof instanceMatchAll('') == 'function');
    ok(instanceMatchAll('').call('test1test2', /(?<test>test\d)/g).next().value.groups.test === 'test1');

    const instancePadEnd = load(NS, 'instance/pad-end');
    ok(typeof instancePadEnd == 'function');
    ok(instancePadEnd({}) === undefined);
    ok(typeof instancePadEnd('') == 'function');
    ok(instancePadEnd('').call('a', 3, 'b') === 'abb');

    const instancePadStart = load(NS, 'instance/pad-start');
    ok(typeof instancePadStart == 'function');
    ok(instancePadStart({}) === undefined);
    ok(typeof instancePadStart('') == 'function');
    ok(instancePadStart('').call('a', 3, 'b') === 'bba');

    const instancePush = load(NS, 'instance/push');
    ok(typeof instancePush == 'function');
    ok(instancePush({}) === undefined);
    ok(typeof instancePush([]) == 'function');
    ok(instancePush([]).call([1], 8) === 2);

    const instanceReduceRight = load(NS, 'instance/reduce-right');
    ok(typeof instanceReduceRight == 'function');
    ok(instanceReduceRight({}) === undefined);
    ok(typeof instanceReduceRight([]) == 'function');
    ok(instanceReduceRight([]).call([1, 2, 3], (memo, it) => it + memo, '') === '123');

    const instanceReduce = load(NS, 'instance/reduce');
    ok(typeof instanceReduce == 'function');
    ok(instanceReduce({}) === undefined);
    ok(typeof instanceReduce([]) == 'function');
    ok(instanceReduce([]).call([1, 2, 3], (memo, it) => it + memo, '') === '321');

    const instanceRepeat = load(NS, 'instance/repeat');
    ok(typeof instanceRepeat == 'function');
    ok(instanceRepeat({}) === undefined);
    ok(typeof instanceRepeat('') == 'function');
    ok(instanceRepeat('').call('a', 3) === 'aaa');

    const instanceReplaceAll = load(NS, 'instance/replace-all');
    ok(typeof instanceReplaceAll == 'function');
    ok(instanceReplaceAll({}) === undefined);
    ok(typeof instanceReplaceAll('') == 'function');
    ok(instanceReplaceAll('').call('aba', 'a', 'c') === 'cbc');

    const instanceReverse = load(NS, 'instance/reverse');
    ok(typeof instanceReverse == 'function');
    ok(instanceReverse({}) === undefined);
    ok(typeof instanceReverse([]) == 'function');
    O = [1, 3, 2];
    ok(instanceReverse([]).call(O) === O);
    deepEqual(O, [2, 3, 1]);

    const instanceSlice = load(NS, 'instance/slice');
    ok(typeof instanceSlice == 'function');
    ok(instanceSlice({}) === undefined);
    ok(typeof instanceSlice([]) == 'function');
    O = [1, 2, 3];
    deepEqual(instanceSlice([]).call(O, 1), [2, 3]);
    deepEqual(O, [1, 2, 3]);

    const instanceSome = load(NS, 'instance/some');
    ok(typeof instanceSome == 'function');
    ok(instanceSome({}) === undefined);
    ok(typeof instanceSome([]) == 'function');
    ok(instanceSome([]).call([1, 2, 3], it => it > 1) === true);

    const instanceSort = load(NS, 'instance/sort');
    ok(typeof instanceSort == 'function');
    ok(instanceSort({}) === undefined);
    ok(typeof instanceSort([]) == 'function');
    O = [2, 11, 3];
    ok(instanceSort([]).call(O, (a, b) => a - b) === O);
    deepEqual(O, [2, 3, 11]);

    const instanceSplice = load(NS, 'instance/splice');
    ok(typeof instanceSplice == 'function');
    ok(instanceSplice({}) === undefined);
    ok(typeof instanceSplice([]) == 'function');
    O = [1, 2, 3];
    deepEqual(instanceSplice([]).call(O, 1, 1, 4, 5), [2]);
    deepEqual(O, [1, 4, 5, 3]);

    const instanceStartsWith = load(NS, 'instance/starts-with');
    ok(typeof instanceStartsWith == 'function');
    ok(instanceStartsWith({}) === undefined);
    ok(typeof instanceStartsWith('') == 'function');
    ok(instanceStartsWith('').call('qwe', 'qw'));

    const instanceToReversed = load(NS, 'instance/to-reversed');
    ok(typeof instanceToReversed == 'function');
    ok(instanceToReversed({}) === undefined);
    ok(typeof instanceToReversed([]) == 'function');
    ok(instanceToReversed([]).call([1, 2, 3])[0] === 3);

    const instanceToSorted = load(NS, 'instance/to-sorted');
    ok(typeof instanceToSorted == 'function');
    ok(instanceToSorted({}) === undefined);
    ok(typeof instanceToSorted([]) == 'function');
    ok(instanceToSorted([]).call([3, 2, 1])[0] === 1);

    const instanceToSpliced = load(NS, 'instance/to-spliced');
    ok(typeof instanceToSpliced == 'function');
    ok(instanceToSpliced({}) === undefined);
    ok(typeof instanceToSpliced([]) == 'function');
    ok(instanceToSpliced([]).call([3, 2, 1], 1, 1, 4, 5).length === 4);

    const instanceToWellFormed = load(NS, 'instance/to-well-formed');
    ok(typeof instanceToWellFormed == 'function');
    ok(instanceToWellFormed({}) === undefined);
    ok(typeof instanceToWellFormed('') == 'function');
    ok(instanceToWellFormed('').call('a') === 'a');

    const instanceTrimEnd = load(NS, 'instance/trim-end');
    ok(typeof instanceTrimEnd == 'function');
    ok(instanceTrimEnd({}) === undefined);
    ok(typeof instanceTrimEnd('') == 'function');
    ok(instanceTrimEnd('').call(' 1 ') === ' 1');

    const instanceTrimLeft = load(NS, 'instance/trim-left');
    ok(typeof instanceTrimLeft == 'function');
    ok(instanceTrimLeft({}) === undefined);
    ok(typeof instanceTrimLeft('') == 'function');
    ok(instanceTrimLeft('').call(' 1 ') === '1 ');

    const instanceTrimRight = load(NS, 'instance/trim-right');
    ok(typeof instanceTrimRight == 'function');
    ok(instanceTrimRight({}) === undefined);
    ok(typeof instanceTrimRight('') == 'function');
    ok(instanceTrimRight('').call(' 1 ') === ' 1');

    const instanceTrimStart = load(NS, 'instance/trim-start');
    ok(typeof instanceTrimStart == 'function');
    ok(instanceTrimStart({}) === undefined);
    ok(typeof instanceTrimStart('') == 'function');
    ok(instanceTrimStart('').call(' 1 ') === '1 ');

    const instanceTrim = load(NS, 'instance/trim');
    ok(typeof instanceTrim == 'function');
    ok(instanceTrim({}) === undefined);
    ok(typeof instanceTrim('') == 'function');
    ok(instanceTrim('').call(' 1 ') === '1');

    const instanceUnshift = load(NS, 'instance/unshift');
    ok(typeof instanceUnshift == 'function');
    ok(instanceUnshift({}) === undefined);
    ok(typeof instanceUnshift([]) == 'function');
    const instanceUnshiftTestArray = [1];
    ok(instanceUnshift([]).call(instanceUnshiftTestArray, 8));
    ok(instanceUnshiftTestArray[0] === 8);

    const instanceValues = load(NS, 'instance/values');
    ok(typeof instanceValues == 'function');
    ok(instanceValues({}) === undefined);
    ok(typeof instanceValues([]) == 'function');
    ok(instanceValues([]).call([1, 2, 3]).next().value === 1);

    const instanceWith = load(NS, 'instance/with');
    ok(typeof instanceWith == 'function');
    ok(instanceWith({}) === undefined);
    ok(typeof instanceWith([]) == 'function');
    ok(instanceWith([]).call([1, 2, 3], 1, 4)[1] === 4);
  }

  for (const NS of ['stable', 'actual', 'full', 'features']) {
    ok(load(NS, 'atob')('Zg==') === 'f');
    ok(load(NS, 'btoa')('f') === 'Zg==');
    const DOMException = load(NS, 'dom-exception/constructor');
    const exception = new DOMException('message', 'SyntaxError');
    ok(exception.name === 'SyntaxError');
    ok(exception.message === 'message');
    ok(exception.code === 12);
    ok(load(NS, 'dom-exception/to-string-tag') === 'DOMException');
    ok(load(NS, 'dom-exception') === DOMException);
    ok(load(NS, 'dom-collections').iterator.call([42]).next().value === 42);
    const forEach = load(NS, 'dom-collections/for-each');
    const collection = { 0: 'a', 2: 'b', length: 3 };
    const context = {};
    const calls = [];
    ok(forEach(collection, function (value, index, target) {
      ok(this === context);
      ok(target === collection);
      calls.push([value, index]);
    }, context) === undefined);
    deepEqual(calls, [['a', 0], ['b', 2]]);
    throws(() => forEach(null, Boolean), TypeError);
    ok(load(NS, 'dom-collections/iterator')([42]).next().value === 42);
    ok(load(NS, 'self').Math === Math);
    const setTimeout = load(NS, 'set-timeout');
    let timeout;
    ok(await new Promise(resolve => { timeout = setTimeout(resolve, 0, 42); }) === 42);
    clearTimeout(timeout);
    const setInterval = load(NS, 'set-interval');
    let ticks = 0;
    await new Promise(resolve => {
      const interval = setInterval(() => {
        if (++ticks === 2) {
          clearInterval(interval);
          resolve();
        }
      }, 0);
    });
    ok(ticks === 2);
    const setImmediate = load(NS, 'set-immediate');
    ok(await new Promise(resolve => setImmediate(resolve, 42)) === 42);
    ok(load(NS, 'structured-clone')(42) === 42);
    let immediateCalled = false;
    load(NS, 'clear-immediate')(setImmediate(() => { immediateCalled = true; }));
    await new Promise(resolve => setImmediate(resolve));
    ok(immediateCalled === false);
    let microtaskCalled = false;
    ok(load(NS, 'queue-microtask')(() => { microtaskCalled = true; }) === undefined);
    await Promise.resolve();
    ok(microtaskCalled);
    const requestAnimationFrame = load(NS, 'request-animation-frame');
    let frameCalled = false;
    load(NS, 'cancel-animation-frame')(requestAnimationFrame(() => { frameCalled = true; }));
    ok(typeof await new Promise(resolve => { requestAnimationFrame(resolve); }) == 'number');
    ok(frameCalled === false);
    ok(new (load(NS, 'url'))('/b', 'https://example.com/a').href === 'https://example.com/b');
    ok(load(NS, 'url/can-parse')('a:b') === true);
    ok(load(NS, 'url/parse')('a:b').href === 'a:b');
    load(NS, 'url/to-json');
    ok(new (load(NS, 'url-search-params'))('a=1&b=2').get('b') === '2');
  }

  for (const NS of ['actual', 'full', 'features']) {
    deepEqual(load(NS, 'array/group')([1, 2, 3], it => it % 2)[1], [1, 3]);
    deepEqual(load(NS, 'array/group-to-map')([1, 2, 3], it => it % 2).get(1), [1, 3]);
    deepEqual(load(NS, 'array/group-by')([1, 2, 3], it => it % 2)[1], [1, 3]);
    deepEqual(load(NS, 'array/group-by-to-map')([1, 2, 3], it => it % 2).get(1), [1, 3]);
    deepEqual(load(NS, 'array/virtual/group').call([1, 2, 3], it => it % 2)[1], [1, 3]);
    deepEqual(load(NS, 'array/virtual/group-to-map').call([1, 2, 3], it => it % 2).get(1), [1, 3]);
    deepEqual(load(NS, 'array/virtual/group-by').call([1, 2, 3], it => it % 2)[1], [1, 3]);
    deepEqual(load(NS, 'array/virtual/group-by-to-map').call([1, 2, 3], it => it % 2).get(1), [1, 3]);
    const AsyncIterator = load(NS, 'async-iterator');
    throws(() => new AsyncIterator(), TypeError);
    ok((await AsyncIterator.from([Promise.resolve(1)]).next()).value === 1);
    const asyncIteratorFrom = load(NS, 'async-iterator/from');
    ok((await load(NS, 'async-iterator/drop')(asyncIteratorFrom([1, 2, 3]), 2).next()).value === 3);
    ok(await load(NS, 'async-iterator/every')(asyncIteratorFrom([1, 2, 3]), async it => it > 1) === false);
    ok((await load(NS, 'async-iterator/filter')(asyncIteratorFrom([1, 2, 3]), async it => it > 1).next()).value === 2);
    ok(await load(NS, 'async-iterator/find')(asyncIteratorFrom([1, 2, 3]), async it => it > 1) === 2);
    ok((await load(NS, 'async-iterator/flat-map')(asyncIteratorFrom([1, 2]), async it => [it * 2]).next()).value === 2);
    const asyncValues = [];
    ok(await load(NS, 'async-iterator/for-each')(asyncIteratorFrom([1, 2]), async it => asyncValues.push(it * 2)) === undefined);
    deepEqual(asyncValues, [2, 4]);
    ok((await asyncIteratorFrom([Promise.resolve(2)]).next()).value === 2);
    ok((await load(NS, 'async-iterator/map')(asyncIteratorFrom([1, 2]), async it => it * 2).next()).value === 2);
    ok(await load(NS, 'async-iterator/reduce')(asyncIteratorFrom([1, 2, 3]), async (memo, it) => memo * 10 + it, 0) === 123);
    ok(await load(NS, 'async-iterator/some')(asyncIteratorFrom([1, 2, 3]), async it => it > 1) === true);
    deepEqual(await load(NS, 'async-iterator/take')(asyncIteratorFrom([1, 2, 3]), 2).toArray(), [1, 2]);
    deepEqual(await load(NS, 'async-iterator/to-array')(asyncIteratorFrom([1, 2, 3])), [1, 2, 3]);
    ok(load(NS, 'function/metadata') === null);
    ok((await load(NS, 'iterator/to-async')([1, 2].values()).next()).value === 1);
    deepEqual(await load(NS, 'promise/all-keyed')({ a: Promise.resolve(1), b: 2 }), { __proto__: null, a: 1, b: 2 });
    deepEqual(await load(NS, 'promise/all-settled-keyed')({ a: Promise.resolve(1), b: Promise.reject(2) }), {
      __proto__: null,
      a: { status: 'fulfilled', value: 1 },
      b: { status: 'rejected', reason: 2 },
    });
    ok(typeof load(NS, 'symbol/metadata') === 'symbol');
    ok(load(NS, 'symbol/metadata') === load(NS, 'symbol').metadata);

    const instanceGroup = load(NS, 'instance/group');
    ok(typeof instanceGroup == 'function');
    ok(instanceGroup({}) === undefined);
    ok(typeof instanceGroup([]) == 'function');
    ok(instanceGroup([]).call([1, 2, 3], it => it % 2)[1].length === 2);

    const instanceGroupToMap = load(NS, 'instance/group-to-map');
    ok(typeof instanceGroupToMap == 'function');
    ok(instanceGroupToMap({}) === undefined);
    ok(typeof instanceGroupToMap([]) == 'function');
    ok(instanceGroupToMap([]).call([1, 2, 3], it => it % 2).get(1).length === 2);

    const instanceGroupBy = load(NS, 'instance/group-by');
    ok(typeof instanceGroupBy == 'function');
    ok(instanceGroupBy({}) === undefined);
    ok(typeof instanceGroupBy([]) == 'function');
    ok(instanceGroupBy([]).call([1, 2, 3], it => it % 2)[1].length === 2);

    const instanceGroupByToMap = load(NS, 'instance/group-by-to-map');
    ok(typeof instanceGroupByToMap == 'function');
    ok(instanceGroupByToMap({}) === undefined);
    ok(typeof instanceGroupByToMap([]) == 'function');
    ok(instanceGroupByToMap([]).call([1, 2, 3], it => it % 2).get(1).length === 2);
  }

  for (const NS of ['full', 'features']) {
    const Map = load(NS, 'map');
    const Set = load(NS, 'set');
    const WeakMap = load(NS, 'weak-map');
    const WeakSet = load(NS, 'weak-set');
    deepEqual(load(NS, 'array/filter-out')([1, 2, 3], it => it % 2), [2]);
    deepEqual(load(NS, 'array/filter-reject')([1, 2, 3], it => it % 2), [2]);
    ok(load(NS, 'array/is-template-object')([]) === false);
    ok(load(NS, 'array/is-template-object')((it => it)`test`) === true);
    load(NS, 'array/last-item');
    load(NS, 'array/last-index');
    deepEqual(load(NS, 'array/unique-by')([1, 2, 3, 2, 1]), [1, 2, 3]);
    deepEqual(load(NS, 'array/virtual/filter-out').call([1, 2, 3], it => it % 2), [2]);
    deepEqual(load(NS, 'array/virtual/filter-reject').call([1, 2, 3], it => it % 2), [2]);
    deepEqual(load(NS, 'array/virtual/unique-by').call([1, 2, 3, 2, 1]), [1, 2, 3]);
    deepEqual((await load(NS, 'async-iterator/as-indexed-pairs')(load(NS, 'async-iterator/from')([42])).next()).value, [0, 42]);
    deepEqual((await load(NS, 'async-iterator/indexed')(load(NS, 'async-iterator/from')([42])).next()).value, [0, 42]);
    deepEqual([...load(NS, 'bigint/range')(1n, 3n)], [1n, 2n]);
    deepEqual([...load(NS, 'bigint').range(1n, 3n)], [1n, 2n]);
    load(NS, 'data-view/get-uint8-clamped');
    load(NS, 'data-view/set-uint8-clamped');
    const keyObject = {};
    const compositeKey = load(NS, 'composite-key');
    const key = compositeKey(keyObject, 1);
    ok(typeof key === 'object');
    ok(compositeKey(keyObject, 1) === key);
    ok(compositeKey(keyObject, 2) !== key);
    const compositeSymbol = load(NS, 'composite-symbol');
    const symbol = compositeSymbol(keyObject, 1);
    ok(typeof symbol === 'symbol');
    ok(compositeSymbol(keyObject, 1) === symbol);
    ok(compositeSymbol(keyObject, 2) !== symbol);
    ok(load(NS, 'function/demethodize')([].slice)([1, 2, 3], 1)[0] === 2);
    ok(load(NS, 'function/virtual/demethodize').call([].slice)([1, 2, 3], 1)[0] === 2);
    ok(!load(NS, 'function/is-callable')(class { /* empty */ }));
    ok(!load(NS, 'function/is-constructor')(it => it));
    ok(load(NS, 'function/un-this')([].slice)([1, 2, 3], 1)[0] === 2);
    ok(load(NS, 'function/virtual/un-this').call([].slice)([1, 2, 3], 1)[0] === 2);
    deepEqual([...load(NS, 'iterator/as-indexed-pairs')([42].values())], [[0, 42]]);
    deepEqual([...load(NS, 'iterator/indexed')([42].values())], [[0, 42]]);
    ok(load(NS, 'iterator/range')(1, 2).next().value === 1);
    deepEqual([...load(NS, 'iterator/sliding')([1, 2].values(), 3)], [[1, 2]]);
    ok(load(NS, 'map/delete-all')(new Map(), 1, 2) === false);
    ok(load(NS, 'map/emplace')(new Map([[1, 2]]), 1, { update: it => it ** 2 }) === 4);
    ok(load(NS, 'map/every')(new Map([[1, 2], [2, 3], [3, 4]]), it => it % 2) === false);
    ok(load(NS, 'map/filter')(new Map([[1, 2], [2, 3], [3, 4]]), it => it % 2).size === 1);
    ok(load(NS, 'map/find')(new Map([[1, 2], [2, 3], [3, 4]]), it => it % 2) === 3);
    ok(load(NS, 'map/find-key')(new Map([[1, 2], [2, 3], [3, 4]]), it => it % 2) === 2);
    ok(load(NS, 'map/from')([[1, 2], [3, 4]]) instanceof Map);
    ok(load(NS, 'map/includes')(new Map([[1, 2]]), 2) === true);
    ok(load(NS, 'map/key-by')([], it => it) instanceof Map);
    ok(load(NS, 'map/key-of')(new Map([[1, 2]]), 2) === 1);
    ok(load(NS, 'map/map-keys')(new Map([[1, 2], [2, 3], [3, 4]]), it => it).size === 3);
    ok(load(NS, 'map/map-values')(new Map([[1, 2], [2, 3], [3, 4]]), it => it).size === 3);
    ok(load(NS, 'map/merge')(new Map([[1, 2], [2, 3]]), [[2, 4], [4, 5]]).size === 3);
    ok(load(NS, 'map/update-or-insert')(new Map([[1, 2]]), 1, it => it ** 2, () => 42) === 4);
    ok(load(NS, 'map/upsert')(new Map([[1, 2]]), 1, it => it ** 2, () => 42) === 4);
    ok(load(NS, 'math/clamp')(6, 2, 4) === 4);
    ok(load(NS, 'math/deg-per-rad') === Math.PI / 180);
    ok(load(NS, 'math/degrees')(Math.PI) === 180);
    ok(load(NS, 'math/fscale')(3, 1, 2, 1, 2) === 3);
    ok(load(NS, 'math/iaddh')(3, 2, 0xFFFFFFFF, 4) === 7);
    ok(load(NS, 'math/isubh')(3, 4, 0xFFFFFFFF, 2) === 1);
    ok(load(NS, 'math/imulh')(0xFFFFFFFF, 7) === -1);
    ok(load(NS, 'math/rad-per-deg') === 180 / Math.PI);
    ok(load(NS, 'math/radians')(180) === Math.PI);
    ok(load(NS, 'math/scale')(3, 1, 2, 1, 2) === 3);
    const seededPRNG = load(NS, 'math/seeded-prng');
    const firstPRNG = seededPRNG({ seed: 42 });
    const secondPRNG = seededPRNG({ seed: 42 });
    const firstValue = firstPRNG.next().value;
    const secondValue = firstPRNG.next().value;
    ok(firstValue >= 0);
    ok(firstValue < 1);
    ok(secondValue >= 0);
    ok(secondValue < 1);
    ok(firstValue !== secondValue);
    deepEqual([firstValue, secondValue], [secondPRNG.next().value, secondPRNG.next().value]);
    ok(load(NS, 'math/signbit')(-2) === true);
    ok(load(NS, 'math/umulh')(0xFFFFFFFF, 7) === 6);
    ok(load(NS, 'map/of')([1, 2], [3, 4]) instanceof Map);
    ok(load(NS, 'map/reduce')(new Map([[1, 2], [2, 3], [3, 4]]), (a, b) => a + b) === 9);
    ok(load(NS, 'map/some')(new Map([[1, 2], [2, 3], [3, 4]]), it => it % 2) === true);
    ok(load(NS, 'map/update')(new Map([[1, 2]]), 1, it => it * 2).get(1) === 4);
    ok(load(NS, 'number/clamp')(6, 2, 4) === 4);
    ok(load(NS, 'number/virtual/clamp').call(6, 2, 4) === 4);
    ok(load(NS, 'number/from-string')('12', 3) === 5);
    ok(load(NS, 'number/range')(1, 2).next().value === 1);
    deepEqual([...load(NS, 'object/iterate-entries')({ a: 1, b: 2 })], [['a', 1], ['b', 2]]);
    deepEqual([...load(NS, 'object/iterate-keys')({ a: 1, b: 2 })], ['a', 'b']);
    deepEqual([...load(NS, 'object/iterate-values')({ a: 1, b: 2 })], [1, 2]);
    const Observable = load(NS, 'observable');
    const observableValues = [];
    Observable.from([1, 2]).subscribe(value => observableValues.push(value));
    deepEqual(observableValues, [1, 2]);
    function metadataTarget() { /* empty */ }
    const metadataChild = Object.create(metadataTarget);
    ok(load(NS, 'reflect/define-metadata')('key', 42, metadataTarget) === undefined);
    const deleteMetadata = load(NS, 'reflect/delete-metadata');
    ok(load(NS, 'reflect/get-metadata')('key', metadataChild) === 42);
    deepEqual(load(NS, 'reflect/get-metadata-keys')(metadataChild), ['key']);
    ok(load(NS, 'reflect/get-own-metadata')('key', metadataTarget) === 42);
    ok(load(NS, 'reflect/get-own-metadata')('key', metadataChild) === undefined);
    deepEqual(load(NS, 'reflect/get-own-metadata-keys')(metadataTarget), ['key']);
    deepEqual(load(NS, 'reflect/get-own-metadata-keys')(metadataChild), []);
    ok(load(NS, 'reflect/has-metadata')('key', metadataChild) === true);
    ok(load(NS, 'reflect/has-own-metadata')('key', metadataChild) === false);
    load(NS, 'reflect/metadata')('decorated', 7)(metadataTarget);
    ok(load(NS, 'reflect/get-own-metadata')('decorated', metadataTarget) === 7);
    ok(deleteMetadata('key', metadataTarget) === true);
    ok(load(NS, 'reflect/has-metadata')('key', metadataChild) === false);
    ok(load(NS, 'set/add-all')(new Set([1, 2, 3]), 4, 5).size === 5);
    ok(load(NS, 'set/delete-all')(new Set([1, 2, 3]), 4, 5) === false);
    ok(load(NS, 'set/every')(new Set([1, 2, 3]), it => typeof it == 'number'));
    ok(load(NS, 'set/filter')(new Set([1, 2, 3]), it => it % 2).size === 2);
    ok(load(NS, 'set/find')(new Set([2, 3, 4]), it => it % 2) === 3);
    ok(load(NS, 'set/from')([1, 2, 3, 2, 1]) instanceof Set);
    ok(load(NS, 'set/join')(new Set([1, 2, 3])) === '1,2,3');
    ok(load(NS, 'set/map')(new Set([1, 2, 3]), it => it % 2).size === 2);
    ok(load(NS, 'set/of')(1, 2, 3, 2, 1) instanceof Set);
    ok(load(NS, 'set/reduce')(new Set([1, 2, 3]), (it, v) => it + v) === 6);
    ok(load(NS, 'set/some')(new Set([1, 2, 3]), it => typeof it == 'number'));
    ok(load(NS, 'string/cooked')`a${ 1 }b` === 'a1b');
    ok(load(NS, 'string/dedent')`
      a${ 1 }b
    ` === 'a1b');
    deepEqual([...load(NS, 'string/code-points')('a')], [{ codePoint: 97, position: 0 }]);
    deepEqual([...load(NS, 'string/virtual/code-points').call('a')], [{ codePoint: 97, position: 0 }]);
    ok(typeof load(NS, 'symbol/custom-matcher') === 'symbol');
    ok(load(NS, 'symbol/custom-matcher') === load(NS, 'symbol').customMatcher);
    ok(load(NS, 'symbol/is-registered-symbol')(1) === false);
    ok(load(NS, 'symbol/is-well-known-symbol')(1) === false);
    ok(load(NS, 'symbol/is-registered')(1) === false);
    ok(load(NS, 'symbol/is-well-known')(1) === false);
    ok(typeof load(NS, 'symbol/matcher') === 'symbol');
    ok(load(NS, 'symbol/matcher') === load(NS, 'symbol').matcher);
    ok(typeof load(NS, 'symbol/metadata-key') === 'symbol');
    ok(load(NS, 'symbol/metadata-key') === load(NS, 'symbol').metadataKey);
    ok(typeof load(NS, 'symbol/observable') === 'symbol');
    ok(load(NS, 'symbol/observable') === load(NS, 'symbol').observable);
    ok(typeof load(NS, 'symbol/pattern-match') === 'symbol');
    ok(load(NS, 'symbol/pattern-match') === load(NS, 'symbol').patternMatch);
    ok(typeof load(NS, 'symbol/replace-all') === 'symbol');
    ok(load(NS, 'symbol/replace-all') === load(NS, 'symbol').replaceAll);
    ok(load(NS, 'weak-map/delete-all')(new WeakMap(), [], {}) === false);
    ok(load(NS, 'weak-map/emplace')(new WeakMap(), {}, { insert: () => ({ a: 42 }) }).a === 42);
    ok(load(NS, 'weak-map/upsert')(new WeakMap(), {}, null, () => 42) === 42);
    ok(load(NS, 'weak-map/from')([[{}, 1], [[], 2]]) instanceof WeakMap);
    ok(load(NS, 'weak-map/of')([{}, 1], [[], 2]) instanceof WeakMap);
    ok(load(NS, 'weak-set/add-all')(new WeakSet(), [], {}) instanceof WeakSet);
    ok(load(NS, 'weak-set/delete-all')(new WeakSet(), [], {}) === false);
    ok(load(NS, 'weak-set/from')([{}, []]) instanceof WeakSet);
    ok(load(NS, 'weak-set/of')({}, []) instanceof WeakSet);

    const instanceClamp = load(NS, 'instance/clamp');
    ok(typeof instanceClamp == 'function');
    ok(instanceClamp({}) === undefined);
    ok(typeof instanceClamp(6) == 'function');
    ok(instanceClamp(6).call(6, 2, 4) === 4);

    const instanceCodePoints = load(NS, 'instance/code-points');
    ok(typeof instanceCodePoints == 'function');
    ok(instanceCodePoints({}) === undefined);
    ok(typeof instanceCodePoints('') == 'function');
    ok(instanceCodePoints('').call('abc').next().value.codePoint === 97);

    const instanceDemethodize = load(NS, 'instance/demethodize');
    ok(typeof instanceDemethodize == 'function');
    ok(instanceDemethodize({}) === undefined);
    ok(typeof instanceDemethodize([].slice) == 'function');
    ok(instanceDemethodize([].slice).call([].slice)([1, 2, 3], 1)[0] === 2);

    const instanceFilterOut = load(NS, 'instance/filter-out');
    ok(typeof instanceFilterOut == 'function');
    ok(instanceFilterOut({}) === undefined);
    ok(typeof instanceFilterOut([]) == 'function');
    ok(instanceFilterOut([]).call([1, 2, 3], it => it % 2).length === 1);

    const instanceFilterReject = load(NS, 'instance/filter-reject');
    ok(typeof instanceFilterReject == 'function');
    ok(instanceFilterReject({}) === undefined);
    ok(typeof instanceFilterReject([]) == 'function');
    ok(instanceFilterReject([]).call([1, 2, 3], it => it % 2).length === 1);

    const instanceUniqueBy = load(NS, 'instance/unique-by');
    ok(typeof instanceUniqueBy == 'function');
    ok(instanceUniqueBy({}) === undefined);
    ok(typeof instanceUniqueBy([]) == 'function');
    ok(instanceUniqueBy([]).call([1, 2, 3, 2, 1]).length === 3);

    const instanceUnThis = load(NS, 'instance/un-this');
    ok(typeof instanceUnThis == 'function');
    ok(instanceUnThis({}) === undefined);
    ok(typeof instanceUnThis([].slice) == 'function');
    ok(instanceUnThis([].slice).call([].slice)([1, 2, 3], 1)[0] === 2);
  }

  load('proposals/accessible-object-hasownproperty');
  load('proposals/array-filtering');
  load('proposals/array-filtering-stage-1');
  load('proposals/array-find-from-last');
  load('proposals/array-flat-map');
  load('proposals/array-from-async');
  load('proposals/array-from-async-stage-2');
  load('proposals/array-grouping');
  load('proposals/array-grouping-stage-3');
  load('proposals/array-grouping-stage-3-2');
  load('proposals/array-grouping-v2');
  load('proposals/array-includes');
  load('proposals/array-is-template-object');
  load('proposals/array-last');
  load('proposals/array-unique');
  load('proposals/array-buffer-base64');
  load('proposals/array-buffer-transfer');
  load('proposals/async-explicit-resource-management');
  load('proposals/async-iteration');
  load('proposals/async-iterator-helpers');
  load('proposals/await-dictionary');
  load('proposals/change-array-by-copy');
  load('proposals/change-array-by-copy-stage-4');
  load('proposals/collection-methods');
  load('proposals/collection-of-from');
  load('proposals/data-view-get-set-uint8-clamped');
  load('proposals/decorator-metadata');
  load('proposals/decorator-metadata-v2');
  load('proposals/decorators');
  load('proposals/efficient-64-bit-arithmetic');
  load('proposals/error-cause');
  load('proposals/explicit-resource-management');
  load('proposals/extractors');
  load('proposals/float16');
  load('proposals/function-demethodize');
  load('proposals/function-is-callable-is-constructor');
  load('proposals/function-un-this');
  load('proposals/global-this');
  load('proposals/is-error');
  load('proposals/iterator-helpers');
  load('proposals/iterator-helpers-stage-3');
  load('proposals/iterator-helpers-stage-3-2');
  load('proposals/iterator-range');
  load('proposals/iterator-sequencing');
  load('proposals/iterator-chunking');
  load('proposals/iterator-chunking-v2');
  load('proposals/iterator-includes');
  load('proposals/iterator-join');
  load('proposals/joint-iteration');
  load('proposals/json-parse-with-source');
  load('proposals/keys-composition');
  load('proposals/map-update-or-insert');
  load('proposals/map-upsert');
  load('proposals/map-upsert-stage-2');
  load('proposals/map-upsert-v4');
  load('proposals/math-clamp');
  load('proposals/math-clamp-v2');
  load('proposals/math-extensions');
  load('proposals/math-signbit');
  load('proposals/math-sum');
  load('proposals/number-from-string');
  load('proposals/number-range');
  load('proposals/object-from-entries');
  load('proposals/object-iteration');
  load('proposals/object-getownpropertydescriptors');
  load('proposals/object-values-entries');
  load('proposals/observable');
  load('proposals/pattern-matching');
  load('proposals/pattern-matching-v2');
  load('proposals/promise-all-settled');
  load('proposals/promise-any');
  load('proposals/promise-finally');
  load('proposals/promise-try');
  load('proposals/promise-with-resolvers');
  load('proposals/reflect-metadata');
  load('proposals/regexp-dotall-flag');
  load('proposals/regexp-escaping');
  load('proposals/regexp-named-groups');
  load('proposals/relative-indexing-method');
  load('proposals/seeded-random');
  load('proposals/set-methods');
  load('proposals/set-methods-v2');
  load('proposals/string-at');
  load('proposals/string-cooked');
  load('proposals/string-code-points');
  load('proposals/string-dedent');
  load('proposals/string-left-right-trim');
  load('proposals/string-match-all');
  load('proposals/string-padding');
  load('proposals/string-replace-all');
  load('proposals/string-replace-all-stage-4');
  load('proposals/symbol-description');
  load('proposals/symbol-predicates');
  load('proposals/symbol-predicates-v2');
  load('proposals/url');
  load('proposals/using-statement');
  load('proposals/well-formed-stringify');
  load('proposals/well-formed-unicode-strings');
  load('proposals');

  ok(new (load('stage/4').Map)([[1, 2]]).get(1) === 2);
  ok(new (load('stage/3').Map)([[1, 2]]).get(1) === 2);
  ok(new (load('stage/2.7').Map)([[1, 2]]).get(1) === 2);
  ok(new (load('stage/2').Map)([[1, 2]]).get(1) === 2);
  ok(new (load('stage/1').Map)([[1, 2]]).get(1) === 2);
  ok(new (load('stage/0').Map)([[1, 2]]).get(1) === 2);
  ok(new (load('stage/pre').Map)([[1, 2]]).get(1) === 2);
  ok(new (load('stage').Map)([[1, 2]]).get(1) === 2);

  ok(new (load('web/dom-exception'))('message', 'SyntaxError').name === 'SyntaxError');
  ok(load('web/dom-collections') === load('stage/0'));
  ok(load('web/immediate').setImmediate === load('stable/set-immediate'));
  let webMicrotaskCalled = false;
  load('web/queue-microtask')(() => { webMicrotaskCalled = true; });
  await Promise.resolve();
  ok(webMicrotaskCalled);
  ok(load('web/structured-clone')(42) === 42);
  ok(load('web/timers').setTimeout === load('stable/set-timeout'));
  ok(new (load('web/url'))('/b', 'https://example.com/a').href === 'https://example.com/b');
  ok(new (load('web/url-search-params'))('a=1&b=2').get('b') === '2');
  ok(load('web').URL === load('stable/url'));

  for (const key in entries) {
    if (key.startsWith('core-js/modules/')) {
      load('modules', key.slice(16));
    } else if (key.includes('/instance/')) {
      const path = key.replace('core-js', PATH);
      const helper = require(path);
      ok(typeof helper == 'function', path);
      for (const receiver of [null, undefined]) {
        throws(() => helper(receiver), TypeError, `${ path }(${ receiver })`);
      }
    }
  }

  ok(new (load().Map)([[1, 2]]).get(1) === 2);
}

for (const NS of ['es', 'stable', 'actual', 'full', 'features']) {
  deepEqual(load(NS, 'string/match')('aba', /a/g), ['a', 'a']);
  deepEqual(Array.from(load(NS, 'string/match-all')('a1b2', /\d/g), it => it[0]), ['1', '2']);
  ok(load(NS, 'string/replace')('aba', /a/g, 'c') === 'cbc');
  ok(load(NS, 'string/search')('abc', /b/) === 1);
  ok(load(NS, 'string/split')('a s d', ' ').length === 3);
  const ArrayBuffer = load(NS, 'array-buffer');
  const buffer = new ArrayBuffer(4);
  ok(buffer.byteLength === 4);
  ok(Object.prototype.toString.call(buffer) === '[object ArrayBuffer]');
  ok(load(NS, 'array-buffer/constructor') === ArrayBuffer);
  ok(load(NS, 'array-buffer/is-view')(new Uint8Array(1)) === true);
  ok(load(NS, 'array-buffer/is-view')(buffer) === false);
  load(NS, 'array-buffer/slice');
  load(NS, 'array-buffer/detached');
  load(NS, 'array-buffer/transfer');
  load(NS, 'array-buffer/transfer-to-fixed-length');
  const view = new (load(NS, 'data-view'))(buffer);
  view.setUint8(0, 42);
  ok(view.getUint8(0) === 42);
  ok(view.buffer === buffer);
  load(NS, 'data-view/get-float16');
  load(NS, 'data-view/set-float16');
  const int8Array = new (load(NS, 'typed-array/int8-array'))([1, 2]);
  ok(Object.prototype.toString.call(int8Array) === '[object Int8Array]');
  deepEqual(Array.from(int8Array), [1, 2]);
  const uint8Array = new (load(NS, 'typed-array/uint8-array'))([1, 2]);
  ok(Object.prototype.toString.call(uint8Array) === '[object Uint8Array]');
  deepEqual(Array.from(uint8Array), [1, 2]);
  const uint8ClampedArray = new (load(NS, 'typed-array/uint8-clamped-array'))([1, 2]);
  ok(Object.prototype.toString.call(uint8ClampedArray) === '[object Uint8ClampedArray]');
  deepEqual(Array.from(uint8ClampedArray), [1, 2]);
  const int16Array = new (load(NS, 'typed-array/int16-array'))([1, 2]);
  ok(Object.prototype.toString.call(int16Array) === '[object Int16Array]');
  deepEqual(Array.from(int16Array), [1, 2]);
  const uint16Array = new (load(NS, 'typed-array/uint16-array'))([1, 2]);
  ok(Object.prototype.toString.call(uint16Array) === '[object Uint16Array]');
  deepEqual(Array.from(uint16Array), [1, 2]);
  const int32Array = new (load(NS, 'typed-array/int32-array'))([1, 2]);
  ok(Object.prototype.toString.call(int32Array) === '[object Int32Array]');
  deepEqual(Array.from(int32Array), [1, 2]);
  const uint32Array = new (load(NS, 'typed-array/uint32-array'))([1, 2]);
  ok(Object.prototype.toString.call(uint32Array) === '[object Uint32Array]');
  deepEqual(Array.from(uint32Array), [1, 2]);
  const float32Array = new (load(NS, 'typed-array/float32-array'))([1, 2]);
  ok(Object.prototype.toString.call(float32Array) === '[object Float32Array]');
  deepEqual(Array.from(float32Array), [1, 2]);
  const float64Array = new (load(NS, 'typed-array/float64-array'))([1, 2]);
  ok(Object.prototype.toString.call(float64Array) === '[object Float64Array]');
  deepEqual(Array.from(float64Array), [1, 2]);
  load(NS, 'typed-array/at');
  load(NS, 'typed-array/copy-within');
  load(NS, 'typed-array/entries');
  load(NS, 'typed-array/every');
  load(NS, 'typed-array/fill');
  load(NS, 'typed-array/filter');
  load(NS, 'typed-array/find');
  load(NS, 'typed-array/find-index');
  load(NS, 'typed-array/find-last');
  load(NS, 'typed-array/find-last-index');
  load(NS, 'typed-array/for-each');
  load(NS, 'typed-array/from');
  load(NS, 'typed-array/from-base64');
  load(NS, 'typed-array/from-hex');
  load(NS, 'typed-array/includes');
  load(NS, 'typed-array/index-of');
  load(NS, 'typed-array/iterator');
  load(NS, 'typed-array/join');
  load(NS, 'typed-array/keys');
  load(NS, 'typed-array/last-index-of');
  load(NS, 'typed-array/map');
  load(NS, 'typed-array/of');
  load(NS, 'typed-array/reduce');
  load(NS, 'typed-array/reduce-right');
  load(NS, 'typed-array/reverse');
  load(NS, 'typed-array/set');
  load(NS, 'typed-array/set-from-base64');
  load(NS, 'typed-array/set-from-hex');
  load(NS, 'typed-array/slice');
  load(NS, 'typed-array/some');
  load(NS, 'typed-array/sort');
  load(NS, 'typed-array/subarray');
  load(NS, 'typed-array/to-base64');
  load(NS, 'typed-array/to-hex');
  load(NS, 'typed-array/to-locale-string');
  load(NS, 'typed-array/to-reversed');
  load(NS, 'typed-array/to-sorted');
  load(NS, 'typed-array/to-string');
  load(NS, 'typed-array/values');
  load(NS, 'typed-array/with');
  load(NS, 'typed-array/methods');
  ok(load(NS, 'typed-array').Uint32Array === load(NS, 'typed-array/uint32-array'));
}

for (const NS of ['actual', 'full', 'features']) {
  load(NS, 'typed-array/to-spliced');
}

for (const NS of ['full', 'features']) {
  load(NS, 'typed-array/from-async');
  load(NS, 'typed-array/filter-out');
  load(NS, 'typed-array/filter-reject');
  load(NS, 'typed-array/group-by');
  load(NS, 'typed-array/unique-by');
}

// A conforming implementation also passes the compatibility probes after the global entries install it.
await import('../compat/tests.js');
ok(globalThis.tests['es.array.splice'].every(test => test()));
ok(globalThis.tests['es.array.to-spliced']());

echo(chalk.green(`tested ${ chalk.cyan(tested.size) } commonjs entry points`));

if (expected.size) {
  echo(chalk.red('not tested entries:'));
  expected.forEach(it => echo(chalk.cyan(it)));
}
