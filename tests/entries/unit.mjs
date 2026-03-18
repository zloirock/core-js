/* eslint-disable import/no-dynamic-require, node/global-require -- required */
import { deepEqual, ok, throws } from 'node:assert/strict';

const entries = await fs.readJson('packages/core-js-compat/entries.json');
const expected = new Set(Object.keys(entries));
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

for (PATH of ['@core-js/pure', 'core-js']) {
  checkSpliceEntries();
  for (const NS of ['es', 'stable', 'actual', 'full']) {
    let O;
    ok(load(NS, 'global-this').Math === Math);
    ok(new (load(NS, 'aggregate-error/constructor'))([42]).errors[0] === 42);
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
    ok(typeof load(NS, 'object/define-getter') == 'function');
    ok(typeof load(NS, 'object/define-setter') == 'function');
    ok(typeof load(NS, 'object/lookup-getter') == 'function');
    ok(typeof load(NS, 'object/lookup-setter') == 'function');
    ok(typeof load(NS, 'object/prototype/define-getter') == 'function');
    ok(typeof load(NS, 'object/prototype/define-setter') == 'function');
    ok(typeof load(NS, 'object/prototype/lookup-getter') == 'function');
    ok(typeof load(NS, 'object/prototype/lookup-setter') == 'function');
    ok('values' in load(NS, 'object'));
    load(NS, 'function/name');
    load(NS, 'function');
    ok(Array.isArray(load(NS, 'array/from')('qwe')));
    ok(typeof load(NS, 'array/from-async') == 'function');
    ok(Array.isArray(load(NS, 'array/of')('q', 'w', 'e')));
    ok(load(NS, 'array/at')([1, 2, 3], -2) === 2);
    ok(load(NS, 'array/join')('qwe', 1) === 'q1w1e');
    ok(load(NS, 'array/slice')('qwe', 1)[1] === 'e');
    ok(load(NS, 'array/sort')([1, 3, 2])[1] === 2);
    ok(typeof load(NS, 'array/map') == 'function');
    ok(typeof load(NS, 'array/filter') == 'function');
    ok(typeof load(NS, 'array/flat') == 'function');
    ok(typeof load(NS, 'array/flat-map') == 'function');
    ok(typeof load(NS, 'array/push') == 'function');
    ok(typeof load(NS, 'array/reduce') == 'function');
    ok(typeof load(NS, 'array/reduce-right') == 'function');
    ok(typeof load(NS, 'array/reverse') == 'function');
    ok(typeof load(NS, 'array/index-of') == 'function');
    ok(typeof load(NS, 'array/last-index-of') == 'function');
    ok(typeof load(NS, 'array/unshift') == 'function');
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
    ok(typeof load(NS, 'array/prototype/map') == 'function');
    ok(typeof load(NS, 'array/prototype/filter') == 'function');
    ok(typeof load(NS, 'array/prototype/flat') == 'function');
    ok(typeof load(NS, 'array/prototype/flat-map') == 'function');
    ok(typeof load(NS, 'array/prototype/push') == 'function');
    ok(typeof load(NS, 'array/prototype/reduce') == 'function');
    ok(typeof load(NS, 'array/prototype/reduce-right') == 'function');
    ok(typeof load(NS, 'array/prototype/reverse') == 'function');
    ok(typeof load(NS, 'array/prototype/index-of') == 'function');
    ok(typeof load(NS, 'array/prototype/last-index-of') == 'function');
    ok(typeof load(NS, 'array/prototype/unshift') == 'function');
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
    ok('from' in load(NS, 'array'));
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
    ok(load(NS, 'parse-float')('1.5') === 1.5);
    ok(load(NS, 'parse-int')('2.1') === 2);
    ok(load(NS, 'number/prototype/to-exponential').call(1, 1) === '1.0e+0');
    ok(load(NS, 'number/prototype/to-fixed').call(1, 1) === '1.0');
    ok('isNaN' in load(NS, 'number'));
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
    ok(typeof load(NS, 'string/anchor') == 'function');
    ok(typeof load(NS, 'string/big') == 'function');
    ok(typeof load(NS, 'string/blink') == 'function');
    ok(typeof load(NS, 'string/bold') == 'function');
    ok(typeof load(NS, 'string/fixed') == 'function');
    ok(typeof load(NS, 'string/fontcolor') == 'function');
    ok(typeof load(NS, 'string/fontsize') == 'function');
    ok(typeof load(NS, 'string/italics') == 'function');
    ok(typeof load(NS, 'string/link') == 'function');
    ok(typeof load(NS, 'string/small') == 'function');
    ok(typeof load(NS, 'string/strike') == 'function');
    ok(typeof load(NS, 'string/sub') == 'function');
    ok(typeof load(NS, 'string/sup') == 'function');
    ok(typeof load(NS, 'string/replace-all') == 'function');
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
    ok(typeof load(NS, 'string/prototype/anchor') == 'function');
    ok(typeof load(NS, 'string/prototype/big') == 'function');
    ok(typeof load(NS, 'string/prototype/blink') == 'function');
    ok(typeof load(NS, 'string/prototype/bold') == 'function');
    ok(typeof load(NS, 'string/prototype/fixed') == 'function');
    ok(typeof load(NS, 'string/prototype/fontcolor') == 'function');
    ok(typeof load(NS, 'string/prototype/fontsize') == 'function');
    ok(typeof load(NS, 'string/prototype/italics') == 'function');
    ok(typeof load(NS, 'string/prototype/link') == 'function');
    ok(typeof load(NS, 'string/prototype/small') == 'function');
    ok(typeof load(NS, 'string/prototype/strike') == 'function');
    ok(typeof load(NS, 'string/prototype/sub') == 'function');
    ok(typeof load(NS, 'string/prototype/sup') == 'function');
    ok(load(NS, 'string/prototype/pad-start').call('a', 3) === '  a');
    ok(load(NS, 'string/prototype/pad-end').call('a', 3) === 'a  ');
    ok(load(NS, 'string/prototype/is-well-formed').call('a'));
    ok(load(NS, 'string/prototype/to-well-formed').call('a') === 'a');
    ok('next' in load(NS, 'string/prototype/iterator').call('qwe'));
    ok('raw' in load(NS, 'string'));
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
    ok(typeof load(NS, 'symbol/for') == 'function');
    ok(typeof load(NS, 'symbol/key-for') == 'function');
    ok(Function[load(NS, 'symbol/has-instance')](it => it));
    ok(load(NS, 'symbol/is-concat-spreadable'));
    ok(load(NS, 'symbol/iterator'));
    ok(load(NS, 'symbol/match'));
    ok(load(NS, 'symbol/match-all'));
    ok(load(NS, 'symbol/replace'));
    ok(load(NS, 'symbol/search'));
    ok(load(NS, 'symbol/species'));
    ok(load(NS, 'symbol/split'));
    ok(load(NS, 'symbol/to-primitive'));
    ok(load(NS, 'symbol/to-string-tag'));
    ok(load(NS, 'symbol/unscopables'));
    ok(load(NS, 'symbol/async-iterator'));
    load(NS, 'symbol/description');
    ok(typeof load(NS, 'symbol') == 'function');
    const Map = load(NS, 'map/constructor');
    ok(new Map([[1, 2], [3, 4]]).size === 2);
    const Set = load(NS, 'set/constructor');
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
    ok('then' in Promise.prototype);
    ok(load(NS, 'promise/all')([1, 2, 3]) instanceof Promise);
    ok(load(NS, 'promise/all-settled')([1, 2, 3]) instanceof Promise);
    ok(load(NS, 'promise/any')([1, 2, 3]) instanceof Promise);
    ok(load(NS, 'promise/race')([1, 2, 3]) instanceof Promise);
    // eslint-disable-next-line unicorn/prefer-top-level-await, promise/prefer-await-to-callbacks, promise/prefer-await-to-then -- testing
    ok(load(NS, 'promise/reject')(42).then(null, error => error) instanceof Promise);
    ok(load(NS, 'promise/resolve')(42) instanceof Promise);
    ok(load(NS, 'promise/try')(() => 42) instanceof Promise);
    ok(load(NS, 'promise/with-resolvers')().promise instanceof load(NS, 'promise'));
    ok(load(NS, 'promise/catch')(new Promise(resolve => resolve), it => it) instanceof Promise);
    ok(load(NS, 'promise/finally')(new Promise(resolve => resolve), it => it) instanceof Promise);
    ok(load(NS, 'promise/prototype/catch').call(new Promise(resolve => resolve), it => it) instanceof Promise);
    ok(load(NS, 'promise/prototype/finally').call(new Promise(resolve => resolve), it => it) instanceof Promise);
    ok(load(NS, 'map') === Map);
    ok(load(NS, 'set') === Set);
    ok(load(NS, 'weak-map') === WeakMap);
    ok(load(NS, 'weak-set') === WeakSet);
    ok(load(NS, 'promise') === Promise);
    ok(load(NS, 'is-iterable')([]));
    ok(typeof load(NS, 'get-iterator-method')([]) == 'function');
    ok('next' in load(NS, 'get-iterator')([]));
    ok('Map' in load(NS));
    ok(typeof load(NS, 'iterator/constructor') == 'function');
    ok(typeof load(NS, 'iterator/chunks') == 'function');
    ok(load(NS, 'iterator/concat')([2]).next().value === 2);
    ok(typeof load(NS, 'iterator/from') == 'function');
    ok(typeof load(NS, 'iterator/drop') == 'function');
    ok(typeof load(NS, 'iterator/every') == 'function');
    ok(typeof load(NS, 'iterator/filter') == 'function');
    ok(typeof load(NS, 'iterator/find') == 'function');
    ok(typeof load(NS, 'iterator/flat-map') == 'function');
    ok(typeof load(NS, 'iterator/for-each') == 'function');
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
    ok(typeof load(NS, 'iterator/prototype/drop') == 'function');
    ok(typeof load(NS, 'iterator/prototype/every') == 'function');
    ok(typeof load(NS, 'iterator/prototype/filter') == 'function');
    ok(typeof load(NS, 'iterator/prototype/find') == 'function');
    ok(typeof load(NS, 'iterator/prototype/flat-map') == 'function');
    ok(typeof load(NS, 'iterator/prototype/for-each') == 'function');
    ok(typeof load(NS, 'iterator/prototype/map') == 'function');
    ok(typeof load(NS, 'iterator/prototype/reduce') == 'function');
    ok(typeof load(NS, 'iterator/prototype/some') == 'function');
    ok(typeof load(NS, 'iterator/prototype/take') == 'function');
    ok(typeof load(NS, 'iterator/prototype/to-array') == 'function');
    ok(typeof load(NS, 'iterator') == 'function');
    ok(new (load(NS, 'syntax-error/constructor'))(1, { cause: 7 }).cause === 7);
    ok(new (load(NS, 'syntax-error'))(1, { cause: 7 }).cause === 7);
    ok(load(NS, 'syntax-error/is-error')(new Error()));
    ok(load(NS, 'syntax-error') === SyntaxError);
    ok(new (load(NS, 'suppressed-error/constructor'))(1, 2).suppressed === 2);
    ok(new (load(NS, 'suppressed-error'))(1, 2).suppressed === 2);
    ok(new (load(NS, 'type-error/constructor'))(1, { cause: 7 }).cause === 7);
    ok(new (load(NS, 'type-error'))(1, { cause: 7 }).cause === 7);
    ok(load(NS, 'type-error/is-error')(new Error()));
    ok(load(NS, 'type-error') === TypeError);
    ok(new (load(NS, 'uri-error/constructor'))(1, { cause: 7 }).cause === 7);
    ok(new (load(NS, 'uri-error'))(1, { cause: 7 }).cause === 7);
    ok(load(NS, 'uri-error/is-error')(new Error()));
    ok(load(NS, 'uri-error') === URIError);
    ok(typeof load(NS, 'disposable-stack/constructor') == 'function');
    ok(typeof load(NS, 'disposable-stack') == 'function');
    ok(load(NS, 'symbol/async-dispose'));
    ok(load(NS, 'symbol/dispose'));
    load(NS, 'async-iterator');
    ok(typeof load(NS, 'async-disposable-stack') == 'function');
    ok(typeof load(NS, 'async-disposable-stack/constructor') == 'function');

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
  }

  for (const NS of ['stable', 'actual', 'full']) {
    ok(load(NS, 'atob')('Zg==') === 'f');
    ok(load(NS, 'btoa')('f') === 'Zg==');
    const DOMException = load(NS, 'dom-exception/constructor');
    const exception = new DOMException('message', 'SyntaxError');
    ok(exception.name === 'SyntaxError');
    ok(exception.message === 'message');
    ok(exception.code === 12);
    ok(typeof load(NS, 'dom-exception') == 'function');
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
    ok(typeof load(NS, 'set-immediate') == 'function');
    ok(load(NS, 'structured-clone')(42) === 42);
    ok(typeof load(NS, 'clear-immediate') == 'function');
    ok(typeof load(NS, 'queue-microtask') == 'function');
    const URL = load(NS, 'url/constructor');
    ok(typeof URL == 'function');
    ok(load(NS, 'url/can-parse')('a:b') === true);
    ok(load(NS, 'url/parse')('a:b').href === 'a:b');
    load(NS, 'url/to-json');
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
    ok(load(NS, 'promise/all-keyed')({}) instanceof Promise);
    ok(load(NS, 'promise/all-settled-keyed')({}) instanceof Promise);
  }

  for (const NS of ['full']) {
    const Map = load(NS, 'map');
    const Set = load(NS, 'set');
    const WeakMap = load(NS, 'weak-map');
    const WeakSet = load(NS, 'weak-set');
    ok(typeof load(NS, 'array/filter-reject') == 'function');
    ok(typeof load(NS, 'array/is-template-object') == 'function');
    ok(typeof load(NS, 'array/unique-by') == 'function');
    ok(typeof load(NS, 'array/prototype/filter-reject') == 'function');
    ok(typeof load(NS, 'array/prototype/unique-by') == 'function');
    ok(typeof load(NS, 'async-iterator/constructor') == 'function');
    ok(typeof load(NS, 'async-iterator/from') == 'function');
    ok(typeof load(NS, 'async-iterator/drop') == 'function');
    ok(typeof load(NS, 'async-iterator/every') == 'function');
    ok(typeof load(NS, 'async-iterator/filter') == 'function');
    ok(typeof load(NS, 'async-iterator/find') == 'function');
    ok(typeof load(NS, 'async-iterator/flat-map') == 'function');
    ok(typeof load(NS, 'async-iterator/for-each') == 'function');
    ok(typeof load(NS, 'async-iterator/map') == 'function');
    ok(typeof load(NS, 'async-iterator/reduce') == 'function');
    ok(typeof load(NS, 'async-iterator/some') == 'function');
    ok(typeof load(NS, 'async-iterator/take') == 'function');
    ok(typeof load(NS, 'async-iterator/to-array') == 'function');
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
    ok(load(NS, 'function/demethodize')([].slice)([1, 2, 3], 1)[0] === 2);
    ok(load(NS, 'function/prototype/demethodize').call([].slice)([1, 2, 3], 1)[0] === 2);
    ok(load(NS, 'iterator/range')(1, 2).next().value === 1);
    ok(typeof load(NS, 'iterator/to-async') == 'function');
    ok(typeof load(NS, 'iterator/windows') == 'function');
    ok(typeof load(NS, 'iterator/prototype/chunks') == 'function');
    ok(load(NS, 'iterator/prototype/includes').call([1, 2].values(), 2) === true);
    ok(load(NS, 'iterator/prototype/join').call([1, 2].values()) === '1,2');
    ok(typeof load(NS, 'iterator/prototype/windows') == 'function');
    ok(typeof load(NS, 'iterator/prototype/to-async') == 'function');
    ok(load(NS, 'map/from')([[1, 2], [3, 4]]) instanceof Map);
    ok(load(NS, 'map/of')([1, 2], [3, 4]) instanceof Map);
    ok(load(NS, 'number/clamp')(6, 2, 4) === 4);
    ok(load(NS, 'number/prototype/clamp').call(6, 2, 4) === 4);
    ok(typeof load(NS, 'object/keys-length') == 'function');
    ok(load(NS, 'promise/all-keyed')({}) instanceof Promise);
    ok(load(NS, 'promise/all-settled-keyed')({}) instanceof Promise);
    ok(load(NS, 'set/from')([1, 2, 3, 2, 1]) instanceof Set);
    ok(load(NS, 'set/of')(1, 2, 3, 2, 1) instanceof Set);
    ok(load(NS, 'string/cooked')`a${ 1 }b` === 'a1b');
    ok(load(NS, 'string/dedent')`
      a${ 1 }b
    ` === 'a1b');
    ok(load(NS, 'symbol/custom-matcher'));
    ok(load(NS, 'symbol/is-registered-symbol')(1) === false);
    ok(load(NS, 'symbol/is-well-known-symbol')(1) === false);
    ok(load(NS, 'symbol/metadata'));
    ok(load(NS, 'weak-map/from')([[{}, 1], [[], 2]]) instanceof WeakMap);
    ok(load(NS, 'weak-map/of')([{}, 1], [[], 2]) instanceof WeakMap);
    ok(load(NS, 'weak-set/from')([{}, []]) instanceof WeakSet);
    ok(load(NS, 'weak-set/of')({}, []) instanceof WeakSet);

    const instanceClamp = load(NS, 'instance/clamp');
    ok(typeof instanceClamp == 'function');
    ok(instanceClamp({}) === undefined);
    ok(typeof instanceClamp(6) == 'function');
    ok(instanceClamp(6).call(6, 2, 4) === 4);

    const instanceDemethodize = load(NS, 'instance/demethodize');
    ok(typeof instanceDemethodize == 'function');
    ok(instanceDemethodize({}) === undefined);
    ok(typeof instanceDemethodize([].slice) == 'function');
    ok(instanceDemethodize([].slice).call([].slice)([1, 2, 3], 1)[0] === 2);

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

    const numberInstanceClamp = load(NS, 'number/instance/clamp');
    ok(typeof numberInstanceClamp == 'function');
    ok(typeof numberInstanceClamp(1) == 'function');

    const arrayInstanceFilterReject = load(NS, 'array/instance/filter-reject');
    ok(typeof arrayInstanceFilterReject == 'function');
    ok(typeof arrayInstanceFilterReject([]) == 'function');
    ok(arrayInstanceFilterReject([]).call([1, 2, 3], it => it > 1).length === 1);

    const arrayInstanceUniqueBy = load(NS, 'array/instance/unique-by');
    ok(typeof arrayInstanceUniqueBy == 'function');
    ok(typeof arrayInstanceUniqueBy([]) == 'function');
  }

  load('proposals/accessible-object-hasownproperty');
  load('proposals/array-filtering');
  load('proposals/array-find-from-last');
  load('proposals/array-flat-map');
  load('proposals/array-from-async');
  load('proposals/array-grouping');
  load('proposals/array-includes');
  load('proposals/array-is-template-object');
  load('proposals/array-unique');
  load('proposals/array-buffer-base64');
  load('proposals/array-buffer-transfer');
  load('proposals/async-iteration');
  load('proposals/async-iterator-helpers');
  load('proposals/await-dictionary');
  load('proposals/change-array-by-copy');
  load('proposals/collection-of-from');
  load('proposals/data-view-get-set-uint8-clamped');
  load('proposals/decorator-metadata');
  load('proposals/error-cause');
  load('proposals/explicit-resource-management');
  load('proposals/extractors');
  load('proposals/float16');
  load('proposals/function-demethodize');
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
  load('proposals/math-clamp');
  load('proposals/map-upsert');
  load('proposals/math-sum');
  load('proposals/object-from-entries');
  load('proposals/object-getownpropertydescriptors');
  load('proposals/object-keys-length');
  load('proposals/object-values-entries');
  load('proposals/pattern-matching');
  load('proposals/promise-all-keyed');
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

  for (const key in entries) {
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
  ok('next' in load(NS, 'string/match-all')('a', /./g));
  ok(typeof load(NS, 'array-buffer') == 'function');
  ok(typeof load(NS, 'array-buffer/constructor') == 'function');
  ok(typeof load(NS, 'array-buffer/is-view') == 'function');
  load(NS, 'array-buffer/slice');
  load(NS, 'array-buffer/detached');
  load(NS, 'array-buffer/transfer');
  load(NS, 'array-buffer/transfer-to-fixed-length');
  ok(typeof load(NS, 'data-view/constructor') == 'function');
  load(NS, 'data-view/get-float16');
  load(NS, 'data-view/set-float16');
  ok(typeof load(NS, 'data-view') == 'function');
  ok(typeof load(NS, 'typed-array/int8-array') == 'function');
  ok(typeof load(NS, 'typed-array/uint8-array') == 'function');
  ok(typeof load(NS, 'typed-array/uint8-clamped-array') == 'function');
  ok(typeof load(NS, 'typed-array/int16-array') == 'function');
  ok(typeof load(NS, 'typed-array/uint16-array') == 'function');
  ok(typeof load(NS, 'typed-array/int32-array') == 'function');
  ok(typeof load(NS, 'typed-array/uint32-array') == 'function');
  ok(typeof load(NS, 'typed-array/float32-array') == 'function');
  ok(typeof load(NS, 'typed-array/float64-array') == 'function');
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
  ok(load(NS, 'typed-array').Uint32Array === load(NS, 'typed-array/uint32-array'));

  // individual typed array entry points
  const typedArrayCommonMethods = [
    'at', 'copy-within', 'entries', 'every', 'fill', 'filter', 'find', 'find-index',
    'find-last', 'find-last-index', 'for-each', 'from', 'includes', 'index-of',
    'iterator', 'join', 'keys', 'last-index-of', 'map', 'of', 'reduce', 'reduce-right',
    'reverse', 'set', 'slice', 'some', 'sort', 'subarray', 'to-locale-string',
    'to-reversed', 'to-sorted', 'to-string', 'values', 'with',
  ];

  for (const TA of ['float32-array', 'float64-array', 'int8-array', 'int16-array', 'int32-array',
    'uint8-clamped-array', 'uint16-array', 'uint32-array']) {
    ok(typeof load(NS, `${ TA }`) == 'function');
    ok(typeof load(NS, `${ TA }/constructor`) == 'function');
    for (const method of typedArrayCommonMethods) load(NS, `${ TA }/${ method }`);
  }

  // Uint8Array — common + Uint8-only methods
  ok(typeof load(NS, 'uint8-array') == 'function');
  ok(typeof load(NS, 'uint8-array/constructor') == 'function');
  for (const method of typedArrayCommonMethods) load(NS, `uint8-array/${ method }`);
  load(NS, 'uint8-array/from-base64');
  load(NS, 'uint8-array/from-hex');
  load(NS, 'uint8-array/set-from-base64');
  load(NS, 'uint8-array/set-from-hex');
  load(NS, 'uint8-array/to-base64');
  load(NS, 'uint8-array/to-hex');
}

for (const NS of ['full']) {
  load(NS, 'typed-array/filter-reject');
  load(NS, 'typed-array/unique-by');

  // individual typed array esnext methods
  for (const TA of ['float32-array', 'float64-array', 'int8-array', 'int16-array', 'int32-array',
    'uint8-array', 'uint8-clamped-array', 'uint16-array', 'uint32-array']) {
    load(NS, `${ TA }/filter-reject`);
    load(NS, `${ TA }/unique-by`);
  }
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
