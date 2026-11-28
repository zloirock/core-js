/* eslint-disable import/no-dynamic-require, node/global-require -- required */
import { deepEqual, ok, throws } from 'node:assert/strict';
import { withTemporaryProperty } from '../helpers/restore-property.cjs';

const entries = await fs.readJson('packages/core-js-compat/entries.json');
const expected = new Set(Object.keys(entries));
// captured before `load` starts draining `expected`
const nullishRejectingEntries = [...expected].filter(it => it.includes('/instance/'));
const tested = new Set();
let PATH;

function load(...components) {
  const path = [PATH, ...components].join('/');
  tested.add(path);
  expected.delete(components.join('/'));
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
    const probe = require(`${ PATH }/internals/array-splice-test-object`)(splice, 1);
    for (const index of [0, Number.MAX_SAFE_INTEGER - 3]) throws(() => Reflect.get(probe, index));
    deepEqual(load('es', 'array/splice')([1], 0, 1), [1]);
    deepEqual(load('es', 'array/to-spliced')([1], 0), []);
    ok(largeCalls === 0);
  } finally {
    if (Array.prototype.splice === spliceShim) Array.prototype.splice = splice;
    if (Array.prototype.toSpliced === toSplicedShim) Array.prototype.toSpliced = toSpliced;
  }
  /* eslint-enable no-extend-native -- end of the preinstalled shim fixture */
}

// Native statics keep their descriptors on either side of the namespace import.
const reflectProperties = Object.getOwnPropertyDescriptors(Reflect);
reflectProperties.has.configurable = false;
reflectProperties.getPrototypeOf.configurable = false;
reflectProperties.defineProperty.configurable = false;
reflectProperties.defineProperty.value = Object.defineProperty;
delete reflectProperties.ownKeys;
withTemporaryProperty(globalThis, 'Reflect', Object.create(null, reflectProperties), () => {
  require('@core-js/pure/es/reflect/has');
  const ownKeys = require('@core-js/pure/es/reflect/own-keys');
  const namespace = require('@core-js/pure/es/reflect/namespace');
  deepEqual(Object.getOwnPropertyNames(namespace), [...Object.getOwnPropertyNames(Reflect), 'ownKeys']);
  ok(namespace.ownKeys === ownKeys);
  deepEqual(Object.getOwnPropertyDescriptor(namespace, 'has'), reflectProperties.has);
  deepEqual(Object.getOwnPropertyDescriptor(namespace, 'getPrototypeOf'), reflectProperties.getPrototypeOf);
  Object.defineProperty(namespace, 'prototype', { configurable: true, get() { throw new Error('static export read Reflect.prototype'); } });
  try {
    require('@core-js/pure/es/reflect/get-prototype-of');
  } finally {
    delete namespace.prototype;
  }
  deepEqual(Object.getOwnPropertyDescriptor(namespace, 'getPrototypeOf'), reflectProperties.getPrototypeOf);
  const defineProperty = require('@core-js/pure/es/reflect/define-property');
  ok(defineProperty(Object.freeze({}), 'x', { value: 1 }) === false);
  deepEqual(Object.getOwnPropertyDescriptor(namespace, 'defineProperty'), { ...reflectProperties.defineProperty, value: defineProperty });
});

for (PATH of ['@core-js/pure', 'core-js']) {
  checkSpliceEntries();
  for (const NS of ['es', 'stable', 'actual', 'full']) {
    let O;
    // Load these statics before another entry can initialize their constructors.
    const maxSafeInteger = load(NS, 'number/max-safe-integer');
    const dispose = load(NS, 'symbol/dispose');
    const nativeIsFinite = Object.getOwnPropertyDescriptor(Number, 'isFinite');
    try {
      Object.defineProperty(Number, 'isFinite', { writable: false });
      ok(load(NS, 'number/is-finite')(42.5));
      deepEqual(Object.getOwnPropertyDescriptor(load(NS, 'number/constructor'), 'isFinite'), { ...nativeIsFinite, writable: false });
    } finally {
      Object.defineProperty(Number, 'isFinite', nativeIsFinite);
    }
    ok(load(NS, 'global-this').Math === Math);
    ok(new (load(NS, 'aggregate-error/constructor'))([42]).errors[0] === 42);
    ok(load(NS, 'aggregate-error/is-error')(new Error()));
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
    ok(load(NS, 'object/prototype/to-string').call([]) === '[object Array]');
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
    ok(typeof load(NS, 'object/prototype/define-getter') == 'function');
    ok(typeof load(NS, 'object/prototype/define-setter') == 'function');
    ok(typeof load(NS, 'object/prototype/lookup-getter') == 'function');
    ok(typeof load(NS, 'object/prototype/lookup-setter') == 'function');
    deepEqual(load(NS, 'object').values({ a: 1 }), [1]);
    // eslint-disable-next-line prefer-arrow-callback -- required
    ok(load(NS, 'function/name')(function test() { /* empty */ }) === 'test');
    // eslint-disable-next-line prefer-arrow-callback -- required
    ok(load(NS, 'function/instance/name')(function test() { /* empty */ }) === 'test');
    ok(load(NS, 'function/instance/name')({ name: 'foo' }) === 'foo');
    const functionNamespace = load(NS, 'function');
    if (PATH === 'core-js') ok(functionNamespace === Function);
    deepEqual(load(NS, 'array/from')('qwe'), ['q', 'w', 'e']);
    deepEqual(await load(NS, 'array/from-async')([1, 2], async it => it + 1), [2, 3]);
    deepEqual(load(NS, 'array/of')('q', 'w', 'e'), ['q', 'w', 'e']);
    ok(load(NS, 'array/at')([1, 2, 3], -2) === 2);
    ok(load(NS, 'array/join')('qwe', 1) === 'q1w1e');
    ok(load(NS, 'array/slice')('qwe', 1)[1] === 'e');
    ok(load(NS, 'array/sort')([1, 3, 2])[1] === 2);
    deepEqual(load(NS, 'array/map')([1, 2, 3], it => it * 2), [2, 4, 6]);
    deepEqual(load(NS, 'array/filter')([1, 2, 3], it => it % 2), [1, 3]);
    deepEqual(load(NS, 'array/flat')([1, [2, [3]]]), [1, 2, [3]]);
    deepEqual(load(NS, 'array/flat-map')([1, 2], it => [it, it + 1]), [1, 2, 2, 3]);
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
    ok(load(NS, 'array/prototype/at').call([1, 2, 3], -2) === 2);
    ok(load(NS, 'array/prototype/join').call('qwe', 1) === 'q1w1e');
    ok(load(NS, 'array/prototype/slice').call('qwe', 1)[1] === 'e');
    ok(load(NS, 'array/prototype/splice').call([1, 2, 3], 1, 2)[0] === 2);
    ok(load(NS, 'array/prototype/sort').call([1, 3, 2])[1] === 2);
    deepEqual(load(NS, 'array/prototype/map').call([1, 2, 3], it => it * 2), [2, 4, 6]);
    deepEqual(load(NS, 'array/prototype/filter').call([1, 2, 3], it => it % 2), [1, 3]);
    deepEqual(load(NS, 'array/prototype/flat').call([1, [2, [3]]]), [1, 2, [3]]);
    deepEqual(load(NS, 'array/prototype/flat-map').call([1, 2], it => [it, it + 1]), [1, 2, 2, 3]);
    O = [1];
    ok(load(NS, 'array/prototype/push').call(O, 2, 3) === 3);
    deepEqual(O, [1, 2, 3]);
    ok(load(NS, 'array/prototype/reduce').call([1, 2, 3], (memo, it) => memo * 10 + it, 0) === 123);
    ok(load(NS, 'array/prototype/reduce-right').call([1, 2, 3], (memo, it) => memo * 10 + it, 0) === 321);
    O = [1, 3, 2];
    ok(load(NS, 'array/prototype/reverse').call(O) === O);
    deepEqual(O, [2, 3, 1]);
    ok(load(NS, 'array/prototype/index-of').call([1, 2, 1], 1) === 0);
    ok(load(NS, 'array/prototype/last-index-of').call([1, 2, 1], 1) === 2);
    O = [1];
    ok(load(NS, 'array/prototype/unshift').call(O, 2, 3) === 3);
    deepEqual(O, [2, 3, 1]);
    ok(load(NS, 'array/prototype/concat').call([1, 2, 3], [4, 5, 6]).length === 6);
    ok(load(NS, 'array/prototype/copy-within').call([1, 2, 3, 4, 5], 0, 3)[0] === 4);
    deepEqual([...load(NS, 'array/prototype/entries').call([42])], [[0, 42]]);
    ok(load(NS, 'array/prototype/fill').call(Array(5), 2)[0] === 2);
    ok(load(NS, 'array/prototype/find').call([2, 3, 4], it => it % 2) === 3);
    ok(load(NS, 'array/prototype/find-index').call([2, 3, 4], it => it % 2) === 1);
    ok(load(NS, 'array/prototype/find-last').call([1, 2, 3], it => it % 2) === 3);
    ok(load(NS, 'array/prototype/find-last-index').call([1, 2, 3], it => it % 2) === 2);
    deepEqual([...load(NS, 'array/prototype/keys').call([42])], [0]);
    deepEqual([...load(NS, 'array/prototype/values').call([42])], [42]);
    ok(load(NS, 'array/prototype/includes').call([1, 2, 3], 2));
    deepEqual([...load(NS, 'array/prototype/iterator').call([42])], [42]);
    deepEqual(load(NS, 'array/prototype/with').call([1, 2, 3], 1, 4), [1, 4, 3]);
    ok(load(NS, 'array/prototype/to-reversed').call([1, 2, 3])[0] === 3);
    ok(load(NS, 'array/prototype/to-sorted').call([3, 2, 1])[0] === 1);
    ok(load(NS, 'array/prototype/to-spliced').call([3, 2, 1], 1, 1, 4, 5).length === 4);
    deepEqual(load(NS, 'array').from('ab'), ['a', 'b']);
    ok(load(NS, 'array/splice')([1, 2, 3], 1, 2)[0] === 2);
    ok(new (load(NS, 'error/constructor'))(1, { cause: 7 }).cause === 7);
    ok(load(NS, 'error/is-error')(new Error()));
    ok(new (load(NS, 'error'))(1, { cause: 7 }).cause === 7);
    ok(load(NS, 'error/constructor') === Error);
    ok(load(NS, 'error') === Error);
    ok(new (load(NS, 'eval-error/constructor'))(1, { cause: 7 }).cause === 7);
    ok(new (load(NS, 'eval-error'))(1, { cause: 7 }).cause === 7);
    ok(load(NS, 'eval-error/is-error')(new Error()));
    ok(load(NS, 'eval-error') === EvalError);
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
    ok(load(NS, 'math/trunc')(1.5) === 1);
    ok(load(NS, 'math').cbrt(8) === 2);
    ok(load(NS, 'number/constructor')('5') === 5);
    // eslint-disable-next-line math/prefer-number-epsilon -- test the value independently of the built-in
    ok(load(NS, 'number/epsilon') === 2 ** -52);
    ok(load(NS, 'number/is-integer')(42.5) === false);
    ok(load(NS, 'number/is-nan')(NaN));
    ok(load(NS, 'number/is-safe-integer')(42));
    // eslint-disable-next-line math/prefer-number-max-safe-integer -- test the value independently of the built-in
    ok(maxSafeInteger === 0x1FFFFFFFFFFFFF);
    // eslint-disable-next-line math/prefer-number-min-safe-integer, math/prefer-number-max-safe-integer -- test the value independently of the built-in
    ok(load(NS, 'number/min-safe-integer') === -0x1FFFFFFFFFFFFF);
    ok(load(NS, 'number/parse-float')('1.5') === 1.5);
    ok(load(NS, 'number/parse-int')('2.1') === 2);
    ok(load(NS, 'number/to-exponential')(1, 1) === '1.0e+0');
    ok(load(NS, 'number/to-fixed')(1, 1) === '1.0');
    ok(load(NS, 'number/to-precision')(1.234, 3) === '1.23');
    ok(load(NS, 'parse-float')('1.5') === 1.5);
    ok(load(NS, 'parse-int')('2.1') === 2);
    ok(load(NS, 'number/prototype/to-exponential').call(1, 1) === '1.0e+0');
    ok(load(NS, 'number/prototype/to-fixed').call(1, 1) === '1.0');
    ok(load(NS, 'number/prototype/to-precision').call(1.234, 3) === '1.23');
    ok(load(NS, 'number').isNaN(NaN) === true);
    deepEqual(Object.getOwnPropertyDescriptor(load(NS, 'number'), 'MAX_SAFE_INTEGER'), {
      value: maxSafeInteger, writable: false, enumerable: false, configurable: false,
    });
    ok(typeof load(NS, 'reflect/namespace') == 'object');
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
    ok(O instanceof Array);
    ok(load(NS, 'reflect').has({ a: 1 }, 'a') === true);
    ok(load(NS, 'string/from-code-point')(97) === 'a');
    ok(load(NS, 'string/raw')({ raw: 'test' }, 0, 1, 2) === 't0e1s2t');
    ok(load(NS, 'string/at')('a', 0) === 'a');
    load(NS, 'string/match');
    load(NS, 'string/replace');
    load(NS, 'string/search');
    load(NS, 'string/split');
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
    ok(load(NS, 'string/sup')('a') === '<sup>a</sup>');
    ok(load(NS, 'string/replace-all')('aba', 'a', 'c') === 'cbc');
    ok(load(NS, 'string/pad-start')('a', 3) === '  a');
    ok(load(NS, 'string/pad-end')('a', 3) === 'a  ');
    ok(load(NS, 'string/is-well-formed')('a'));
    ok(load(NS, 'string/to-well-formed')('a') === 'a');
    deepEqual([...load(NS, 'string/iterator')('qwe')], ['q', 'w', 'e']);
    ok(load(NS, 'string/prototype/at').call('a', 0) === 'a');
    ok(load(NS, 'string/prototype/code-point-at').call('a', 0) === 97);
    ok(load(NS, 'string/prototype/ends-with').call('qwe', 'we'));
    ok(load(NS, 'string/prototype/includes').call('qwe', 'w'));
    deepEqual(Array.from(load(NS, 'string/prototype/match-all').call('a1b2', /\d/g), it => it[0]), ['1', '2']);
    ok(load(NS, 'string/prototype/replace-all').call('aba', 'a', 'c') === 'cbc');
    ok(load(NS, 'string/prototype/repeat').call('q', 3) === 'qqq');
    ok(load(NS, 'string/prototype/starts-with').call('qwe', 'qw'));
    ok(load(NS, 'string/prototype/trim').call(' ab ') === 'ab');
    ok(load(NS, 'string/prototype/trim-start').call(' a ') === 'a ');
    ok(load(NS, 'string/prototype/trim-end').call(' a ') === ' a');
    ok(load(NS, 'string/prototype/trim-left').call(' a ') === 'a ');
    ok(load(NS, 'string/prototype/trim-right').call(' a ') === ' a');
    ok(load(NS, 'string/prototype/anchor').call('a', 'b') === '<a name="b">a</a>');
    ok(load(NS, 'string/prototype/big').call('a') === '<big>a</big>');
    ok(load(NS, 'string/prototype/blink').call('a') === '<blink>a</blink>');
    ok(load(NS, 'string/prototype/bold').call('a') === '<b>a</b>');
    ok(load(NS, 'string/prototype/fixed').call('a') === '<tt>a</tt>');
    ok(load(NS, 'string/prototype/fontcolor').call('a', 'b') === '<font color="b">a</font>');
    ok(load(NS, 'string/prototype/fontsize').call('a', 'b') === '<font size="b">a</font>');
    ok(load(NS, 'string/prototype/italics').call('a') === '<i>a</i>');
    ok(load(NS, 'string/prototype/link').call('a', 'b') === '<a href="b">a</a>');
    ok(load(NS, 'string/prototype/small').call('a') === '<small>a</small>');
    ok(load(NS, 'string/prototype/strike').call('a') === '<strike>a</strike>');
    ok(load(NS, 'string/prototype/sub').call('a') === '<sub>a</sub>');
    ok(load(NS, 'string/prototype/sup').call('a') === '<sup>a</sup>');
    ok(load(NS, 'string/prototype/pad-start').call('a', 3) === '  a');
    ok(load(NS, 'string/prototype/pad-end').call('a', 3) === 'a  ');
    ok(load(NS, 'string/prototype/is-well-formed').call('a'));
    ok(load(NS, 'string/prototype/to-well-formed').call('a') === 'a');
    deepEqual([...load(NS, 'string/prototype/iterator').call('qwe')], ['q', 'w', 'e']);
    ok(load(NS, 'string').raw({ raw: ['a', 'b'] }, 1) === 'a1b');
    ok(new (load(NS, 'range-error/constructor'))(1, { cause: 7 }).cause === 7);
    ok(new (load(NS, 'range-error'))(1, { cause: 7 }).cause === 7);
    ok(load(NS, 'range-error/is-error')(new Error()));
    ok(load(NS, 'range-error') === RangeError);
    ok(new (load(NS, 'reference-error/constructor'))(1, { cause: 7 }).cause === 7);
    ok(new (load(NS, 'reference-error'))(1, { cause: 7 }).cause === 7);
    ok(load(NS, 'reference-error/is-error')(new Error()));
    ok(load(NS, 'reference-error') === ReferenceError);
    load(NS, 'regexp/constructor');
    ok(load(NS, 'regexp/escape')('10$') === '\\x310\\$');
    load(NS, 'regexp/dot-all');
    load(NS, 'regexp/exec');
    ok(load(NS, 'regexp/flags')(/./g) === 'g');
    ok(load(NS, 'regexp/instance/flags')(/./g) === 'g');
    load(NS, 'regexp/match');
    load(NS, 'regexp/replace');
    load(NS, 'regexp/search');
    load(NS, 'regexp/split');
    load(NS, 'regexp/sticky');
    load(NS, 'regexp/test');
    load(NS, 'regexp/to-string');
    load(NS, 'regexp');
    ok(load(NS, 'json').stringify([1]) === '[1]');
    ok(load(NS, 'json/is-raw-json')({}) === false);
    ok(load(NS, 'json/parse')('[42]', (key, value, { source }) => typeof value == 'number' ? source + source : value)[0] === '4242');
    ok(load(NS, 'json/raw-json')(42).rawJSON === '42');
    ok(load(NS, 'json/stringify')([1]) === '[1]');
    ok(load(NS, 'date/to-json')(Infinity) === null);
    ok(load(NS, 'date/prototype/to-json').call(Infinity) === null);
    ok(load(NS, 'date'));
    ok(typeof load(NS, 'symbol/constructor') == 'function');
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
    ok(load(NS, 'symbol/instance/description')(Symbol('instance')) === 'instance');
    const symbol = load(NS, 'symbol')('entry');
    ok(typeof symbol === 'symbol');
    ok(symbol.description === 'entry');
    ok(Symbol.keyFor(symbol) === undefined);
    const Map = load(NS, 'map/constructor');
    ok(new Map([[1, 2], [3, 4]]).size === 2);
    const Set = load(NS, 'set/constructor');
    // eslint-disable-next-line unicorn/no-duplicate-set-values -- testing
    ok(new Set([1, 2, 3, 2, 1]).size === 3);
    const WeakMap = load(NS, 'weak-map/constructor');
    ok(new WeakMap([[O = {}, 42]]).get(O) === 42);
    const WeakSet = load(NS, 'weak-set/constructor');
    ok(new WeakSet([O = {}]).has(O));
    ok(load(NS, 'map/group-by')([], it => it) instanceof Map);
    ok(load(NS, 'map/get-or-insert')(new Map([[1, 2]]), 1, 3) === 2);
    ok(load(NS, 'map/get-or-insert-computed')(new Map([[1, 2]]), 1, key => key) === 2);
    ok(load(NS, 'map/prototype/get-or-insert').call(new Map([[1, 2]]), 1, 3) === 2);
    ok(load(NS, 'map/prototype/get-or-insert-computed').call(new Map([[1, 2]]), 1, key => key) === 2);
    ok(load(NS, 'set/difference')(new Set([1, 2, 3]), new Set([3, 4, 5])).size === 2);
    ok(load(NS, 'set/intersection')(new Set([1, 2, 3]), new Set([1, 3, 4])).size === 2);
    ok(load(NS, 'set/is-disjoint-from')(new Set([1, 2, 3]), new Set([4, 5, 6])));
    ok(load(NS, 'set/is-subset-of')(new Set([1, 2, 3]), new Set([1, 2, 3, 4])));
    ok(load(NS, 'set/is-superset-of')(new Set([1, 2, 3, 4]), new Set([1, 2, 3])));
    ok(load(NS, 'set/symmetric-difference')(new Set([1, 2, 3]), new Set([3, 4, 5])).size === 4);
    ok(load(NS, 'set/union')(new Set([1, 2, 3]), new Set([3, 4, 5])).size === 5);
    ok(load(NS, 'set/prototype/difference').call(new Set([1, 2, 3]), new Set([3, 4, 5])).size === 2);
    ok(load(NS, 'set/prototype/intersection').call(new Set([1, 2, 3]), new Set([1, 3, 4])).size === 2);
    ok(load(NS, 'set/prototype/is-disjoint-from').call(new Set([1, 2, 3]), new Set([4, 5, 6])));
    ok(load(NS, 'set/prototype/is-subset-of').call(new Set([1, 2, 3]), new Set([1, 2, 3, 4])));
    ok(load(NS, 'set/prototype/is-superset-of').call(new Set([1, 2, 3, 4]), new Set([1, 2, 3])));
    ok(load(NS, 'set/prototype/symmetric-difference').call(new Set([1, 2, 3]), new Set([3, 4, 5])).size === 4);
    ok(load(NS, 'set/prototype/union').call(new Set([1, 2, 3]), new Set([3, 4, 5])).size === 5);
    ok(load(NS, 'weak-map/get-or-insert')(new WeakMap([[{}, 2]]), {}, 3) === 3);
    ok(load(NS, 'weak-map/get-or-insert-computed')(new WeakMap([[{}, 2]]), {}, () => 3) === 3);
    ok(load(NS, 'weak-map/prototype/get-or-insert').call(new WeakMap([[{}, 2]]), {}, 3) === 3);
    ok(load(NS, 'weak-map/prototype/get-or-insert-computed').call(new WeakMap([[{}, 2]]), {}, () => 3) === 3);
    const Promise = load(NS, 'promise/constructor');
    ok(await new Promise(resolve => resolve(42)) === 42);
    ok(load(NS, 'promise/all')([1, 2, 3]) instanceof Promise);
    deepEqual(await load(NS, 'promise/all-settled')([1, load(NS, 'promise/reject')(2)]), [
      { status: 'fulfilled', value: 1 },
      { status: 'rejected', reason: 2 },
    ]);
    ok(await load(NS, 'promise/any')([load(NS, 'promise/reject')(1), 2]) === 2);
    ok(load(NS, 'promise/race')([1, 2, 3]) instanceof Promise);
    // eslint-disable-next-line unicorn/prefer-top-level-await, promise/prefer-await-to-callbacks, promise/prefer-await-to-then -- testing
    ok(load(NS, 'promise/reject')(42).then(null, error => error) instanceof Promise);
    ok(load(NS, 'promise/resolve')(42) instanceof Promise);
    ok(await load(NS, 'promise/try')(() => 42) === 42);
    const withResolvers = load(NS, 'promise/with-resolvers')();
    withResolvers.resolve(42);
    ok(await withResolvers.promise === 42);
    ok(load(NS, 'promise/catch')(new Promise(resolve => resolve), it => it) instanceof Promise);
    O = 0;
    ok(await load(NS, 'promise/finally')(load(NS, 'promise/resolve')(1), () => { O++; }) === 1);
    ok(O === 1);
    ok(load(NS, 'promise/prototype/catch').call(new Promise(resolve => resolve), it => it) instanceof Promise);
    ok(load(NS, 'promise/prototype/finally').call(new Promise(resolve => resolve), it => it) instanceof Promise);
    ok(load(NS, 'map') === Map);
    ok(load(NS, 'set') === Set);
    ok(load(NS, 'weak-map') === WeakMap);
    ok(load(NS, 'weak-set') === WeakSet);
    ok(load(NS, 'promise') === Promise);
    ok(load(NS, 'is-iterable')([]));
    ok(load(NS, 'get-iterator-method')([]).call([42]).next().value === 42);
    ok(load(NS, 'get-iterator')([42]).next().value === 42);
    if (PATH === '@core-js/pure' && NS === 'stable') {
      const pure = load('es');
      Object.defineProperty(pure, 'queueMicrotask', {
        configurable: true,
        get() { throw new Error('pure queueMicrotask getter called'); },
      });
      pure.self = { self: null };
      withTemporaryProperty(globalThis, 'self', undefined, () => {
        ok(load(NS, 'self') === globalThis);
        ok(globalThis.self === undefined);
      });
      withTemporaryProperty(DOMException, 'sham', true, () => {
        Object.defineProperty(DOMException, 'sham', { writable: false });
        load(NS, 'dom-exception/constructor');
        ok(!Object.getOwnPropertyDescriptor(DOMException, 'sham').writable);
      });
    }
    ok(new (load(NS).Map)([[1, 2]]).get(1) === 2);
    ok(typeof load(NS, 'iterator/constructor') == 'function');
    deepEqual([...load(NS, 'iterator/chunks')([1, 2, 3].values(), 2)], [[1, 2], [3]]);
    ok(load(NS, 'iterator/concat')([2]).next().value === 2);
    deepEqual([...load(NS, 'iterator/from')([1, 2])], [1, 2]);
    deepEqual([...load(NS, 'iterator/drop')([1, 2, 3].values(), 2)], [3]);
    ok(load(NS, 'iterator/every')([1, 2, 3].values(), it => it > 1) === false);
    deepEqual([...load(NS, 'iterator/filter')([1, 2, 3].values(), it => it > 1)], [2, 3]);
    ok(load(NS, 'iterator/find')([1, 2, 3].values(), it => it > 1) === 2);
    deepEqual([...load(NS, 'iterator/flat-map')([1, 2].values(), it => [it, it + 10])], [1, 11, 2, 12]);
    O = [];
    ok(load(NS, 'iterator/for-each')([1, 2].values(), it => O.push(it * 2)) === undefined);
    deepEqual(O, [2, 4]);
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
    ok(typeof load(NS, 'iterator/prototype/chunks') == 'function');
    ok(typeof load(NS, 'iterator/prototype/drop') == 'function');
    ok(typeof load(NS, 'iterator/prototype/every') == 'function');
    ok(typeof load(NS, 'iterator/prototype/filter') == 'function');
    ok(typeof load(NS, 'iterator/prototype/find') == 'function');
    ok(typeof load(NS, 'iterator/prototype/flat-map') == 'function');
    ok(typeof load(NS, 'iterator/prototype/for-each') == 'function');
    ok(typeof load(NS, 'iterator/prototype/includes') == 'function');
    ok(typeof load(NS, 'iterator/prototype/join') == 'function');
    ok(typeof load(NS, 'iterator/prototype/map') == 'function');
    ok(typeof load(NS, 'iterator/prototype/reduce') == 'function');
    ok(typeof load(NS, 'iterator/prototype/some') == 'function');
    ok(typeof load(NS, 'iterator/prototype/take') == 'function');
    ok(typeof load(NS, 'iterator/prototype/to-array') == 'function');
    ok(typeof load(NS, 'iterator/prototype/windows') == 'function');
    const Iterator = load(NS, 'iterator');
    throws(() => new Iterator(), TypeError);
    deepEqual(Iterator.from([1, 2]).toArray(), [1, 2]);
    ok(new (load(NS, 'syntax-error/constructor'))(1, { cause: 7 }).cause === 7);
    ok(new (load(NS, 'syntax-error'))(1, { cause: 7 }).cause === 7);
    ok(load(NS, 'syntax-error/is-error')(new Error()));
    ok(load(NS, 'syntax-error') === SyntaxError);
    ok(new (load(NS, 'suppressed-error/constructor'))(1, 2).suppressed === 2);
    ok(load(NS, 'suppressed-error/is-error')(new Error()));
    ok(new (load(NS, 'suppressed-error'))(1, 2).suppressed === 2);
    ok(new (load(NS, 'type-error/constructor'))(1, { cause: 7 }).cause === 7);
    ok(new (load(NS, 'type-error'))(1, { cause: 7 }).cause === 7);
    ok(load(NS, 'type-error/is-error')(new Error()));
    ok(load(NS, 'type-error') === TypeError);
    ok(new (load(NS, 'uri-error/constructor'))(1, { cause: 7 }).cause === 7);
    ok(new (load(NS, 'uri-error'))(1, { cause: 7 }).cause === 7);
    ok(load(NS, 'uri-error/is-error')(new Error()));
    ok(load(NS, 'uri-error') === URIError);
    const DisposableStack = load(NS, 'disposable-stack');
    const stack = new DisposableStack();
    let disposed = false;
    stack.defer(() => { disposed = true; });
    stack.dispose();
    ok(disposed);
    ok(load(NS, 'disposable-stack/constructor') === DisposableStack);
    ok(typeof load(NS, 'symbol/async-dispose') === 'symbol');
    ok(load(NS, 'symbol/async-dispose') === load(NS, 'symbol').asyncDispose);
    ok(typeof dispose === 'symbol');
    deepEqual(Object.getOwnPropertyDescriptor(load(NS, 'symbol'), 'dispose'), {
      value: dispose, writable: false, enumerable: false, configurable: false,
    });
    load(NS, 'async-iterator');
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

    const instanceJoin = load(NS, 'instance/join');
    ok(typeof instanceJoin == 'function');
    ok(instanceJoin({}) === undefined);
    ok(typeof instanceJoin([]) == 'function');
    ok(instanceJoin([]).call('qwe', 1) === 'q1w1e');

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

    const instanceName = load(NS, 'instance/name');
    ok(typeof instanceName == 'function');
    // eslint-disable-next-line prefer-arrow-callback -- required
    ok(instanceName(function test() { /* empty */ }) === 'test');
    ok(instanceName({ name: 'foo' }) === 'foo');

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

    const instanceToExponential = load(NS, 'instance/to-exponential');
    ok(typeof instanceToExponential == 'function');
    ok(instanceToExponential({}) === undefined);
    ok(typeof instanceToExponential(1) == 'function');
    ok(instanceToExponential(1).call(1, 1) === '1.0e+0');

    const instanceToFixed = load(NS, 'instance/to-fixed');
    ok(typeof instanceToFixed == 'function');
    ok(instanceToFixed({}) === undefined);
    ok(typeof instanceToFixed(1) == 'function');
    ok(instanceToFixed(1).call(1, 1) === '1.0');

    const instanceToPrecision = load(NS, 'instance/to-precision');
    ok(typeof instanceToPrecision == 'function');
    ok(instanceToPrecision({}) === undefined);
    ok(typeof instanceToPrecision(1) == 'function');
    ok(instanceToPrecision(1).call(1.234, 3) === '1.23');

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

    const arrayInstanceAt = load(NS, 'array/instance/at');
    ok(typeof arrayInstanceAt == 'function');
    ok(typeof arrayInstanceAt([]) == 'function');
    ok(arrayInstanceAt([]).call([1, 2, 3], -1) === 3);

    const arrayInstanceConcat = load(NS, 'array/instance/concat');
    ok(typeof arrayInstanceConcat == 'function');
    ok(typeof arrayInstanceConcat([]) == 'function');
    ok(arrayInstanceConcat([]).call([1], [2]).length === 2);

    const arrayInstanceCopyWithin = load(NS, 'array/instance/copy-within');
    ok(typeof arrayInstanceCopyWithin == 'function');
    ok(typeof arrayInstanceCopyWithin([]) == 'function');
    ok(arrayInstanceCopyWithin([]).call([1, 2, 3, 4, 5], 0, 3)[0] === 4);

    const arrayInstanceEntries = load(NS, 'array/instance/entries');
    ok(typeof arrayInstanceEntries == 'function');
    ok(typeof arrayInstanceEntries([]) == 'function');

    const arrayInstanceFill = load(NS, 'array/instance/fill');
    ok(typeof arrayInstanceFill == 'function');
    ok(typeof arrayInstanceFill([]) == 'function');
    ok(arrayInstanceFill([]).call([1, 2, 3], 0)[0] === 0);

    const arrayInstanceFilter = load(NS, 'array/instance/filter');
    ok(typeof arrayInstanceFilter == 'function');
    ok(typeof arrayInstanceFilter([]) == 'function');
    ok(arrayInstanceFilter([]).call([1, 2, 3], it => it > 1).length === 2);

    const arrayInstanceFind = load(NS, 'array/instance/find');
    ok(typeof arrayInstanceFind == 'function');
    ok(typeof arrayInstanceFind([]) == 'function');
    ok(arrayInstanceFind([]).call([1, 2, 3], it => it > 1) === 2);

    const arrayInstanceFindIndex = load(NS, 'array/instance/find-index');
    ok(typeof arrayInstanceFindIndex == 'function');
    ok(typeof arrayInstanceFindIndex([]) == 'function');
    ok(arrayInstanceFindIndex([]).call([1, 2, 3], it => it > 1) === 1);

    const arrayInstanceFindLast = load(NS, 'array/instance/find-last');
    ok(typeof arrayInstanceFindLast == 'function');
    ok(typeof arrayInstanceFindLast([]) == 'function');
    ok(arrayInstanceFindLast([]).call([1, 2, 3], it => it > 1) === 3);

    const arrayInstanceFindLastIndex = load(NS, 'array/instance/find-last-index');
    ok(typeof arrayInstanceFindLastIndex == 'function');
    ok(typeof arrayInstanceFindLastIndex([]) == 'function');
    ok(arrayInstanceFindLastIndex([]).call([1, 2, 3], it => it > 1) === 2);

    const arrayInstanceFlat = load(NS, 'array/instance/flat');
    ok(typeof arrayInstanceFlat == 'function');
    ok(typeof arrayInstanceFlat([]) == 'function');
    ok(arrayInstanceFlat([]).call([[1], [2]]).length === 2);

    const arrayInstanceFlatMap = load(NS, 'array/instance/flat-map');
    ok(typeof arrayInstanceFlatMap == 'function');
    ok(typeof arrayInstanceFlatMap([]) == 'function');
    ok(arrayInstanceFlatMap([]).call([1, 2], it => [it, it]).length === 4);

    const arrayInstanceIncludes = load(NS, 'array/instance/includes');
    ok(typeof arrayInstanceIncludes == 'function');
    ok(typeof arrayInstanceIncludes([]) == 'function');
    ok(arrayInstanceIncludes([]).call([1, 2, 3], 2));

    const arrayInstanceIndexOf = load(NS, 'array/instance/index-of');
    ok(typeof arrayInstanceIndexOf == 'function');
    ok(typeof arrayInstanceIndexOf([]) == 'function');
    ok(arrayInstanceIndexOf([]).call([1, 2, 3], 2) === 1);

    const arrayInstanceJoin = load(NS, 'array/instance/join');
    ok(typeof arrayInstanceJoin == 'function');
    ok(typeof arrayInstanceJoin([]) == 'function');
    ok(arrayInstanceJoin([]).call([1, 2], '-') === '1-2');

    const arrayInstanceKeys = load(NS, 'array/instance/keys');
    ok(typeof arrayInstanceKeys == 'function');
    ok(typeof arrayInstanceKeys([]) == 'function');

    const arrayInstanceLastIndexOf = load(NS, 'array/instance/last-index-of');
    ok(typeof arrayInstanceLastIndexOf == 'function');
    ok(typeof arrayInstanceLastIndexOf([]) == 'function');
    ok(arrayInstanceLastIndexOf([]).call([1, 2, 1], 1) === 2);

    const arrayInstanceMap = load(NS, 'array/instance/map');
    ok(typeof arrayInstanceMap == 'function');
    ok(typeof arrayInstanceMap([]) == 'function');
    ok(arrayInstanceMap([]).call([1, 2, 3], it => it * 2)[0] === 2);

    const arrayInstancePush = load(NS, 'array/instance/push');
    ok(typeof arrayInstancePush == 'function');
    ok(typeof arrayInstancePush([]) == 'function');
    const pushArr = [1];
    arrayInstancePush([]).call(pushArr, 2);
    ok(pushArr.length === 2);

    const arrayInstanceReduce = load(NS, 'array/instance/reduce');
    ok(typeof arrayInstanceReduce == 'function');
    ok(typeof arrayInstanceReduce([]) == 'function');
    ok(arrayInstanceReduce([]).call([1, 2, 3], (a, b) => a + b, 0) === 6);

    const arrayInstanceReduceRight = load(NS, 'array/instance/reduce-right');
    ok(typeof arrayInstanceReduceRight == 'function');
    ok(typeof arrayInstanceReduceRight([]) == 'function');
    ok(arrayInstanceReduceRight([]).call([1, 2, 3], (a, b) => a + b, 0) === 6);

    const arrayInstanceReverse = load(NS, 'array/instance/reverse');
    ok(typeof arrayInstanceReverse == 'function');
    ok(typeof arrayInstanceReverse([]) == 'function');
    ok(arrayInstanceReverse([]).call([1, 2, 3])[0] === 3);

    const arrayInstanceSlice = load(NS, 'array/instance/slice');
    ok(typeof arrayInstanceSlice == 'function');
    ok(typeof arrayInstanceSlice([]) == 'function');
    ok(arrayInstanceSlice([]).call([1, 2, 3], 1).length === 2);

    const arrayInstanceSort = load(NS, 'array/instance/sort');
    ok(typeof arrayInstanceSort == 'function');
    ok(typeof arrayInstanceSort([]) == 'function');

    const arrayInstanceSplice = load(NS, 'array/instance/splice');
    ok(typeof arrayInstanceSplice == 'function');
    ok(typeof arrayInstanceSplice([]) == 'function');

    const arrayInstanceToReversed = load(NS, 'array/instance/to-reversed');
    ok(typeof arrayInstanceToReversed == 'function');
    ok(typeof arrayInstanceToReversed([]) == 'function');
    ok(arrayInstanceToReversed([]).call([1, 2, 3])[0] === 3);

    const arrayInstanceToSorted = load(NS, 'array/instance/to-sorted');
    ok(typeof arrayInstanceToSorted == 'function');
    ok(typeof arrayInstanceToSorted([]) == 'function');
    ok(arrayInstanceToSorted([]).call([3, 2, 1])[0] === 1);

    const arrayInstanceToSpliced = load(NS, 'array/instance/to-spliced');
    ok(typeof arrayInstanceToSpliced == 'function');
    ok(typeof arrayInstanceToSpliced([]) == 'function');
    ok(arrayInstanceToSpliced([]).call([1, 2, 3], 1, 1, 4).length === 3);

    const arrayInstanceUnshift = load(NS, 'array/instance/unshift');
    ok(typeof arrayInstanceUnshift == 'function');
    ok(typeof arrayInstanceUnshift([]) == 'function');
    const unshiftArr = [1];
    arrayInstanceUnshift([]).call(unshiftArr, 0);
    ok(unshiftArr[0] === 0);

    const arrayInstanceValues = load(NS, 'array/instance/values');
    ok(typeof arrayInstanceValues == 'function');
    ok(typeof arrayInstanceValues([]) == 'function');
    ok(arrayInstanceValues([]).call([1, 2, 3]).next().value === 1);

    const arrayInstanceWith = load(NS, 'array/instance/with');
    ok(typeof arrayInstanceWith == 'function');
    ok(typeof arrayInstanceWith([]) == 'function');
    ok(arrayInstanceWith([]).call([1, 2, 3], 1, 4)[1] === 4);

    // type-specific string/instance/* entries
    const stringInstanceAnchor = load(NS, 'string/instance/anchor');
    ok(typeof stringInstanceAnchor == 'function');
    ok(typeof stringInstanceAnchor('') == 'function');

    const stringInstanceAt = load(NS, 'string/instance/at');
    ok(typeof stringInstanceAt == 'function');
    ok(typeof stringInstanceAt('') == 'function');
    ok(stringInstanceAt('').call('abc', -1) === 'c');

    const stringInstanceBig = load(NS, 'string/instance/big');
    ok(typeof stringInstanceBig == 'function');
    ok(typeof stringInstanceBig('') == 'function');

    const stringInstanceBlink = load(NS, 'string/instance/blink');
    ok(typeof stringInstanceBlink == 'function');
    ok(typeof stringInstanceBlink('') == 'function');

    const stringInstanceBold = load(NS, 'string/instance/bold');
    ok(typeof stringInstanceBold == 'function');
    ok(typeof stringInstanceBold('') == 'function');

    const stringInstanceCodePointAt = load(NS, 'string/instance/code-point-at');
    ok(typeof stringInstanceCodePointAt == 'function');
    ok(typeof stringInstanceCodePointAt('') == 'function');
    ok(stringInstanceCodePointAt('').call('a', 0) === 97);

    const stringInstanceEndsWith = load(NS, 'string/instance/ends-with');
    ok(typeof stringInstanceEndsWith == 'function');
    ok(typeof stringInstanceEndsWith('') == 'function');
    ok(stringInstanceEndsWith('').call('abc', 'bc'));

    const stringInstanceFixed = load(NS, 'string/instance/fixed');
    ok(typeof stringInstanceFixed == 'function');
    ok(typeof stringInstanceFixed('') == 'function');

    const stringInstanceFontcolor = load(NS, 'string/instance/fontcolor');
    ok(typeof stringInstanceFontcolor == 'function');
    ok(typeof stringInstanceFontcolor('') == 'function');

    const stringInstanceFontsize = load(NS, 'string/instance/fontsize');
    ok(typeof stringInstanceFontsize == 'function');
    ok(typeof stringInstanceFontsize('') == 'function');

    const stringInstanceIncludes = load(NS, 'string/instance/includes');
    ok(typeof stringInstanceIncludes == 'function');
    ok(typeof stringInstanceIncludes('') == 'function');
    ok(stringInstanceIncludes('').call('abc', 'b'));

    const stringInstanceIsWellFormed = load(NS, 'string/instance/is-well-formed');
    ok(typeof stringInstanceIsWellFormed == 'function');
    ok(typeof stringInstanceIsWellFormed('') == 'function');
    ok(stringInstanceIsWellFormed('').call('a'));

    const stringInstanceItalics = load(NS, 'string/instance/italics');
    ok(typeof stringInstanceItalics == 'function');
    ok(typeof stringInstanceItalics('') == 'function');

    const stringInstanceLink = load(NS, 'string/instance/link');
    ok(typeof stringInstanceLink == 'function');
    ok(typeof stringInstanceLink('') == 'function');

    const stringInstanceMatchAll = load(NS, 'string/instance/match-all');
    ok(typeof stringInstanceMatchAll == 'function');
    ok(typeof stringInstanceMatchAll('') == 'function');

    const stringInstancePadEnd = load(NS, 'string/instance/pad-end');
    ok(typeof stringInstancePadEnd == 'function');
    ok(typeof stringInstancePadEnd('') == 'function');
    ok(stringInstancePadEnd('').call('a', 3, 'b') === 'abb');

    const stringInstancePadStart = load(NS, 'string/instance/pad-start');
    ok(typeof stringInstancePadStart == 'function');
    ok(typeof stringInstancePadStart('') == 'function');
    ok(stringInstancePadStart('').call('a', 3, 'b') === 'bba');

    const stringInstanceRepeat = load(NS, 'string/instance/repeat');
    ok(typeof stringInstanceRepeat == 'function');
    ok(typeof stringInstanceRepeat('') == 'function');
    ok(stringInstanceRepeat('').call('ab', 3) === 'ababab');

    const stringInstanceReplaceAll = load(NS, 'string/instance/replace-all');
    ok(typeof stringInstanceReplaceAll == 'function');
    ok(typeof stringInstanceReplaceAll('') == 'function');
    ok(stringInstanceReplaceAll('').call('aaa', 'a', 'b') === 'bbb');

    const stringInstanceSmall = load(NS, 'string/instance/small');
    ok(typeof stringInstanceSmall == 'function');
    ok(typeof stringInstanceSmall('') == 'function');

    const stringInstanceStartsWith = load(NS, 'string/instance/starts-with');
    ok(typeof stringInstanceStartsWith == 'function');
    ok(typeof stringInstanceStartsWith('') == 'function');
    ok(stringInstanceStartsWith('').call('abc', 'ab'));

    const stringInstanceStrike = load(NS, 'string/instance/strike');
    ok(typeof stringInstanceStrike == 'function');
    ok(typeof stringInstanceStrike('') == 'function');

    const stringInstanceSub = load(NS, 'string/instance/sub');
    ok(typeof stringInstanceSub == 'function');
    ok(typeof stringInstanceSub('') == 'function');

    const stringInstanceSup = load(NS, 'string/instance/sup');
    ok(typeof stringInstanceSup == 'function');
    ok(typeof stringInstanceSup('') == 'function');

    const stringInstanceToWellFormed = load(NS, 'string/instance/to-well-formed');
    ok(typeof stringInstanceToWellFormed == 'function');
    ok(typeof stringInstanceToWellFormed('') == 'function');
    ok(stringInstanceToWellFormed('').call('a') === 'a');

    const stringInstanceTrim = load(NS, 'string/instance/trim');
    ok(typeof stringInstanceTrim == 'function');
    ok(typeof stringInstanceTrim('') == 'function');
    ok(stringInstanceTrim('').call(' a ') === 'a');

    const stringInstanceTrimEnd = load(NS, 'string/instance/trim-end');
    ok(typeof stringInstanceTrimEnd == 'function');
    ok(typeof stringInstanceTrimEnd('') == 'function');
    ok(stringInstanceTrimEnd('').call(' a ') === ' a');

    const stringInstanceTrimLeft = load(NS, 'string/instance/trim-left');
    ok(typeof stringInstanceTrimLeft == 'function');
    ok(typeof stringInstanceTrimLeft('') == 'function');
    ok(stringInstanceTrimLeft('').call(' a ') === 'a ');

    const stringInstanceTrimRight = load(NS, 'string/instance/trim-right');
    ok(typeof stringInstanceTrimRight == 'function');
    ok(typeof stringInstanceTrimRight('') == 'function');
    ok(stringInstanceTrimRight('').call(' a ') === ' a');

    const stringInstanceTrimStart = load(NS, 'string/instance/trim-start');
    ok(typeof stringInstanceTrimStart == 'function');
    ok(typeof stringInstanceTrimStart('') == 'function');
    ok(stringInstanceTrimStart('').call(' a ') === 'a ');

    // type-specific number/instance/* entries
    const numberInstanceToExponential = load(NS, 'number/instance/to-exponential');
    ok(typeof numberInstanceToExponential == 'function');
    ok(typeof numberInstanceToExponential(1) == 'function');
    ok(numberInstanceToExponential(1).call(1, 1) === '1.0e+0');

    const numberInstanceToFixed = load(NS, 'number/instance/to-fixed');
    ok(typeof numberInstanceToFixed == 'function');
    ok(typeof numberInstanceToFixed(1) == 'function');
    ok(numberInstanceToFixed(1).call(3.14, 1) === '3.1');

    const numberInstanceToPrecision = load(NS, 'number/instance/to-precision');
    ok(typeof numberInstanceToPrecision == 'function');
    ok(typeof numberInstanceToPrecision(1) == 'function');
    ok(numberInstanceToPrecision(1).call(3.14, 2) === '3.1');
  }

  for (const NS of ['stable', 'actual', 'full']) {
    ok(load(NS, 'atob')('Zg==') === 'f');
    ok(load(NS, 'btoa')('f') === 'Zg==');
    const DOMException = load(NS, 'dom-exception/constructor');
    const exception = new DOMException('message', 'SyntaxError');
    ok(exception.name === 'SyntaxError');
    ok(exception.message === 'message');
    ok(exception.code === 12);
    ok(load(NS, 'dom-exception') === DOMException);
    load(NS, 'dom-collections');
    load(NS, 'dom-collections/for-each');
    load(NS, 'dom-collections/iterator');
    load(NS, 'dom-collections/keys');
    load(NS, 'dom-collections/values');
    load(NS, 'dom-collections/entries');
    load(NS, 'dom-collections/prototype/for-each');
    load(NS, 'dom-collections/prototype/entries');
    load(NS, 'dom-collections/prototype/keys');
    load(NS, 'dom-collections/prototype/values');
    ok(load(NS, 'self').Math === Math);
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
    const URL = load(NS, 'url/constructor');
    ok(typeof URL == 'function');
    ok(load(NS, 'url/can-parse')('a:b') === true);
    ok(load(NS, 'url/parse')('a:b').href === 'a:b');
    ok(load(NS, 'url') === URL);
    const URLSearchParams = load(NS, 'url-search-params/constructor');
    ok(typeof URLSearchParams == 'function');
    ok(load(NS, 'url-search-params') === URLSearchParams);

    const instanceForEach = load(NS, 'instance/for-each');
    ok(typeof instanceForEach == 'function');
    ok(instanceForEach({}) === undefined);
    ok(typeof instanceForEach([]) == 'function');

    const domInstanceForEach = load(NS, 'dom-collections/instance/for-each');
    ok(typeof domInstanceForEach == 'function');

    const domInstanceEntries = load(NS, 'dom-collections/instance/entries');
    ok(typeof domInstanceEntries == 'function');

    const domInstanceKeys = load(NS, 'dom-collections/instance/keys');
    ok(typeof domInstanceKeys == 'function');

    const domInstanceValues = load(NS, 'dom-collections/instance/values');
    ok(typeof domInstanceValues == 'function');
  }

  for (const NS of ['actual', 'full']) {
    deepEqual(await load(NS, 'promise/all-keyed')({ a: Promise.resolve(1), b: 2 }), { __proto__: null, a: 1, b: 2 });
    deepEqual(await load(NS, 'promise/all-settled-keyed')({ a: Promise.resolve(1), b: Promise.reject(2) }), {
      __proto__: null,
      a: { status: 'fulfilled', value: 1 },
      b: { status: 'rejected', reason: 2 },
    });
  }

  for (const NS of ['full']) {
    ok(typeof load(NS, 'symbol/metadata') === 'symbol');
    ok(load(NS, 'symbol/metadata') === load(NS, 'symbol').metadata);
    ok(typeof load(NS, 'async-iterator/constructor') == 'function');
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
    ok(typeof load(NS, 'async-iterator/prototype/drop') == 'function');
    ok(typeof load(NS, 'async-iterator/prototype/every') == 'function');
    ok(typeof load(NS, 'async-iterator/prototype/filter') == 'function');
    ok(typeof load(NS, 'async-iterator/prototype/find') == 'function');
    ok(typeof load(NS, 'async-iterator/prototype/flat-map') == 'function');
    ok(typeof load(NS, 'async-iterator/prototype/for-each') == 'function');
    ok(typeof load(NS, 'async-iterator/prototype/map') == 'function');
    ok(typeof load(NS, 'async-iterator/prototype/reduce') == 'function');
    ok(typeof load(NS, 'async-iterator/prototype/some') == 'function');
    ok(typeof load(NS, 'async-iterator/prototype/take') == 'function');
    ok(typeof load(NS, 'async-iterator/prototype/to-array') == 'function');
    load(NS, 'data-view/get-uint8-clamped');
    load(NS, 'data-view/set-uint8-clamped');
    ok(load(NS, 'iterator/range')(1, 2).next().value === 1);
    ok((await load(NS, 'iterator/to-async')([1, 2].values()).next()).value === 1);
    deepEqual([...load(NS, 'iterator/windows')([1, 2, 3].values(), 2)], [[1, 2], [2, 3]]);
    ok(typeof load(NS, 'iterator/prototype/to-async') == 'function');
    ok(load(NS, 'number/clamp')(6, 2, 4) === 4);
    ok(load(NS, 'number/prototype/clamp').call(6, 2, 4) === 4);
    ok(typeof load(NS, 'object/keys-length') == 'function');
    ok(load(NS, 'string/cooked')`a${ 1 }b` === 'a1b');
    ok(load(NS, 'string/dedent')`
      a${ 1 }b
    ` === 'a1b');
    ok(typeof load(NS, 'symbol/custom-matcher') === 'symbol');
    ok(load(NS, 'symbol/custom-matcher') === load(NS, 'symbol').customMatcher);
    ok(load(NS, 'symbol/is-registered-symbol')(1) === false);
    ok(load(NS, 'symbol/is-well-known-symbol')(1) === false);
    ok(typeof load(NS, 'symbol/metadata') === 'symbol');
    ok(load(NS, 'symbol/metadata') === load(NS, 'symbol').metadata);

    const instanceClamp = load(NS, 'instance/clamp');
    ok(typeof instanceClamp == 'function');
    ok(instanceClamp({}) === undefined);
    ok(typeof instanceClamp(6) == 'function');
    ok(instanceClamp(6).call(6, 2, 4) === 4);

    const numberInstanceClamp = load(NS, 'number/instance/clamp');
    ok(typeof numberInstanceClamp == 'function');
    ok(typeof numberInstanceClamp(1) == 'function');
  }

  load('proposals/accessible-object-hasownproperty');
  load('proposals/array-find-from-last');
  load('proposals/array-flat-map');
  load('proposals/array-from-async');
  load('proposals/array-grouping');
  load('proposals/array-includes');
  load('proposals/array-buffer-base64');
  load('proposals/array-buffer-transfer');
  load('proposals/async-iteration');
  load('proposals/async-iterator-helpers');
  load('proposals/await-dictionary');
  load('proposals/change-array-by-copy');
  load('proposals/data-view-get-set-uint8-clamped');
  load('proposals/decorator-metadata');
  load('proposals/error-cause');
  load('proposals/explicit-resource-management');
  load('proposals/extractors');
  load('proposals/float16');
  load('proposals/global-this');
  load('proposals/is-error');
  load('proposals/iterator-helpers');
  load('proposals/iterator-range');
  load('proposals/iterator-sequencing');
  load('proposals/iterator-chunking');
  load('proposals/iterator-includes');
  load('proposals/iterator-join');
  load('proposals/joint-iteration');
  load('proposals/json-parse-with-source');
  load('proposals/map-upsert');
  load('proposals/math-sum');
  load('proposals/number-clamp');
  load('proposals/object-from-entries');
  load('proposals/object-get-own-property-descriptors');
  load('proposals/object-keys-length');
  load('proposals/object-values-entries');
  load('proposals/pattern-matching');
  load('proposals/promise-all-settled');
  load('proposals/promise-any');
  load('proposals/promise-finally');
  load('proposals/promise-try');
  load('proposals/promise-with-resolvers');
  load('proposals/regexp-dotall-flag');
  load('proposals/regexp-escaping');
  load('proposals/regexp-named-groups');
  load('proposals/relative-indexing-method');
  load('proposals/set-methods');
  load('proposals/string-cooked');
  load('proposals/string-dedent');
  load('proposals/string-left-right-trim');
  load('proposals/string-match-all');
  load('proposals/string-padding');
  load('proposals/string-replace-all');
  load('proposals/symbol-description');
  load('proposals/symbol-predicates');
  load('proposals/well-formed-stringify');
  load('proposals/well-formed-unicode-strings');

  load('stage/3');
  load('stage/2.7');
  load('stage/2');
  load('stage/1');
  load('stage/0');

  for (const key of Object.keys(entries)) {
    if (key.startsWith('modules/')) {
      load('modules', key.slice(8));
    } else if (key.includes('/instance/')) {
      const path = key.replace('core-js', PATH);
      const helper = require(path);
      ok(typeof helper == 'function', path);
      for (const receiver of [null, undefined]) {
        throws(() => helper(receiver), TypeError, `${ path }(${ receiver })`);
      }
    }
  }

  ok(load('index'));
}

for (const NS of ['es', 'stable', 'actual', 'full']) {
  deepEqual(Array.from(load(NS, 'string/match-all')('a1b2', /\d/g), it => it[0]), ['1', '2']);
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
  ok(typeof load(NS, 'data-view/constructor') == 'function');
  load(NS, 'data-view/get-float16');
  load(NS, 'data-view/set-float16');
  const view = new (load(NS, 'data-view'))(buffer);
  view.setUint8(0, 42);
  ok(view.getUint8(0) === 42);
  ok(view.buffer === buffer);

  ok(typeof load(NS, 'typed-array').Uint32Array == 'function');

  const typedArrays = [
    'float32-array',
    'float64-array',
    'int8-array',
    'int16-array',
    'int32-array',
    'uint8-array',
    'uint8-clamped-array',
    'uint16-array',
    'uint32-array',
  ];

  // individual typed array entry points
  const typedArrayCommonMethods = [
    'at',
    'copy-within',
    'entries',
    'every',
    'fill',
    'filter',
    'find',
    'find-index',
    'find-last',
    'find-last-index',
    'for-each',
    'from',
    'includes',
    'index-of',
    'iterator',
    'join',
    'keys',
    'last-index-of',
    'map',
    'of',
    'reduce',
    'reduce-right',
    'reverse',
    'set',
    'slice',
    'some',
    'sort',
    'subarray',
    'to-locale-string',
    'to-reversed',
    'to-sorted',
    'to-string',
    'values',
    'with',
  ];

  for (const TA of typedArrays) {
    ok(typeof load(NS, TA) == 'function');
    ok(typeof load(NS, `${ TA }/constructor`) == 'function');
  }

  load(NS, 'typed-array/constructors');
  load(NS, 'typed-array/methods');

  for (const TA of ['typed-array', ...typedArrays]) {
    for (const method of typedArrayCommonMethods) load(NS, `${ TA }/${ method }`);
  }

  for (const TA of ['typed-array', 'uint8-array']) {
    load(NS, `${ TA }/from-base64`);
    load(NS, `${ TA }/from-hex`);
    load(NS, `${ TA }/set-from-base64`);
    load(NS, `${ TA }/set-from-hex`);
    load(NS, `${ TA }/to-base64`);
    load(NS, `${ TA }/to-hex`);
  }
}

// A conforming implementation also passes the compatibility probes after the global entries install it.
await import('../compat/tests.js');
ok(globalThis.tests['es.array.splice'].every(test => test()));
ok(globalThis.tests['es.array.to-spliced']());

// an instance entry REJECTS a nullish receiver. the transpilers lean on this: a short-circuited
// chain can reach a helper as `_flat(_ref = x == null ? void 0 : ...)`, and that spelling only
// matches the source while the helper throws there - a tolerant one would answer a value where
// native throws, silently changing transpiled output with nothing to catch it
for (const flavor of ['@core-js/pure', 'core-js']) {
  for (const entry of nullishRejectingEntries) {
    const helper = require(`${ flavor }/${ entry }`);
    for (const nullish of [null, undefined]) {
      throws(() => helper(nullish).call(nullish), TypeError, `${ flavor }/${ entry } accepted a nullish receiver`);
    }
  }
}

echo(chalk.green(`tested ${ chalk.cyan(nullishRejectingEntries.length * 2) } instance entries reject a nullish receiver`));
echo(chalk.green(`tested ${ chalk.cyan(tested.size) } commonjs entry points`));

if (expected.size) {
  echo(chalk.red('not tested entries:'));
  expected.forEach(it => echo(chalk.cyan(it)));
}
