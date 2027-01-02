import getBuiltInNodeModule from 'core-js-pure/internals/get-built-in-node-module';
import {
  GLOBAL,
  DESCRIPTORS,
  NODE,
  BUN,
  BUN_VERSION,
  DENO,
  DENO_VERSION,
  FIREFOX_LEGACY_PROXY,
  FIREFOX_SPLIT_OWN_KEYS,
  REDEFINABLE_PROTO,
  V8_PROTO_READ_BUG,
} from '../helpers/constants.js';
import { createIterable, nativeSubclass, timeLimitedPromise } from '../helpers/helpers.js';

const { create, defineProperty, getPrototypeOf, getOwnPropertyDescriptor } = Object;

const { Proxy, __karma__: karma } = GLOBAL;

const USV_STRINGS = [
  ['\uD800', '\uFFFD'],
  ['\uDBFF', '\uFFFD'],
  ['\uDC00', '\uFFFD'],
  ['\uDFFF', '\uFFFD'],
  ['a\uD800b', 'a\uFFFDb'],
  ['\uDC00\uD800', '\uFFFD\uFFFD'],
  ['\uD800\uD800\uDC00', '\uFFFD\uD800\uDC00'],
  ['\uD800\uDC00', '\uD800\uDC00'],
  ['\uDBFF\uDFFF', '\uDBFF\uDFFF'],
];

const DENO_PATCH = DENO_VERSION ? +GLOBAL.Deno.version.deno.split('.', 3)[2] : 0;
const nodeVersion = NODE ? GLOBAL.process.versions.node.split('.') : [];
const NODE_VERSION = NODE ? nodeVersion[0] * 100 + +nodeVersion[1] : 0;
// The native `URL` and `URLSearchParams` are used in Node 18.20, 20.12+, 21.7+ and 22+.
const NODE_NATIVE = !DENO_VERSION
  && (NODE_VERSION >= 1820 && NODE_VERSION < 1900 || NODE_VERSION >= 2012 && NODE_VERSION < 2100 || NODE_VERSION >= 2107);
// Node 18.18-18.20.8, 20.2-20.11.1 and 21.0-21.6.2 lose deletions after coercion updates a bound URL.
// Fixed in 20.12 and 21.7: https://github.com/nodejs/node/pull/51520
// The polyfill is used in the affected releases of Node 20 and 21.
const NODE_DELETE_BOUND = NODE_NATIVE && NODE_VERSION < 1900;
// Node 24.16+ (24.x) and 26.1+ capture the list length before converting value; also fails in 27 alpha.
// Regression introduced by https://github.com/nodejs/node/pull/62266
const NODE_DELETE_VALUE = !DENO_VERSION && (NODE_VERSION >= 2416 && NODE_VERSION < 2500 || NODE_VERSION >= 2601);
// Native Node 20.12+ (20.x), 21.7+ (21.x), 22 and 23 drop trailing spaces of an opaque path on any update of bound parameters
// of a URL without a fragment, even when the query remains: it is removed at once, which strips them, and written back lazily.
// Regression introduced by https://github.com/nodejs/node/pull/51520
// Not observable from 24.0, where opaque paths cannot end in unescaped spaces: https://github.com/whatwg/url/pull/844
const NODE_OPAQUE_PATH_SPACES = NODE_NATIVE && NODE_VERSION >= 2012 && NODE_VERSION < 2400;
const CHROMIUM_VERSION = +(/(?:Chrome|Chromium)\/(\d+)(?!.*Edge\/)/.exec(GLOBAL.navigator?.userAgent)?.[1] || 0);
// Deno 1.15.0-2.7.14: https://github.com/denoland/deno/pull/12336
// Fixed in 2.8.0: https://github.com/denoland/deno/pull/34119
// The polyfill is used below Deno 1.44.
const DENO_RECORD_SYMBOLS = DENO_VERSION >= 144 && DENO_VERSION < 208;
// Native Deno 1.44-2.7.14 takes a primitive result of the iterator of an inner pair as an object,
// except `undefined` and `null`; fixed in 2.8.0.
const DENO_ITERATOR_RESULT = DENO_RECORD_SYMBOLS;
const FIREFOX_VERSION = +(/Firefox\/(\d+)/.exec(GLOBAL.navigator?.userAgent)?.[1] || 0);
// Firefox 33-34 `propertyIsEnumerable` skips the `getOwnPropertyDescriptor` trap of proxies for missing keys; fixed in Firefox 35.
// https://bugzilla.mozilla.org/show_bug.cgi?id=1066834
const FIREFOX_PROXY_ENUMERABLE = FIREFOX_VERSION >= 33 && FIREFOX_VERSION < 35;

// Node 18.17+ (18.x), 19.9+ and 20+ validate pair lengths before completing conversion.
// https://github.com/nodejs/node/pull/47190
const NODE_SEQUENCE_EARLY = NODE_NATIVE;
// Deno 2.8.0-2.9.7 copies inner iterables before conversion and validates each pair too early.
// Regression introduced by https://github.com/denoland/deno/pull/34119
const DENO_SEQUENCE_COPY = DENO_VERSION >= 208;
const safariVersion = /Version\/(\d+)(?:\.(\d+))?/.exec(GLOBAL.navigator?.userAgent)
  || /(?:iPad|iPhone|iPod).*OS (\d+)(?:_(\d+))?/.exec(GLOBAL.navigator?.userAgent);
const SAFARI_VERSION = +(safariVersion?.[1] || 0);
// The native `URLSearchParams` is used from Safari 15.4.
const SAFARI_NATIVE = SAFARI_VERSION > 15 || SAFARI_VERSION === 15 && +(safariVersion?.[2] || 0) >= 4;
// Bun 0.2.0-1.0.3 uses the polyfill because of the origin of blob URLs.
const BUN_NATIVE = BUN_VERSION > 0 && (BUN_VERSION < 2000 || BUN_VERSION >= 1000004);
// Native Node 10-27 alpha, Bun 0.1.1-1.4.4 and Safari 14.1-26.6.2 close iterators on conversion errors.
// Current Web IDL does not close them; changing this is discussed in:
// https://github.com/whatwg/webidl/issues/895
// https://github.com/whatwg/webidl/pull/1662
const SEQUENCE_ITERATOR_CLOSE = NODE_SEQUENCE_EARLY || BUN_NATIVE || SAFARI_NATIVE;
// Native Safari 15.4-27.0.1 and Bun 0.1.1-1.4.4 keep exhausted iterators done.
// Bun: https://github.com/oven-sh/bun/issues/48347
// Related WebKit behavior: https://bugs.webkit.org/show_bug.cgi?id=157453
// Native Deno 1.2-1.11.1 did the same; fixed in 1.11.2: https://github.com/denoland/deno/pull/11005
const ITERATORS_STAY_DONE = BUN_NATIVE || SAFARI_NATIVE;
// Native Bun 1.1.43-1.3.14 does not convert names to USVString in `get`, `getAll` and `has`
const BUN_LOOKUP_NAMES_NOT_USV = BUN_VERSION >= 1001043 && BUN_VERSION < 1004000;

// --- Defects of the natives that the polyfill replaces ---
// Safari 14.0 and iOS 14.0.x throw on `new URL(url, undefined)`: https://bugs.webkit.org/show_bug.cgi?id=215734
// Safari 14.0.1-14.1.2 ignores symbol keys; fixed in Safari 15.
// https://bugs.webkit.org/show_bug.cgi?id=223231
// Safari 14.0.1-14.1 sends a native `URLSearchParams` body of `XMLHttpRequest` and `sendBeacon` as text/plain
// and stringifies it; Safari 15.1 passes: https://bugs.webkit.org/show_bug.cgi?id=227477
// Chrome 67-87 / Edge 79-87 sends a native `URLSearchParams` body of `sendBeacon` as text/plain; fixed in Chrome / Edge 88.
// https://issues.chromium.org/issues/41335051
// Deno 1.3.0-1.4.5 emits %0 instead of %00; updating a bound URL can then throw.
// https://github.com/denoland/deno/issues/7888
// Fixed in 1.4.6: https://github.com/denoland/deno/pull/7905
// Deno 1.2-1.11.1 lacks USVString conversion in sequence / record input and methods: https://github.com/denoland/deno/pull/11005
// Deno 1.2-1.10.2 leaves raw surrogates in string input or throws; fixed in 1.10.3.
// https://github.com/denoland/deno/pull/10156
// Deno 1.11.2 incorrectly uses ByteString for sequence and record initializers; fixed in 1.11.3.
// https://github.com/denoland/deno/pull/11101
// Deno 1.14.3 reads and converts record values twice; fixed in 1.15.0.
// https://github.com/denoland/deno/pull/12286
// https://github.com/denoland/deno/pull/12336
// Node 10-16.16 and 17.0-17.3 do not merge converted record keys; fixed in 16.17 and 17.4.
// https://github.com/nodejs/node/pull/41197
// Node 16.17-16.20, 17.4-18.16 and 19 drop own keys shadowing Object.prototype.
// Fixed in 18.17 and 20.0: https://github.com/nodejs/node/pull/47415
// Chrome 67-115 / Edge 79-115 corrupt U+10FFFF in string input; fixed in Chromium 116.
// https://crbug.com/1416021
// Native Safari on iOS 14.3-14.4 does not merge converted record keys; fixed in iOS 14.5.
// https://bugs.webkit.org/show_bug.cgi?id=217612
// Deno 1.2.0-1.11.1 rejects custom inner iterables; fixed in 1.11.2.
// https://github.com/denoland/deno/pull/11005
// Deno 1.2.0-1.7.5 reads both array elements before converting the first one; fixed in 1.8.0.
// https://github.com/denoland/deno/pull/9276
// Chrome 67-76 ignores elements appended during conversion; fixed in Chrome 77.
// https://crbug.com/977305
// Firefox 57-73 throws a DOMException named TypeError; fixed in Firefox 74.
// https://bugzilla.mozilla.org/show_bug.cgi?id=1609866
// Property changes also fail in Deno 1.14.3: https://github.com/denoland/deno/pull/12286

QUnit.test('URLSearchParams', assert => {
  assert.isFunction(URLSearchParams);
  assert.arity(URLSearchParams, 0);
  assert.name(URLSearchParams, 'URLSearchParams');
  // Deno 1.x implements this API in JavaScript without native-looking source strings.
  if (!NODE && !DENO) assert.looksNative(URLSearchParams);

  assert.same(String(new URLSearchParams()), '');
  assert.same(String(new URLSearchParams('')), '');
  assert.same(String(new URLSearchParams('a=b')), 'a=b');
  assert.same(String(new URLSearchParams(new URLSearchParams('a=b'))), 'a=b');
  assert.same(String(new URLSearchParams([])), '');
  assert.same(String(new URLSearchParams([[1, 2], ['a', 'b']])), '1=2&a=b');
  // Deno 1.10 rejects custom iterable pairs; the pure implementation covers this case.
  assert.same(String(new URLSearchParams(createIterable([createIterable(['a', 'b']), createIterable(['c', 'd'])]))), 'a=b&c=d');
  assert.same(String(new URLSearchParams({})), '');
  assert.same(String(new URLSearchParams({ 1: 2, a: 'b' })), '1=2&a=b');

  assert.same(String(new URLSearchParams('?a=b')), 'a=b', 'leading ? should be ignored');
  assert.same(String(new URLSearchParams('??a=b')), '%3Fa=b');

  // a lone surrogate is percent-encoded as U+FFFD, https://encoding.spec.whatwg.org/#utf-8-encoder
  assert.same(String(new URLSearchParams([['k', 'a\uD800b']])), 'k=a%EF%BF%BDb', 'lone surrogate in a value');
  assert.same(String(new URLSearchParams([['a\uD800b', 'v']])), 'a%EF%BF%BDb=v', 'lone surrogate in a key');
  assert.same(String(new URLSearchParams([['k', '\uDC00\uD800']])), 'k=%EF%BF%BD%EF%BF%BD', 'reversed surrogates');
  assert.same(String(new URLSearchParams([['k', '\uD83D\uDE00']])), 'k=%F0%9F%98%80', 'surrogate pair is kept');
  // '\u00ED\u00A0\u0080' in native Chrome 67
  assert.same(new URLSearchParams('a=%ED%A0%80').get('a'), '\uFFFD\uFFFD\uFFFD', 'percent-encoded surrogate decodes to U+FFFD');
  assert.same(String(new URLSearchParams('?')), '');
  assert.same(String(new URLSearchParams('??')), '%3F=');

  assert.same(String(new URLSearchParams('a=b c')), 'a=b+c');
  assert.same(String(new URLSearchParams('a=b&b=c&a=d')), 'a=b&b=c&a=d');

  assert.same(String(new URLSearchParams('a==')), 'a=%3D');
  assert.same(String(new URLSearchParams('a=b=')), 'a=b%3D');
  assert.same(String(new URLSearchParams('a=b=c')), 'a=b%3Dc');
  assert.same(String(new URLSearchParams('a==b')), 'a=%3Db');

  let params = new URLSearchParams('a=b');
  assert.true(params.has('a'), 'search params object has name "a"');
  assert.false(params.has('b'), 'search params object has not got name "b"');

  params = new URLSearchParams('a=b&c');
  assert.true(params.has('a'), 'search params object has name "a"');
  assert.true(params.has('c'), 'search params object has name "c"');

  params = new URLSearchParams('&a&&& &&&&&a+b=& c&m%c3%b8%c3%b8');
  assert.true(params.has('a'), 'search params object has name "a"');
  assert.true(params.has('a b'), 'search params object has name "a b"');
  assert.true(params.has(' '), 'search params object has name " "');
  assert.false(params.has('c'), 'search params object did not have the name "c"');
  assert.true(params.has(' c'), 'search params object has name " c"');
  assert.true(params.has('møø'), 'search params object has name "møø"');

  params = new URLSearchParams('a=b+c');
  assert.same(params.get('a'), 'b c', 'parse +');
  params = new URLSearchParams('a+b=c');
  assert.same(params.get('a b'), 'c', 'parse +');

  params = new URLSearchParams('a=b c');
  assert.same(params.get('a'), 'b c', 'parse " "');
  params = new URLSearchParams('a b=c');
  assert.same(params.get('a b'), 'c', 'parse " "');

  params = new URLSearchParams('a=b%20c');
  assert.same(params.get('a'), 'b c', 'parse %20');
  params = new URLSearchParams('a%20b=c');
  assert.same(params.get('a b'), 'c', 'parse %20');

  params = new URLSearchParams('a=b\0c');
  assert.same(params.get('a'), 'b\0c', 'parse \\0');
  params = new URLSearchParams('a\0b=c');
  assert.same(params.get('a\0b'), 'c', 'parse \\0');

  params = new URLSearchParams('a=b%00c');
  assert.same(params.get('a'), 'b\0c', 'parse %00');
  params = new URLSearchParams('a%00b=c');
  assert.same(params.get('a\0b'), 'c', 'parse %00');

  params = new URLSearchParams('a=b\u2384');
  assert.same(params.get('a'), 'b\u2384', 'parse \u2384');
  params = new URLSearchParams('a\u2384b=c');
  assert.same(params.get('a\u2384b'), 'c', 'parse \u2384');

  params = new URLSearchParams('a=b%e2%8e%84');
  assert.same(params.get('a'), 'b\u2384', 'parse %e2%8e%84');
  params = new URLSearchParams('a%e2%8e%84b=c');
  assert.same(params.get('a\u2384b'), 'c', 'parse %e2%8e%84');

  params = new URLSearchParams('a=b\uD83D\uDCA9c');
  assert.same(params.get('a'), 'b\uD83D\uDCA9c', 'parse \uD83D\uDCA9');
  params = new URLSearchParams('a\uD83D\uDCA9b=c');
  assert.same(params.get('a\uD83D\uDCA9b'), 'c', 'parse \uD83D\uDCA9');

  params = new URLSearchParams('a=b%f0%9f%92%a9c');
  assert.same(params.get('a'), 'b\uD83D\uDCA9c', 'parse %f0%9f%92%a9');
  params = new URLSearchParams('a%f0%9f%92%a9b=c');
  assert.same(params.get('a\uD83D\uDCA9b'), 'c', 'parse %f0%9f%92%a9');

  params = new URLSearchParams();
  params.set('query', '+15555555555');
  assert.same(params.toString(), 'query=%2B15555555555');
  assert.same(params.get('query'), '+15555555555', 'parse encoded +');
  params = new URLSearchParams(params.toString());
  assert.same(params.get('query'), '+15555555555', 'parse encoded +');

  params = new URLSearchParams('b=%2sf%2a');
  assert.same(params.get('b'), '%2sf*', 'parse encoded %2sf%2a');
  // Native Node 10-11, 12 < 12.19.0, 13 and 14 < 14.10.0 mishandle the invalid percent prefix.
  // https://github.com/nodejs/node/pull/35013
  params = new URLSearchParams('b=%%2a');
  assert.same(params.get('b'), '%*', 'parse encoded b=%%2a');

  assert.same(String(new URLSearchParams('%25')), '%25=');
  assert.same(String(new URLSearchParams('%4')), '%254=');

  // invalid UTF-8 is decoded byte by byte in Chrome 67
  if (String(new URLSearchParams('%C2')) === '%EF%BF%BD=') {
    assert.same(String(new URLSearchParams('%C2')), '%EF%BF%BD=');
    assert.same(String(new URLSearchParams('%F0%9F%D0%90')), '%EF%BF%BD%D0%90=');
    assert.same(String(new URLSearchParams('%C3%ZZ')), '%EF%BF%BD%25ZZ=', 'invalid hex in continuation byte preserved');

    // overlong UTF-8 encodings
    assert.same(String(new URLSearchParams('%C0%AF')), '%EF%BF%BD%EF%BF%BD=', 'overlong 2-byte slash');
    assert.same(String(new URLSearchParams('%C0%80')), '%EF%BF%BD%EF%BF%BD=', 'overlong 2-byte NUL');
    assert.same(String(new URLSearchParams('%E0%80%AF')), '%EF%BF%BD%EF%BF%BD%EF%BF%BD=', 'overlong 3-byte slash');
    assert.same(String(new URLSearchParams('%F0%80%80%AF')), '%EF%BF%BD%EF%BF%BD%EF%BF%BD%EF%BF%BD=', 'overlong 4-byte slash');

    // surrogate codepoints encoded in UTF-8
    assert.same(String(new URLSearchParams('%ED%A0%80')), '%EF%BF%BD%EF%BF%BD%EF%BF%BD=', 'UTF-8 encoded U+D800');
    assert.same(String(new URLSearchParams('%ED%BF%BF')), '%EF%BF%BD%EF%BF%BD%EF%BF%BD=', 'UTF-8 encoded U+DFFF');

    // incomplete sequences with out-of-range continuation bytes per WHATWG encoding spec
    assert.same(String(new URLSearchParams('%ED%A0')), '%EF%BF%BD%EF%BF%BD=', 'incomplete surrogate: ED A0');
    assert.same(String(new URLSearchParams('%E0%80')), '%EF%BF%BD%EF%BF%BD=', 'incomplete overlong 3-byte: E0 80');
    assert.same(String(new URLSearchParams('%F0%80%80')), '%EF%BF%BD%EF%BF%BD%EF%BF%BD=', 'incomplete overlong 4-byte: F0 80 80');
    assert.same(String(new URLSearchParams('%F4%90')), '%EF%BF%BD%EF%BF%BD=', 'incomplete out-of-range 4-byte: F4 90');
  }

  const nonASCIIKey = 'd\u1234';
  const testData = [
    { input: '?a=%', output: [['a', '%']], name: 'handling %' },
    { input: { '+': '%C2' }, output: [['+', '%C2']], name: 'object with +' },
    { input: { c: 'x', a: '?' }, output: [['c', 'x'], ['a', '?']], name: 'object with two keys' },
    { input: [['c', 'x'], ['a', '?']], output: [['c', 'x'], ['a', '?']], name: 'array with two keys' },
    {
      input: { 'a\0b': '42', 'c\uD83D': '23', [nonASCIIKey]: 'foo' },
      output: [['a\0b', '42'], ['c\uFFFD', '23'], ['d\u1234', 'foo']],
      name: 'object with NULL, non-ASCII, and surrogate keys',
    },
  ];

  for (const { input, output, name } of testData) {
    params = new URLSearchParams(input);
    let i = 0;
    params.forEach((value, key) => {
      const [reqKey, reqValue] = output[i++];
      assert.same(key, reqKey, `construct with ${ name }`);
      assert.same(value, reqValue, `construct with ${ name }`);
    });
    assert.same(i, output.length, `construct with ${ name }`);
  }

  // https://github.com/oven-sh/bun/issues/9253
  if (!BUN || !BUN_NATIVE) assert.throws(() => {
    URLSearchParams('');
  }, 'throws w/o `new`');

  assert.throws(() => {
    new URLSearchParams([[1, 2, 3]]);
  }, 'sequence elements must be pairs #1');

  assert.throws(() => {
    new URLSearchParams([createIterable([createIterable([1, 2, 3])])]);
  }, 'sequence elements must be pairs #2');

  assert.throws(() => {
    new URLSearchParams([[1]]);
  }, 'sequence elements must be pairs #3');

  assert.throws(() => {
    new URLSearchParams([createIterable([createIterable([1])])]);
  }, 'sequence elements must be pairs #4');
});

QUnit.test('URLSearchParams sequence element conversion order', assert => {
  for (const length of [0, 1, 2, 3, 4]) {
    const log = [];
    const expected = [];
    let index = 0;
    let returnCalls = 0;
    const pair = createIterable([], {
      next() {
        const current = index++;
        log.push(`next ${ current }`);
        return {
          done: current === length,
          value: {
            toString() {
              log.push(`string ${ current }`);
              return String(current);
            },
          },
        };
      },
      return() {
        returnCalls++;
        return {};
      },
    });
    if (length === 2) assert.same(String(new URLSearchParams([pair])), '0=1', 'constructs a pair');
    else assert.throws(() => new URLSearchParams([pair]), TypeError, `rejects length ${ length }`);
    for (let i = 0; i < length; i++) expected.push(`next ${ i }`, `string ${ i }`);
    expected.push(`next ${ length }`);
    if (!DENO_SEQUENCE_COPY || length === 0) assert.arrayEqual(log, expected, `converts each element before advancing, length ${ length }`);
    assert.same(returnCalls, 0, 'exhausts the inner sequence without closing it');
  }
});

QUnit.test('URLSearchParams sequence conversion before pair validation', assert => {
  for (const length of [0, 1, 3]) {
    const log = [];
    const first = [];
    const expected = [];
    let returnCalls = 0;
    for (let i = 0; i < length; i++) {
      first.push({
        toString() {
          log.push(i);
          return String(i);
        },
      });
      expected.push(i);
    }
    const second = [{
      toString() {
        log.push('later');
        return 'key';
      },
    }, 'value'];
    const init = createIterable([createIterable(first), createIterable(second)], {
      return() {
        returnCalls++;
        return {};
      },
    });
    assert.throws(() => new URLSearchParams(init), TypeError, 'rejects a malformed pair');
    expected.push('later');
    if (!(NODE_SEQUENCE_EARLY || DENO_SEQUENCE_COPY)) assert.arrayEqual(log, expected, 'converts later pairs before checking lengths');
    if (!NODE_SEQUENCE_EARLY) assert.same(returnCalls, 0, 'exhausts the outer sequence without closing it');
  }

  const error = new Error('conversion');
  let calls = 0;
  const later = {
    toString() {
      calls++;
      throw error;
    },
  };
  if (!(NODE_SEQUENCE_EARLY || DENO_SEQUENCE_COPY)) {
    assert.throws(() => new URLSearchParams([[], [later, 'value']]), error, 'conversion error precedes pair length validation');
    assert.same(calls, 1, 'converts a later pair even after an empty pair');
  }
});

QUnit.test('URLSearchParams sequence array element conversion', assert => {
  for (const length of [1, 2, 3]) {
    const pair = [];
    const log = [];
    const expected = [];
    for (let i = 0; i < length; i++) {
      pair.push({
        toString() {
          log.push(i);
          return String(i);
        },
      });
      expected.push(i);
    }
    if (length === 2) assert.same(String(new URLSearchParams([pair])), '0=1', 'constructs an array pair');
    else assert.throws(() => new URLSearchParams([pair]), TypeError, 'rejects a malformed array pair');
    if (!NODE_SEQUENCE_EARLY || length === 2) assert.arrayEqual(log, expected, 'converts all array elements before checking the length');
  }

  const pair = [{
    toString() {
      pair[1] = 'changed';
      return 'key';
    },
  }, 'old'];
  if (!DENO_SEQUENCE_COPY) assert.same(String(new URLSearchParams([pair])), 'key=changed', 'reads the next element after converting the previous one');
  let calls = 0;
  const extra = {
    toString() {
      calls++;
      return 'extra';
    },
  };
  const growing = [{
    toString() {
      growing.push(extra);
      return 'key';
    },
  }, 'value'];
  if (!(NODE_SEQUENCE_EARLY || DENO_SEQUENCE_COPY)) {
    assert.throws(() => new URLSearchParams([growing]), TypeError, 'observes elements appended during conversion');
    assert.same(calls, 1, 'converts an appended element before checking the length');
  }
});

QUnit.test('URLSearchParams sequence conversion errors', assert => {
  for (const stage of ['next', 'done', 'value', 'string']) {
    if (!DESCRIPTORS && (stage === 'done' || stage === 'value')) continue;
    const error = new Error(stage);
    let nextCalls = 0;
    let innerReturns = 0;
    let outerReturns = 0;
    function fail() { throw error; }
    const pair = createIterable([], {
      next() {
        nextCalls++;
        if (stage === 'next') throw error;
        const step = { done: nextCalls > 2, value: stage === 'string' ? { toString: fail } : 'value' };
        if (stage === 'done' || stage === 'value') defineProperty(step, stage, { get: fail });
        return step;
      },
      return() {
        innerReturns++;
        return {};
      },
    });
    const init = createIterable([pair], {
      return() {
        outerReturns++;
        return {};
      },
    });
    assert.throws(() => new URLSearchParams(init), error, `propagates ${ stage } error`);
    if (!DENO_SEQUENCE_COPY || stage !== 'string') assert.same(nextCalls, 1, 'does not advance after an error');
    if (!SEQUENCE_ITERATOR_CLOSE || stage !== 'string') assert.same(innerReturns, 0, 'does not close the inner iterator');
    if (!SEQUENCE_ITERATOR_CLOSE) assert.same(outerReturns, 0, 'does not close the outer iterator');
  }
});

QUnit.test('URLSearchParams USVString initializers', assert => {
  for (const [input, expected] of USV_STRINGS) {
    for (const init of [`${ input }=${ input }`, [[input, input]], { [input]: input }]) {
      const entries = [];
      new URLSearchParams(init).forEach((value, key) => entries.push([key, value]));
      assert.arrayEqual(entries, [[expected, expected]], 'initializer keys and values are well-formed');
    }
  }
  const sequence = new URLSearchParams([['\uD800', 'first'], ['\uDC00', 'last']]);
  assert.arrayEqual(sequence.getAll('\uFFFD'), ['first', 'last'], 'sequence entries are not merged');

  const params = new URLSearchParams();
  params.append('\uD800', '\uDC00');
  params.append('\uE000', 'keep');
  params.sort();
  const entries = [];
  params.forEach((value, key) => entries.push([key, value]));
  assert.arrayEqual(entries, [['\uE000', 'keep'], ['\uFFFD', '\uFFFD']], 'sort uses converted keys');
});

QUnit.test('URLSearchParams USVString record collisions', assert => {
  for (const record of [
    { '\uD800': 'first', middle: 'keep', '\uDC00': 'last' },
    { '\uFFFD': 'first', middle: 'keep', '\uDFFF': 'last' },
  ]) {
    const entries = [];
    new URLSearchParams(record).forEach((value, key) => entries.push([key, value]));
    assert.arrayEqual(entries, [['\uFFFD', 'last'], ['middle', 'keep']], 'record collision preserves the first position and last value');
  }

  if (DESCRIPTORS) {
    const log = [];
    const record = {};
    for (const key of ['\uD800', '\uDC00']) defineProperty(record, key, {
      enumerable: true,
      get() {
        log.push(key);
        return {
          toString() {
            log.push('value');
            return key;
          },
        };
      },
    });
    const params = new URLSearchParams(record);
    assert.arrayEqual(log, ['\uD800', 'value', '\uDC00', 'value'], 'all colliding properties are read and converted');
    assert.arrayEqual(params.getAll('\uFFFD'), ['\uFFFD'], 'colliding values are well-formed');
  }

  if (REDEFINABLE_PROTO && !V8_PROTO_READ_BUG) {
    const record = {};
    defineProperty(record, '__proto__', { value: '1', enumerable: true });
    defineProperty(record, '$__proto__', { value: '2', enumerable: true });
    record.a = '3';
    const entries = [];
    new URLSearchParams(record).forEach((value, key) => entries.push([key, value]));
    assert.arrayEqual(entries, [['__proto__', '1'], ['$__proto__', '2'], ['a', '3']], 'record with own __proto__ and $__proto__');
  }
});

QUnit.test('URLSearchParams USVString methods', assert => {
  for (const [input, expected] of USV_STRINGS) {
    let params = new URLSearchParams();
    params.append(input, input);
    assert.same(params.get(expected), expected, 'append converts both arguments');
    if (!BUN_LOOKUP_NAMES_NOT_USV) {
      assert.same(params.get(input), expected, 'get converts its name');
      assert.arrayEqual(params.getAll(input), [expected], 'getAll converts its name');
      assert.true(params.has(input), 'has converts its name');
    }
    assert.true(params.has(expected, input), 'has converts its value');
    if (!BUN_LOOKUP_NAMES_NOT_USV) assert.true(params.has(input, undefined), 'has ignores an undefined value');
    assert.same(params.keys().next().value, expected, 'keys yields converted names');
    assert.same(params.values().next().value, expected, 'values yields converted values');
    assert.arrayEqual(params.entries().next().value, [expected, expected], 'entries yields converted strings');

    params = new URLSearchParams();
    params.append(expected, 'old');
    params.append(expected, 'duplicate');
    params.append('tail', 'keep');
    params.set(input, input);
    assert.arrayEqual(params.getAll(expected), [expected], 'set converts both arguments before matching entries');
    assert.same(params.get('tail'), 'keep', 'set preserves unrelated entries');

    params = new URLSearchParams();
    params.append(expected, expected);
    params.append(expected, 'other');
    params.delete(input, input);
    assert.arrayEqual(params.getAll(expected), ['other'], 'delete converts both arguments');
    params.delete(input);
    assert.false(params.has(expected), 'delete converts its name without a value');

    params = new URLSearchParams();
    params.append(expected, expected);
    params.append(expected, 'other');
    params.delete(input, undefined);
    assert.false(params.has(expected), 'delete ignores an undefined value');
  }
});

QUnit.test('URLSearchParams USVString coercion', assert => {
  for (const method of ['append', 'set']) {
    const log = [];
    const params = new URLSearchParams();
    params[method]({
      toString() {
        log.push('name');
        return '\uD800';
      },
    }, {
      toString() {
        log.push('value');
        return '\uDC00';
      },
    });
    assert.arrayEqual(log, ['name', 'value'], 'arguments are converted once in order');
    assert.same(params.get('\uFFFD'), '\uFFFD', 'object arguments are well-formed');
    const error = new Error('key conversion');
    const throwingName = { toString() { throw error; } };
    const unreadValue = { toString() { assert.avoid(); } };
    assert.throws(() => params[method](throwingName, unreadValue), error, 'abrupt name conversion');
    assert.throws(() => params[method](Symbol('key'), unreadValue), TypeError, 'symbol names throw before value conversion');
    assert.throws(() => params[method]('key', Symbol('value')), TypeError, 'symbol values throw');
  }
});

QUnit.test('URLSearchParams record keys', assert => {
  for (const key of ['constructor', 'hasOwnProperty', 'isPrototypeOf', 'propertyIsEnumerable', 'toLocaleString', 'toString', 'valueOf']) {
    assert.same(String(new URLSearchParams({ [key]: 'value' })), `${ key }=value`, 'own key shadowing Object.prototype');
  }

  const inherited = create({ inherited: 'ignored' });
  inherited.own = 'value';
  assert.same(String(new URLSearchParams(inherited)), 'own=value', 'inherited keys are ignored');
  const nullPrototype = create(null);
  nullPrototype.a = 1;
  assert.same(String(new URLSearchParams(nullPrototype)), 'a=1', 'null prototype');

  const keyOrder = 'qwertyuiopasdfghjklz';
  const ordered = {};
  for (let i = 0; i < keyOrder.length; i++) ordered[keyOrder.charAt(i)] = i;
  let order = '';
  new URLSearchParams(ordered).forEach((value, key) => {
    order += key;
  });
  assert.same(order, keyOrder, 'record key order');

  const symbol = Symbol('key');
  if (!DENO_RECORD_SYMBOLS) assert.throws(() => new URLSearchParams({ [symbol]: 'value' }), TypeError, 'enumerable symbol key');
  assert.throws(() => new URLSearchParams({ [Symbol.iterator]: null, a: 1 }), TypeError, 'enumerable null iterator key');

  if (DESCRIPTORS) {
    let reads = 0;
    const record = { a: 1 };
    defineProperty(record, 'hidden', {
      get() {
        reads++;
        return 'ignored';
      },
    });
    defineProperty(record, symbol, {
      configurable: true,
      get() {
        reads++;
        return 'ignored';
      },
    });
    assert.same(String(new URLSearchParams(record)), 'a=1', 'non-enumerable string and symbol keys are ignored');
    assert.same(reads, 0, 'non-enumerable values are not read');
    defineProperty(record, symbol, { enumerable: true });
    if (!DENO_RECORD_SYMBOLS) {
      assert.throws(() => new URLSearchParams(record), TypeError, 'symbol key conversion throws');
      assert.same(reads, 0, 'key conversion precedes value access');
    }
  }
});

if (DESCRIPTORS && !DENO_RECORD_SYMBOLS) QUnit.test('URLSearchParams record property changes', assert => {
  const record = {};
  defineProperty(record, 'a', {
    enumerable: true,
    get() {
      defineProperty(record, 'b', { enumerable: true });
      defineProperty(record, 'c', { enumerable: false });
      delete record.d;
      record.e = 5;
      return 1;
    },
  });
  defineProperty(record, 'b', { configurable: true, value: 2 });
  defineProperty(record, 'c', { configurable: true, enumerable: true, value: 3 });
  record.d = 4;
  assert.same(String(new URLSearchParams(record)), 'a=1&b=2', 'keys are snapshotted, enumerability and values are read in order');

  const mirror = { _: 0 };
  defineProperty(mirror, 'firstKey', { configurable: true, value: 1 });
  defineProperty(mirror, 'secondKey', {
    enumerable: true,
    get() {
      defineProperty(mirror, 'firstKey', { enumerable: true });
      return 2;
    },
  });
  delete mirror._;
  assert.same(String(new URLSearchParams(mirror)), 'secondKey=2', 'earlier non-enumerable key made enumerable later is not visited again');
});

if (typeof Proxy == 'function') QUnit.test('URLSearchParams record proxy traps', assert => {
  const log = [];
  const target = { a: 1, b: 2 };
  defineProperty(target, 'hidden', { value: 3 });
  const record = new Proxy(target, {
    ownKeys() {
      log.push('ownKeys');
      return ['b', 'hidden', 'gone', 'a'];
    },
    getOwnPropertyDescriptor(object, key) {
      log.push(`descriptor ${ key }`);
      return getOwnPropertyDescriptor(object, key);
    },
    get(object, key) {
      if (key === 'a' || key === 'b' || key === 'hidden' || key === 'gone') log.push(`get ${ key }`);
      return object[key];
    },
    getPrototypeOf(object) {
      log.push('getPrototypeOf');
      return getPrototypeOf(object);
    },
  });
  if (!FIREFOX_LEGACY_PROXY) assert.same(String(new URLSearchParams(record)), 'b=2&a=1', 'ownKeys order');
  if (!FIREFOX_LEGACY_PROXY && !FIREFOX_PROXY_ENUMERABLE) {
    if (FIREFOX_SPLIT_OWN_KEYS) assert.same(log.shift(), 'ownKeys', 'record enumeration traps, extra ownKeys');
    assert.arrayEqual(log, ['ownKeys', 'descriptor b', 'get b', 'descriptor hidden', 'descriptor gone', 'descriptor a', 'get a'], 'record enumeration traps');
  }

  const error = new Error('record enumeration');
  if (!FIREFOX_LEGACY_PROXY) assert.throws(() => new URLSearchParams(new Proxy({}, {
    ownKeys() {
      throw error;
    },
  })), error, 'ownKeys error is propagated');
  assert.throws(() => new URLSearchParams(new Proxy({ a: 1 }, {
    getOwnPropertyDescriptor() {
      throw error;
    },
  })), error, 'descriptor error is propagated');
});

QUnit.test('URLSearchParams rejects non-object iterator results', assert => {
  for (const position of [-1, 0, 1, 2]) {
    for (const primitive of [undefined, null, false, 1, 'foo']) {
      if (DENO_ITERATOR_RESULT && position >= 0 && primitive !== undefined && primitive !== null) continue;
      let nextCalls = 0;
      let returnCalls = 0;
      const invalidIndex = Math.max(0, position);
      const iterable = createIterable([], {
        next() {
          const index = nextCalls++;
          return index === invalidIndex ? primitive : { value: 'a', done: index > 1 };
        },
        return() {
          returnCalls++;
          return {};
        },
      });
      assert.throws(() => new URLSearchParams(position < 0 ? iterable : [iterable]), TypeError, 'rejects a non-object iterator result');
      assert.same(nextCalls, invalidIndex + 1, 'does not advance after an invalid result');
      assert.same(returnCalls, 0, 'does not close the iterator');
    }
  }
});

// Native Chrome 67-76 decodes invalid UTF-8 as Latin-1; fixed in 77.
// https://chromium-review.googlesource.com/c/chromium/src/+/1669297
QUnit.test('URLSearchParams invalid UTF-8 lead bytes', assert => {
  // https://encoding.spec.whatwg.org/#utf-8-decoder
  for (const lead of ['80', 'BF', 'C0', 'C1', 'F5', 'F6', 'F7', 'F8', 'FF']) {
    let input = `%${ lead }`;
    let expected = '\uFFFD';
    for (let count = 0; count < 4; count++) {
      const params = new URLSearchParams(`a=${ input }&${ input }=b`);
      assert.same(params.get('a'), expected, `${ input } in a value`);
      assert.same(params.get(expected), 'b', `${ input } in a key`);
      assert.same(new URLSearchParams(`a=${ input }x%41%C2%A2`).get('a'), `${ expected }xA\u00A2`, 'following input is preserved');
      input += '%80';
      expected += '\uFFFD';
    }
  }
});

QUnit.test('URLSearchParams valid UTF-8 boundaries', assert => {
  for (const [input, expected] of [
    ['%C2%80', '\u0080'],
    ['%DF%BF', '\u07FF'],
    ['%E0%A0%80', '\u0800'],
    ['%ED%9F%BF', '\uD7FF'],
    ['%EE%80%80', '\uE000'],
    ['%F0%90%80%80', '\uD800\uDC00'],
  ]) {
    assert.same(new URLSearchParams(`a=${ input }`).get('a'), expected, 'valid UTF-8 boundary');
  }
});

// Native Chrome 67-115 and Edge 79-115 mishandle these UTF-8 noncharacters; fixed in 116.
// https://crbug.com/1416021
// https://chromium-review.googlesource.com/c/chromium/src/+/4567772
QUnit.test('URLSearchParams UTF-8 noncharacters', assert => {
  assert.same(new URLSearchParams('a=%EF%BF%BF').get('a'), '\uFFFF', 'U+FFFF');
  assert.same(new URLSearchParams('a=%F4%8F%BF%BF').get('a'), '\uDBFF\uDFFF', 'U+10FFFF');
});

QUnit.test('URLSearchParams#append', assert => {
  const { append } = URLSearchParams.prototype;
  assert.isFunction(append);
  assert.arity(append, 2);
  assert.name(append, 'append');
  // Deno 1.10 methods are not enumerable.
  assert.enumerable(URLSearchParams.prototype, 'append');
  // Deno 1.x implements this API in JavaScript without native-looking source strings.
  if (!NODE && !DENO) assert.looksNative(append);

  assert.same(new URLSearchParams().append('a', 'b'), undefined, 'void');

  let params = new URLSearchParams();
  params.append('a', 'b');
  assert.same(String(params), 'a=b');
  params.append('a', 'b');
  assert.same(String(params), 'a=b&a=b');
  params.append('a', 'c');
  assert.same(String(params), 'a=b&a=b&a=c');

  params = new URLSearchParams();
  params.append('', '');
  assert.same(String(params), '=');
  params.append('', '');
  assert.same(String(params), '=&=');

  params = new URLSearchParams();
  params.append(undefined, undefined);
  assert.same(String(params), 'undefined=undefined');
  params.append(undefined, undefined);
  assert.same(String(params), 'undefined=undefined&undefined=undefined');

  params = new URLSearchParams();
  params.append(null, null);
  assert.same(String(params), 'null=null');
  params.append(null, null);
  assert.same(String(params), 'null=null&null=null');

  params = new URLSearchParams();
  params.append('first', 1);
  params.append('second', 2);
  params.append('third', '');
  params.append('first', 10);
  assert.true(params.has('first'), 'search params object has name "first"');
  assert.same(params.get('first'), '1', 'search params object has name "first" with value "1"');
  assert.same(params.get('second'), '2', 'search params object has name "second" with value "2"');
  assert.same(params.get('third'), '', 'search params object has name "third" with value ""');
  params.append('first', 10);
  assert.same(params.get('first'), '1', 'search params object has name "first" with value "1"');

  assert.throws(() => {
    return new URLSearchParams('').append();
  }, 'throws w/o arguments');
});

QUnit.test('URLSearchParams#delete', assert => {
  const $delete = URLSearchParams.prototype.delete;
  assert.isFunction($delete);
  assert.arity($delete, 1);
  // Deno 1.2-1.11.1 methods are not enumerable; fixed in 1.11.2.
  // https://github.com/denoland/deno/pull/11005
  assert.enumerable(URLSearchParams.prototype, 'delete');
  // Deno 1.x implements this API in JavaScript without native-looking source strings.
  if (!NODE && !DENO) assert.looksNative($delete);

  let params = new URLSearchParams('a=b&c=d');
  params.delete('a');
  assert.same(String(params), 'c=d');

  params = new URLSearchParams('a=a&b=b&a=a&c=c');
  params.delete('a');
  assert.same(String(params), 'b=b&c=c');

  params = new URLSearchParams('a=a&=&b=b&c=c');
  params.delete('');
  assert.same(String(params), 'a=a&b=b&c=c');

  params = new URLSearchParams('a=a&null=null&b=b');
  params.delete(null);
  assert.same(String(params), 'a=a&b=b');

  params = new URLSearchParams('a=a&undefined=undefined&b=b');
  params.delete(undefined);
  assert.same(String(params), 'a=a&b=b');

  params = new URLSearchParams();
  params.append('first', 1);
  assert.true(params.has('first'), 'search params object has name "first"');
  assert.same(params.get('first'), '1', 'search params object has name "first" with value "1"');
  params.delete('first');
  assert.false(params.has('first'), 'search params object has no "first" name');
  params.append('first', 1);
  params.append('first', 10);
  params.delete('first');
  assert.false(params.has('first'), 'search params object has no "first" name');

  params = new URLSearchParams('a=1&a=2&a=null&a=3&b=4');
  params.delete('a', 2);
  assert.same(String(params), 'a=1&a=null&a=3&b=4');

  params = new URLSearchParams('a=1&a=1&b=2&a=1');
  params.delete('a', '1');
  assert.same(String(params), 'b=2', 'delete with value removes all matching name+value pairs');

  params = new URLSearchParams('a=1&a=2&a=null&a=3&b=4');
  params.delete('a', null);
  assert.same(String(params), 'a=1&a=2&a=3&b=4');

  params = new URLSearchParams('a=1&a=2&a=null&a=3&b=4');
  params.delete('a', undefined);
  assert.same(String(params), 'b=4');

  // delete with value should not drop entries with the same key before the target
  params = new URLSearchParams('b=1&a=2&b=3');
  params.delete('a', '2');
  assert.same(String(params), 'b=1&b=3', 'entries before target with same key preserved');

  params = new URLSearchParams('a=1&a=2&b=3');
  params.delete('a', '1');
  assert.same(String(params), 'a=2&b=3', 'only matching name+value pairs removed, rest preserved');

  params = new URLSearchParams('a=1&b=2');
  params.delete('a', '999');
  assert.same(String(params), 'a=1&b=2', 'no match leaves all entries intact');

  if (DESCRIPTORS) {
    let url = new URL('http://example.com/?param1&param2');
    url.searchParams.delete('param1');
    url.searchParams.delete('param2');
    assert.same(String(url), 'http://example.com/', 'url.href does not have ?');
    assert.same(url.search, '', 'url.search does not have ?');

    url = new URL('http://example.com/?a=~%20b&b=%20');
    url.searchParams.delete('missing');
    assert.same(url.search, '?a=%7E+b&b=+', 'updates the URL even when the name is absent');

    url = new URL('http://example.com/?');
    url.searchParams.delete('param1');
    // fails in native Bun 0.3.0-0.5.8; it was a bug of old Safari too
    // assert.same(String(url), 'http://example.com/', 'url.href does not have ?');
    assert.same(url.search, '', 'url.search does not have ?');
  }

  assert.throws(() => {
    return new URLSearchParams('').delete();
  }, 'throws w/o arguments');
});

for (const argument of ['name', 'value']) QUnit.test(`URLSearchParams#delete converts ${ argument } before reading the list`, assert => {
  for (const [input, method, values, expected, brokenBound, brokenValue] of [
    ['a=1&a=2&b=2', 'append', ['a', '3'], 'a=2&b=2&a=3', true, true],
    ['a=1&a=2&b=2', 'append', ['b', '9'], 'a=2&b=2&b=9', true, true],
    ['a=1&a=2&b=2', 'append', ['c', '3'], 'a=2&b=2&c=3', true, true],
    ['a=1&a=2&b=2', 'append', ['a', '1'], 'a=2&b=2', true, false],
    ['a=1&a=2&b=2', 'delete', ['b'], 'a=2', true, true],
    ['a=1&a=2&b=2', 'delete', ['a'], 'b=2', false, false],
    ['a=1&a=2&b=2', 'set', ['a', '2'], 'a=2&b=2', false, false],
    ['a=1&a=2&b=2', 'set', ['a', '1'], 'b=2', true, true],
    ['a=1&a=2&b=2', 'delete', ['a', '1'], 'a=2&b=2', false, false],
    ['b=2', 'append', ['a', '3'], 'b=2&a=3', false, false],
    ['', 'append', ['a', '1'], '', true, true],
    ['a=1&b=2', 'append', ['a', '2'], 'b=2&a=2', true, true],
  ]) {
    for (const bound of [false, true]) {
      if (bound && !DESCRIPTORS) continue;
      // These mutations can make native delete throw while updating the bound URL.
      if (bound && argument === 'value' && NODE_DELETE_VALUE && brokenValue && method !== 'append') continue;
      const url = bound ? new URL(`https://example.com/?${ input }`) : undefined;
      const params = bound ? url.searchParams : new URLSearchParams(input);
      let calls = 0;
      const converted = {
        toString() {
          calls++;
          params[method](...values);
          return argument === 'name' ? 'a' : '1';
        },
      };
      params.delete(argument === 'name' ? converted : 'a', argument === 'value' ? converted : '1');
      const message = `${ input }: ${ method }(${ values }) during ${ argument } conversion${ bound ? ', bound' : '' }`;
      const broken = bound && NODE_DELETE_BOUND && brokenBound || argument === 'value' && NODE_DELETE_VALUE && brokenValue;
      if (!broken) assert.same(String(params), expected, message);
      assert.same(calls, 1, 'converts the argument once');
      if (bound && !broken) assert.same(url.search, expected ? `?${ expected }` : '', 'updates the URL');
    }
  }
});

QUnit.test('URLSearchParams#delete conversion order and errors', assert => {
  const params = new URLSearchParams('a=1&a=2&b=2');
  const log = [];
  const name = {
    toString() {
      log.push('name');
      params.append('c', '3');
      return 'a';
    },
  };
  const error = new Error('conversion');
  const value = {
    toString() {
      log.push('value');
      params.append('d', '4');
      throw error;
    },
  };
  assert.throws(() => params.delete.call({}, value), TypeError, 'validates the receiver with only a name');
  assert.throws(() => params.delete.call({}, value, undefined), TypeError, 'validates the receiver with undefined');
  assert.throws(() => URLSearchParams.prototype.delete.call({}, name, value), TypeError, 'validates the receiver first');
  assert.deepEqual(log, [], 'invalid receiver does not convert arguments');
  assert.throws(() => params.delete(name, value), error, 'propagates the conversion error');
  assert.deepEqual(log, ['name', 'value'], 'converts name before value');
  assert.same(String(params), 'a=1&a=2&b=2&c=3&d=4', 'does not delete entries when conversion throws');
  log.length = 0;
  assert.throws(() => params.delete(value, name), error, 'propagates the name conversion error');
  assert.deepEqual(log, ['value'], 'does not convert value after name conversion throws');
  assert.same(String(params), 'a=1&a=2&b=2&c=3&d=4&d=4', 'preserves side effects of the throwing conversion');
});

QUnit.test('URLSearchParams#delete with many duplicates', assert => {
  const params = new URLSearchParams('head=0');
  const afterValue = ['head=0'];
  const afterName = ['head=0'];
  for (let index = 0; index < 128; index++) {
    params.append('a', 'remove');
    params.append('a', 'keep');
    params.append('item', index);
    afterValue.push('a=keep', `item=${ index }`);
    afterName.push(`item=${ index }`);
  }
  params.append('tail', 'end');
  afterValue.push('tail=end');
  afterName.push('tail=end');
  const input = String(params);
  const iterator = params.entries();
  assert.deepEqual(iterator.next().value, ['head', '0']);

  params.delete('a', 'remove');
  assert.same(String(params), afterValue.join('&'), 'delete by value preserves the remaining entries in order');
  assert.same(params.size, 258, 'size after deleting by value');
  assert.deepEqual(iterator.next().value, ['a', 'keep'], 'existing iterator sees deletion by value');

  params.delete('a');
  assert.same(String(params), afterName.join('&'), 'delete by name preserves the remaining entries in order');
  assert.same(params.size, 130, 'size after deleting by name');
  assert.deepEqual(iterator.next().value, ['item', '1'], 'existing iterator keeps its position after deletion by name');

  params.delete('item');
  params.delete('head');
  params.delete('tail');
  assert.same(String(params), '', 'all entries removed');
  assert.same(params.size, 0, 'empty size');

  if (DESCRIPTORS) {
    const url = new URL(`https://example.com/?${ input }`);
    url.searchParams.delete('a', 'remove');
    assert.same(url.search, `?${ afterValue.join('&') }`, 'URL updated after deleting by value');
    url.searchParams.delete('a');
    assert.same(url.search, `?${ afterName.join('&') }`, 'URL updated after deleting by name');
  }
});

QUnit.test('URLSearchParams#delete with interleaved keys', assert => {
  for (const [input, name, value, expected] of [
    ['head=0&a=remove&b=1&a=keep&b=2&tail=3', 'a', 'remove', 'head=0&b=1&a=keep&b=2&tail=3'],
    ['head=0&b=1&c=1&b=2&a=remove&a=keep&c=2', 'a', 'remove', 'head=0&b=1&c=1&b=2&a=keep&c=2'],
    ['a=keep&head=0&a=remove&tail=1', 'a', 'remove', 'a=keep&head=0&tail=1'],
    ['head=0&a=remove&tail=1&a=remove', 'a', 'remove', 'head=0&tail=1'],
    ['a=remove&a=remove', 'a', 'remove', ''],
    ['head=0&a=keep&a=keep&tail=1', 'a', 'remove', 'head=0&a=keep&a=keep&tail=1'],
    ['a=keep&a%00=1&a%00%00=2', 'a', 'remove', 'a=keep&a%00=1&a%00%00=2'],
    ['head=0&=remove&a=1&=keep', '', 'remove', 'head=0&a=1&=keep'],
    ['__proto__=keep&constructor=0&__proto__=remove', '__proto__', 'remove', '__proto__=keep&constructor=0'],
    ['hasOwnProperty=0&a=remove&a=keep&hasOwnProperty=1', 'a', 'remove', 'hasOwnProperty=0&a=keep&hasOwnProperty=1'],
    ['a=1&b=2', 'missing', 'remove', 'a=1&b=2'],
    ['', 'missing', 'remove', ''],
  ]) {
    const params = new URLSearchParams(input);
    assert.same(params.delete(name, value), undefined, 'returns undefined');
    assert.same(String(params), expected, input || 'empty input');
  }

  const params = new URLSearchParams();
  const expected = [];
  for (let index = 0; index < 128; index++) {
    params.append(`prefix${ index }`, index);
    expected.push(`prefix${ index }=${ index }`);
  }
  params.append('a', 'remove');
  params.append('b', 'keep');
  params.append('a', 'keep');
  const iterator = params.entries();
  assert.deepEqual(iterator.next().value, ['prefix0', '0'], 'iterator before deletion');
  params.delete('a', 'remove');
  expected.push('b=keep', 'a=keep');
  assert.same(String(params), expected.join('&'), 'preserves a long prefix and the remaining tail');
  assert.deepEqual(iterator.next().value, ['prefix1', '1'], 'iterator after deletion');
});

if (DESCRIPTORS) QUnit.test('URLSearchParams#delete with value updates the URL', assert => {
  for (const [query, name, value, expected] of [
    ['a=~%20b&b=%20', 'a', 'missing', 'a=%7E+b&b=+'],
    ['a=~%20b&b=%20', 'missing', 'value', 'a=%7E+b&b=+'],
    ['a=~%20b&b=%20', 'missing', undefined, 'a=%7E+b&b=+'],
    ['a=remove&b=~%20x', 'a', 'remove', 'b=%7E+x'],
    ['a=remove&a=keep&b=~%20x', 'a', 'remove', 'a=keep&b=%7E+x'],
    ['a=remove&a=remove', 'a', 'remove', ''],
    ['a=keep&a%00=1&a%00%00=2&b=~%20x', 'a', 'missing', 'a=keep&a%00=1&a%00%00=2&b=%7E+x'],
  ]) {
    const url = new URL(`https://example.com/?${ query }`);
    const params = url.searchParams;
    params.delete(name, value);
    // Deno 1.2.0-1.2.3 uses the wrong form encoding; fixed in 1.3.0.
    // https://github.com/denoland/deno/issues/7001
    // https://github.com/denoland/deno/pull/7017
    assert.same(url.search, expected ? `?${ expected }` : '', query);
    assert.same(String(params), expected, 'parameters match the updated URL');
    // Deno 1.2-1.7.5 replaces searchParams after updates; fixed in 1.8.0.
    // https://github.com/denoland/deno/issues/9383
    // https://github.com/denoland/deno/pull/9276
    // https://github.com/denoland/deno/pull/9639
    assert.same(url.searchParams, params, 'preserves the searchParams object');
  }
});

QUnit[NODE_OPAQUE_PATH_SPACES ? 'skip' : 'test']('URLSearchParams#delete with value preserves an opaque path', assert => {
  for (const [query, expected] of [
    ['a=remove&a=keep', 'a=keep'],
    ['a=remove&b=1&a=keep&b=2', 'b=1&a=keep&b=2'],
    ['b=1&a=remove&a=keep&b=2', 'b=1&a=keep&b=2'],
  ]) {
    const url = new URL(`data:space    ?${ query }`);
    const { pathname } = url;
    url.searchParams.delete('a', 'remove');
    assert.same(url.href, `data:${ pathname }?${ expected }`, query);
  }
});

QUnit.test('URLSearchParams#get', assert => {
  const { get } = URLSearchParams.prototype;
  assert.isFunction(get);
  assert.arity(get, 1);
  assert.name(get, 'get');
  // Deno 1.10 methods are not enumerable.
  assert.enumerable(URLSearchParams.prototype, 'get');
  // Deno 1.x implements this API in JavaScript without native-looking source strings.
  if (!NODE && !DENO) assert.looksNative(get);

  let params = new URLSearchParams('a=b&c=d');
  assert.same(params.get('a'), 'b');
  assert.same(params.get('c'), 'd');
  assert.same(params.get('e'), null);

  params = new URLSearchParams('a=b&c=d&a=e');
  assert.same(params.get('a'), 'b');

  params = new URLSearchParams('=b&c=d');
  assert.same(params.get(''), 'b');

  params = new URLSearchParams('a=&c=d&a=e');
  assert.same(params.get('a'), '');

  params = new URLSearchParams('first=second&third&&');
  assert.true(params.has('first'), 'Search params object has name "first"');
  assert.same(params.get('first'), 'second', 'Search params object has name "first" with value "second"');
  assert.same(params.get('third'), '', 'Search params object has name "third" with the empty value.');
  assert.same(params.get('fourth'), null, 'Search params object has no "fourth" name and value.');

  assert.same(new URLSearchParams('a=b c').get('a'), 'b c');
  assert.same(new URLSearchParams('a b=c').get('a b'), 'c');

  assert.same(new URLSearchParams('a=b%20c').get('a'), 'b c', 'parse %20');
  assert.same(new URLSearchParams('a%20b=c').get('a b'), 'c', 'parse %20');

  assert.same(new URLSearchParams('a=b\0c').get('a'), 'b\0c', 'parse \\0');
  assert.same(new URLSearchParams('a\0b=c').get('a\0b'), 'c', 'parse \\0');

  assert.same(new URLSearchParams('a=b%2Bc').get('a'), 'b+c', 'parse %2B');
  assert.same(new URLSearchParams('a%2Bb=c').get('a+b'), 'c', 'parse %2B');

  assert.same(new URLSearchParams('a=b%00c').get('a'), 'b\0c', 'parse %00');
  assert.same(new URLSearchParams('a%00b=c').get('a\0b'), 'c', 'parse %00');

  assert.same(new URLSearchParams('a==').get('a'), '=', 'parse =');
  assert.same(new URLSearchParams('a=b=').get('a'), 'b=', 'parse =');
  assert.same(new URLSearchParams('a=b=c').get('a'), 'b=c', 'parse =');
  assert.same(new URLSearchParams('a==b').get('a'), '=b', 'parse =');

  assert.same(new URLSearchParams('a=b\u2384').get('a'), 'b\u2384', 'parse \\u2384');
  assert.same(new URLSearchParams('a\u2384b=c').get('a\u2384b'), 'c', 'parse \\u2384');

  assert.same(new URLSearchParams('a=b%e2%8e%84').get('a'), 'b\u2384', 'parse %e2%8e%84');
  assert.same(new URLSearchParams('a%e2%8e%84b=c').get('a\u2384b'), 'c', 'parse %e2%8e%84');

  assert.same(new URLSearchParams('a=b\uD83D\uDCA9c').get('a'), 'b\uD83D\uDCA9c', 'parse \\uD83D\\uDCA9');
  assert.same(new URLSearchParams('a\uD83D\uDCA9b=c').get('a\uD83D\uDCA9b'), 'c', 'parse \\uD83D\\uDCA9');

  assert.same(new URLSearchParams('a=b%f0%9f%92%a9c').get('a'), 'b\uD83D\uDCA9c', 'parse %f0%9f%92%a9');
  assert.same(new URLSearchParams('a%f0%9f%92%a9b=c').get('a\uD83D\uDCA9b'), 'c', 'parse %f0%9f%92%a9');

  assert.same(new URLSearchParams('=').get(''), '', 'parse =');

  assert.throws(() => {
    return new URLSearchParams('').get();
  }, 'throws w/o arguments');
});

QUnit.test('URLSearchParams#getAll', assert => {
  const { getAll } = URLSearchParams.prototype;
  assert.isFunction(getAll);
  assert.arity(getAll, 1);
  assert.name(getAll, 'getAll');
  // Deno 1.10 methods are not enumerable.
  assert.enumerable(URLSearchParams.prototype, 'getAll');
  // Deno 1.x implements this API in JavaScript without native-looking source strings.
  if (!NODE && !DENO) assert.looksNative(getAll);

  let params = new URLSearchParams('a=b&c=d');
  assert.arrayEqual(params.getAll('a'), ['b']);
  assert.arrayEqual(params.getAll('c'), ['d']);
  assert.arrayEqual(params.getAll('e'), []);

  params = new URLSearchParams('a=b&c=d&a=e');
  assert.arrayEqual(params.getAll('a'), ['b', 'e']);

  params = new URLSearchParams('=b&c=d');
  assert.arrayEqual(params.getAll(''), ['b']);

  params = new URLSearchParams('a=&c=d&a=e');
  assert.arrayEqual(params.getAll('a'), ['', 'e']);

  params = new URLSearchParams('a=1&a=2&a=3&a');
  assert.arrayEqual(params.getAll('a'), ['1', '2', '3', ''], 'search params object has expected name "a" values');
  params.set('a', 'one');
  assert.arrayEqual(params.getAll('a'), ['one'], 'search params object has expected name "a" values');

  assert.throws(() => {
    return new URLSearchParams('').getAll();
  }, 'throws w/o arguments');
});

QUnit.test('URLSearchParams#has', assert => {
  const { has } = URLSearchParams.prototype;
  assert.isFunction(has);
  assert.arity(has, 1);
  assert.name(has, 'has');
  // Deno 1.10 methods are not enumerable.
  assert.enumerable(URLSearchParams.prototype, 'has');
  // Deno 1.x implements this API in JavaScript without native-looking source strings.
  if (!NODE && !DENO) assert.looksNative(has);

  let params = new URLSearchParams('a=b&c=d');
  assert.true(params.has('a'));
  assert.true(params.has('c'));
  assert.false(params.has('e'));

  params = new URLSearchParams('a=b&c=d&a=e');
  assert.true(params.has('a'));

  params = new URLSearchParams('=b&c=d');
  assert.true(params.has(''));

  params = new URLSearchParams('null=a');
  assert.true(params.has(null));

  params = new URLSearchParams('a=b&c=d&&');
  params.append('first', 1);
  params.append('first', 2);
  assert.true(params.has('a'), 'search params object has name "a"');
  assert.true(params.has('c'), 'search params object has name "c"');
  assert.true(params.has('first'), 'search params object has name "first"');
  assert.false(params.has('d'), 'search params object has no name "d"');
  params.delete('first');
  assert.false(params.has('first'), 'search params object has no name "first"');

  params = new URLSearchParams('a=1&a=2&a=null&a=3&b=4');
  assert.true(params.has('a', 2));
  assert.true(params.has('a', null));
  assert.false(params.has('a', 4));
  assert.true(params.has('b', 4));
  assert.false(params.has('b', null));
  assert.true(params.has('b', undefined));
  assert.false(params.has('c', undefined));

  assert.throws(() => {
    return new URLSearchParams('').has();
  }, 'throws w/o arguments');
});

QUnit.test('URLSearchParams#has converts arguments before reading the list', assert => {
  const params = new URLSearchParams();
  const calls = [];
  const name = { toString() {
    calls.push('name');
    return 'a';
  } };
  const value = { toString() {
    calls.push('value');
    params.append('a', '2');
    return '2';
  } };

  const invalidName = { toString() { throw new Error('unexpected conversion'); } };
  assert.throws(() => params.has.call({}, invalidName), TypeError, 'validates the receiver with only a name');
  assert.throws(() => params.has.call({}, invalidName, undefined), TypeError, 'validates the receiver with undefined');
  assert.throws(() => params.has.call({}, name, value), TypeError, 'validates the receiver first');
  assert.true(params.has(name, value), 'finds a match added during conversion');
  assert.deepEqual(calls, ['name', 'value'], 'converts each argument once and in order');
  assert.false(params.has('a', { toString() {
    params.delete('a');
    return '2';
  } }), 'ignores a match removed during conversion');

  for (const key of ['lastMatch', 'lastParen']) {
    /(a)\1/.test('aa');
    const before = RegExp[key];
    params.has('🦄');
    assert.same(RegExp[key], before, `preserves RegExp.${ key } when converting the name`);
  }
});

QUnit.test('URLSearchParams#set', assert => {
  const { set } = URLSearchParams.prototype;
  assert.isFunction(set);
  assert.arity(set, 2);
  assert.name(set, 'set');
  // Deno 1.10 methods are not enumerable.
  assert.enumerable(URLSearchParams.prototype, 'set');
  // Deno 1.x implements this API in JavaScript without native-looking source strings.
  if (!NODE && !DENO) assert.looksNative(set);

  let params = new URLSearchParams('a=b&c=d');
  params.set('a', 'B');
  assert.same(String(params), 'a=B&c=d');

  params = new URLSearchParams('a=b&c=d&a=e');
  params.set('a', 'B');
  assert.same(String(params), 'a=B&c=d');
  params.set('e', 'f');
  assert.same(String(params), 'a=B&c=d&e=f');

  params = new URLSearchParams('a=1&a=2&a=3');
  assert.true(params.has('a'), 'search params object has name "a"');
  assert.same(params.get('a'), '1', 'search params object has name "a" with value "1"');
  params.set('first', 4);
  assert.true(params.has('a'), 'search params object has name "a"');
  assert.same(params.get('a'), '1', 'search params object has name "a" with value "1"');
  assert.same(String(params), 'a=1&a=2&a=3&first=4');
  params.set('a', 4);
  assert.true(params.has('a'), 'search params object has name "a"');
  assert.same(params.get('a'), '4', 'search params object has name "a" with value "4"');
  assert.same(String(params), 'a=4&first=4');

  assert.throws(() => new URLSearchParams('').set(), 'throws w/o arguments');

  assert.throws(() => new URLSearchParams('').set('a'), 'throws with only 1 argument');
});

QUnit.test('URLSearchParams#set with many duplicates', assert => {
  const params = new URLSearchParams('head=0');
  const expected = ['head=0', 'a=new'];
  for (let index = 0; index < 128; index++) {
    params.append('a', index);
    params.append('item', index);
    expected.push(`item=${ index }`);
  }
  params.append('tail', 'end');
  expected.push('tail=end');
  const input = String(params);
  const iterator = params.entries();
  assert.deepEqual(iterator.next().value, ['head', '0']);

  params.set('a', 'new');
  assert.same(String(params), expected.join('&'), 'first matching entry keeps its position, later matches are removed');
  assert.same(params.size, 131, 'size after replacing duplicates');
  assert.deepEqual(iterator.next().value, ['a', 'new'], 'existing iterator sees the replacement');

  params.set('missing', 'added');
  assert.same(String(params), `${ expected.join('&') }&missing=added`, 'absent key appended');
  assert.same(params.size, 132, 'size after appending');
  params.set('a', 'updated');
  assert.same(String(params), `${ expected.join('&').replace('a=new', 'a=updated') }&missing=added`, 'single matching entry keeps its position');
  assert.deepEqual(iterator.next().value, ['item', '0'], 'existing iterator sees the remaining entries');

  if (DESCRIPTORS) {
    const url = new URL(`https://example.com/?${ input }`);
    url.searchParams.set('a', 'new');
    assert.same(url.search, `?${ expected.join('&') }`, 'URL updated after replacing duplicates');
    url.searchParams.set('missing', 'added');
    assert.same(url.search, `?${ expected.join('&') }&missing=added`, 'URL updated after appending');
  }
});

QUnit.test('URLSearchParams#sort', assert => {
  const { sort } = URLSearchParams.prototype;
  assert.isFunction(sort);
  assert.arity(sort, 0);
  assert.name(sort, 'sort');
  // Deno 1.10 methods are not enumerable.
  assert.enumerable(URLSearchParams.prototype, 'sort');
  // Deno 1.x implements this API in JavaScript without native-looking source strings.
  if (!NODE && !DENO) assert.looksNative(sort);

  let params = new URLSearchParams('a=1&b=4&a=3&b=2');
  params.sort();
  assert.same(String(params), 'a=1&a=3&b=4&b=2');
  params.delete('a');
  params.append('a', '0');
  params.append('b', '0');
  params.sort();
  assert.same(String(params), 'a=0&b=4&b=2&b=0');

  const testData = [
    {
      input: 'z=b&a=b&z=a&a=a',
      output: [['a', 'b'], ['a', 'a'], ['z', 'b'], ['z', 'a']],
    },
    {
      input: '\uFFFD=x&\uFFFC&\uFFFD=a',
      output: [['\uFFFC', ''], ['\uFFFD', 'x'], ['\uFFFD', 'a']],
    },
    {
      input: 'ﬃ&🌈', // 🌈 > code point, but < code unit because two code units
      output: [['🌈', ''], ['ﬃ', '']],
    },
    {
      input: 'é&e\uFFFD&e\u0301',
      output: [['e\u0301', ''], ['e\uFFFD', ''], ['é', '']],
    },
    {
      input: 'z=z&a=a&z=y&a=b&z=x&a=c&z=w&a=d&z=v&a=e&z=u&a=f&z=t&a=g',
      output: [
        ['a', 'a'],
        ['a', 'b'],
        ['a', 'c'],
        ['a', 'd'],
        ['a', 'e'],
        ['a', 'f'],
        ['a', 'g'],
        ['z', 'z'],
        ['z', 'y'],
        ['z', 'x'],
        ['z', 'w'],
        ['z', 'v'],
        ['z', 'u'],
        ['z', 't'],
      ],
    },
    {
      input: 'bbb&bb&aaa&aa=x&aa=y',
      output: [['aa', 'x'], ['aa', 'y'], ['aaa', ''], ['bb', ''], ['bbb', '']],
    },
    {
      input: 'z=z&=f&=t&=x',
      output: [['', 'f'], ['', 't'], ['', 'x'], ['z', 'z']],
    },
    {
      input: 'a🌈&a💩',
      output: [['a🌈', ''], ['a💩', '']],
    },
  ];

  for (const { input, output } of testData) {
    let i = 0;
    params = new URLSearchParams(input);
    params.sort();
    params.forEach((value, key) => {
      const [reqKey, reqValue] = output[i++];
      assert.same(key, reqKey);
      assert.same(value, reqValue);
    });
    assert.same(i, output.length);

    i = 0;
    const url = new URL(`?${ input }`, 'https://example/');
    params = url.searchParams;
    params.sort();
    params.forEach((value, key) => {
      const [reqKey, reqValue] = output[i++];
      assert.same(key, reqKey);
      assert.same(value, reqValue);
    });
    assert.same(i, output.length);
  }

  if (DESCRIPTORS) {
    const url = new URL('http://example.com/?');
    url.searchParams.sort();
    assert.same(url.href, 'http://example.com/', 'Sorting non-existent params removes ? from URL');
    assert.same(url.search, '', 'Sorting non-existent params removes ? from URL');
  }
});

QUnit.test('URLSearchParams#toString', assert => {
  const { toString } = URLSearchParams.prototype;
  assert.isFunction(toString);
  assert.arity(toString, 0);
  assert.name(toString, 'toString');
  // Deno 1.x implements this API in JavaScript without native-looking source strings.
  if (!NODE && !DENO) assert.looksNative(toString);

  let params = new URLSearchParams();
  params.append('a', 'b c');
  assert.same(String(params), 'a=b+c');
  params.delete('a');
  params.append('a b', 'c');
  assert.same(String(params), 'a+b=c');

  params = new URLSearchParams();
  params.append('a', '');
  assert.same(String(params), 'a=');
  params.append('a', '');
  assert.same(String(params), 'a=&a=');
  params.append('', 'b');
  assert.same(String(params), 'a=&a=&=b');
  params.append('', '');
  assert.same(String(params), 'a=&a=&=b&=');
  params.append('', '');
  assert.same(String(params), 'a=&a=&=b&=&=');

  params = new URLSearchParams();
  params.append('', 'b');
  assert.same(String(params), '=b');
  params.append('', 'b');
  assert.same(String(params), '=b&=b');

  params = new URLSearchParams();
  params.append('', '');
  assert.same(String(params), '=');
  params.append('', '');
  assert.same(String(params), '=&=');

  params = new URLSearchParams();
  params.append('a', 'b+c');
  assert.same(String(params), 'a=b%2Bc');
  params.delete('a');
  params.append('a+b', 'c');
  assert.same(String(params), 'a%2Bb=c');

  params = new URLSearchParams();
  params.append('=', 'a');
  assert.same(String(params), '%3D=a');
  params.append('b', '=');
  assert.same(String(params), '%3D=a&b=%3D');

  params = new URLSearchParams();
  params.append('&', 'a');
  assert.same(String(params), '%26=a');
  params.append('b', '&');
  assert.same(String(params), '%26=a&b=%26');

  params = new URLSearchParams();
  params.append('a', '\r');
  assert.same(String(params), 'a=%0D');

  params = new URLSearchParams();
  params.append('a', '\n');
  assert.same(String(params), 'a=%0A');

  params = new URLSearchParams();
  params.append('a', '\r\n');
  assert.same(String(params), 'a=%0D%0A');

  params = new URLSearchParams();
  params.append('a', 'b%c');
  assert.same(String(params), 'a=b%25c');
  params.delete('a');
  params.append('a%b', 'c');
  assert.same(String(params), 'a%25b=c');

  params = new URLSearchParams();
  params.append('a', 'b\0c');
  assert.same(String(params), 'a=b%00c');
  params.delete('a');
  params.append('a\0b', 'c');
  assert.same(String(params), 'a%00b=c');

  params = new URLSearchParams();
  params.append('a', 'b\uD83D\uDCA9c');
  assert.same(String(params), 'a=b%F0%9F%92%A9c');
  params.delete('a');
  params.append('a\uD83D\uDCA9b', 'c');
  assert.same(String(params), 'a%F0%9F%92%A9b=c');

  params = new URLSearchParams('a=b&c=d&&e&&');
  assert.same(String(params), 'a=b&c=d&e=');
  params = new URLSearchParams('a = b &a=b&c=d%20');
  assert.same(String(params), 'a+=+b+&a=b&c=d+');
  params = new URLSearchParams('a=&a=b');
  assert.same(String(params), 'a=&a=b');
});

QUnit.test('URLSearchParams#forEach', assert => {
  const { forEach } = URLSearchParams.prototype;
  assert.isFunction(forEach);
  // Deno 1.10 exposes arity 2.
  assert.arity(forEach, 1);
  assert.name(forEach, 'forEach');
  // Deno 1.10 methods are not enumerable.
  assert.enumerable(URLSearchParams.prototype, 'forEach');
  // Deno 1.x implements this API in JavaScript without native-looking source strings.
  if (!NODE && !DENO) assert.looksNative(forEach);

  const expectedValues = { a: '1', b: '2', c: '3' };
  let params = new URLSearchParams('a=1&b=2&c=3');
  let result = '';
  params.forEach((value, key, that) => {
    assert.same(params.get(key), expectedValues[key]);
    assert.same(value, expectedValues[key]);
    assert.same(that, params);
    result += key;
  });
  assert.same(result, 'abc');

  new URL('http://a.b/c').searchParams.forEach(() => {
    assert.avoid();
  });

  // fails in Chrome 66-
  if (DESCRIPTORS) {
    const url = new URL('http://a.b/c?a=1&b=2&c=3&d=4');
    params = url.searchParams;
    result = '';
    params.forEach((val, key) => {
      url.search = 'x=1&y=2&z=3';
      result += key + val;
    });
    assert.same(result, 'a1y2z3');
  }

  // fails in Chrome 66-
  params = new URLSearchParams('a=1&b=2&c=3');
  result = '';
  params.forEach((value, key) => {
    params.delete('b');
    result += key + value;
  });
  assert.same(result, 'a1c3');
});

QUnit.test('URLSearchParams#entries', assert => {
  const { entries } = URLSearchParams.prototype;
  assert.isFunction(entries);
  assert.arity(entries, 0);
  assert.name(entries, 'entries');
  // Deno 1.10 methods are not enumerable.
  assert.enumerable(URLSearchParams.prototype, 'entries');
  // Deno 1.x implements this API in JavaScript without native-looking source strings.
  if (!NODE && !DENO) assert.looksNative(entries);

  const expectedValues = { a: '1', b: '2', c: '3' };
  let params = new URLSearchParams('a=1&b=2&c=3');
  let iterator = params.entries();
  let result = '';
  let entry;
  while (!(entry = iterator.next()).done) {
    const [key, value] = entry.value;
    assert.same(params.get(key), expectedValues[key]);
    assert.same(value, expectedValues[key]);
    result += key;
  }
  assert.same(result, 'abc');

  assert.true(new URL('http://a.b/c').searchParams.entries().next().done, 'should be finished');

  // fails in Chrome 66-
  if (DESCRIPTORS) {
    const url = new URL('http://a.b/c?a=1&b=2&c=3&d=4');
    iterator = url.searchParams.entries();
    result = '';
    while (!(entry = iterator.next()).done) {
      const [key, value] = entry.value;
      url.search = 'x=1&y=2&z=3';
      result += key + value;
    }
    assert.same(result, 'a1y2z3');
  }

  // fails in Chrome 66-
  params = new URLSearchParams('a=1&b=2&c=3');
  iterator = params.entries();
  result = '';
  while (!(entry = iterator.next()).done) {
    params.delete('b');
    const [key, value] = entry.value;
    result += key + value;
  }
  assert.same(result, 'a1c3');

  // Deno 1.10 keeps next on an ancestor of the iterator prototype.
  if (DESCRIPTORS) assert.true(getOwnPropertyDescriptor(getPrototypeOf(new URLSearchParams().entries()), 'next').enumerable, 'enumerable .next');
});

QUnit.test('URLSearchParams#keys', assert => {
  const { keys } = URLSearchParams.prototype;
  assert.isFunction(keys);
  assert.arity(keys, 0);
  assert.name(keys, 'keys');
  // Deno 1.10 methods are not enumerable.
  assert.enumerable(URLSearchParams.prototype, 'keys');
  // Deno 1.x implements this API in JavaScript without native-looking source strings.
  if (!NODE && !DENO) assert.looksNative(keys);

  let iterator = new URLSearchParams('a=1&b=2&c=3').keys();
  let result = '';
  let entry;
  while (!(entry = iterator.next()).done) {
    result += entry.value;
  }
  assert.same(result, 'abc');

  assert.true(new URL('http://a.b/c').searchParams.keys().next().done, 'should be finished');

  // fails in Chrome 66-
  if (DESCRIPTORS) {
    const url = new URL('http://a.b/c?a=1&b=2&c=3&d=4');
    iterator = url.searchParams.keys();
    result = '';
    while (!(entry = iterator.next()).done) {
      const key = entry.value;
      url.search = 'x=1&y=2&z=3';
      result += key;
    }
    assert.same(result, 'ayz');
  }

  // fails in Chrome 66-
  const params = new URLSearchParams('a=1&b=2&c=3');
  iterator = params.keys();
  result = '';
  while (!(entry = iterator.next()).done) {
    params.delete('b');
    const key = entry.value;
    result += key;
  }
  assert.same(result, 'ac');

  // Deno 1.10 keeps next on an ancestor of the iterator prototype.
  if (DESCRIPTORS) assert.true(getOwnPropertyDescriptor(getPrototypeOf(new URLSearchParams().keys()), 'next').enumerable, 'enumerable .next');
});

QUnit.test('URLSearchParams#values', assert => {
  const { values } = URLSearchParams.prototype;
  assert.isFunction(values);
  assert.arity(values, 0);
  assert.name(values, 'values');
  // Deno 1.10 methods are not enumerable.
  assert.enumerable(URLSearchParams.prototype, 'values');
  // Deno 1.x implements this API in JavaScript without native-looking source strings.
  if (!NODE && !DENO) assert.looksNative(values);

  let iterator = new URLSearchParams('a=1&b=2&c=3').values();
  let result = '';
  let entry;
  while (!(entry = iterator.next()).done) {
    result += entry.value;
  }
  assert.same(result, '123');

  assert.true(new URL('http://a.b/c').searchParams.values().next().done, 'should be finished');

  // fails in Chrome 66-
  if (DESCRIPTORS) {
    const url = new URL('http://a.b/c?a=a&b=b&c=c&d=d');
    iterator = url.searchParams.values();
    result = '';
    while (!(entry = iterator.next()).done) {
      const { value } = entry;
      url.search = 'x=x&y=y&z=z';
      result += value;
    }
    assert.same(result, 'ayz');
  }

  // fails in Chrome 66-
  const params = new URLSearchParams('a=1&b=2&c=3');
  iterator = params.values();
  result = '';
  while (!(entry = iterator.next()).done) {
    params.delete('b');
    const key = entry.value;
    result += key;
  }
  assert.same(result, '13');

  // Deno 1.10 keeps next on an ancestor of the iterator prototype.
  if (DESCRIPTORS) assert.true(getOwnPropertyDescriptor(getPrototypeOf(new URLSearchParams().values()), 'next').enumerable, 'enumerable .next');
});

QUnit.test('URLSearchParams#@@iterator', assert => {
  const entries = URLSearchParams.prototype[Symbol.iterator];
  assert.isFunction(entries);
  assert.arity(entries, 0);
  // Deno 1.10 has a distinct unnamed @@iterator method.
  assert.name(entries, 'entries');
  // Deno 1.x implements this API in JavaScript without native-looking source strings.
  if (!NODE && !DENO) assert.looksNative(entries);

  // Deno 1.10 @@iterator is distinct from entries.
  assert.same(entries, URLSearchParams.prototype.entries);

  const expectedValues = { a: '1', b: '2', c: '3' };
  let params = new URLSearchParams('a=1&b=2&c=3');
  let iterator = params[Symbol.iterator]();
  let result = '';
  let entry;
  while (!(entry = iterator.next()).done) {
    const [key, value] = entry.value;
    assert.same(params.get(key), expectedValues[key]);
    assert.same(value, expectedValues[key]);
    result += key;
  }
  assert.same(result, 'abc');

  assert.true(new URL('http://a.b/c').searchParams[Symbol.iterator]().next().done, 'should be finished');

  // fails in Chrome 66-
  if (DESCRIPTORS) {
    const url = new URL('http://a.b/c?a=1&b=2&c=3&d=4');
    iterator = url.searchParams[Symbol.iterator]();
    result = '';
    while (!(entry = iterator.next()).done) {
      const [key, value] = entry.value;
      url.search = 'x=1&y=2&z=3';
      result += key + value;
    }
    assert.same(result, 'a1y2z3');
  }

  // fails in Chrome 66-
  params = new URLSearchParams('a=1&b=2&c=3');
  iterator = params[Symbol.iterator]();
  result = '';
  while (!(entry = iterator.next()).done) {
    params.delete('b');
    const [key, value] = entry.value;
    result += key + value;
  }
  assert.same(result, 'a1c3');

  // Deno 1.10 keeps next on an ancestor of the iterator prototype.
  if (DESCRIPTORS) assert.true(getOwnPropertyDescriptor(getPrototypeOf(new URLSearchParams()[Symbol.iterator]()), 'next').enumerable, 'enumerable .next');
});

QUnit[ITERATORS_STAY_DONE ? 'skip' : 'test']('URLSearchParams iterators after exhaustion', assert => {
  for (const method of ['keys', 'values', 'entries', Symbol.iterator]) {
    const params = new URLSearchParams();
    const iterator = params[method]();
    const name = String(method);
    const done = { value: undefined, done: true };
    function result(key, value) {
      return {
        value: method === 'keys'
          ? key
          : method === 'values' ? value : [key, value],
        done: false,
      };
    }

    assert.deepEqual(iterator.next(), done, `${ name }: empty`);
    assert.deepEqual(iterator.next(), done, `${ name }: empty, repeated`);
    params.append('a', '1');
    assert.deepEqual(iterator.next(), result('a', '1'), `${ name }: append to empty`);
    assert.deepEqual(iterator.next(), done, `${ name }: exhausted`);
    assert.deepEqual(iterator.next(), done, `${ name }: exhausted, repeated`);
    params.append('b', '2');
    assert.deepEqual(iterator.next(), result('b', '2'), `${ name }: append after exhaustion`);
    assert.deepEqual(iterator.next(), done, `${ name }: exhausted again`);
  }
});

if (DESCRIPTORS) QUnit[ITERATORS_STAY_DONE ? 'skip' : 'test']('URLSearchParams iterators after exhaustion and query replacement', assert => {
  for (const method of ['keys', 'values', 'entries', Symbol.iterator]) {
    const url = new URL('https://example.com/?a=1');
    const iterator = url.searchParams[method]();
    const name = String(method);
    const done = { value: undefined, done: true };
    function result(key, value) {
      return {
        value: method === 'keys'
          ? key
          : method === 'values' ? value : [key, value],
        done: false,
      };
    }

    assert.deepEqual(iterator.next(), result('a', '1'), `${ name }: first entry`);
    assert.deepEqual(iterator.next(), done, `${ name }: exhausted`);
    assert.deepEqual(iterator.next(), done, `${ name }: exhausted, repeated`);
    url.search = 'x=3&b=2';
    assert.deepEqual(iterator.next(), result('b', '2'), `${ name }: replaced search`);
    url.search = '';
    assert.deepEqual(iterator.next(), done, `${ name }: shortened search`);
    url.search = 'x=3&y=4&c=5';
    assert.deepEqual(iterator.next(), result('c', '5'), `${ name }: regrown search`);
    assert.deepEqual(iterator.next(), done, `${ name }: exhausted again`);
    url.href = 'https://example.org/?x=3&y=4&c=5&d=6';
    assert.deepEqual(iterator.next(), result('d', '6'), `${ name }: replaced href`);
  }
});

QUnit.test('URLSearchParams#size', assert => {
  const params = new URLSearchParams('a=1&b=2&b=3');
  assert.true('size' in params);
  assert.same(params.size, 3);

  if (DESCRIPTORS) {
    assert.true('size' in URLSearchParams.prototype);

    const { enumerable, configurable, get } = getOwnPropertyDescriptor(URLSearchParams.prototype, 'size');

    assert.true(enumerable, 'enumerable');
    // https://github.com/oven-sh/bun/issues/9251
    if (!BUN || !BUN_NATIVE) assert.true(configurable, 'configurable');

    // Deno 1.x implements this API in JavaScript without native-looking source strings.
    if (!NODE && !DENO) assert.looksNative(get);

    assert.throws(() => get.call([]));
  }
});

QUnit.test('URLSearchParams#size of URL#searchParams', assert => {
  const url = new URL('https://example.com/?a=1&a=2&b=3');
  const params = url.searchParams;
  assert.same(params.size, 3, 'initial URL-bound size');

  params.append('c', 4);
  assert.same(params.size, 4, 'size after append');
  params.append('a', 5);
  assert.same(params.size, 5, 'size after appending a duplicate name');
  params.sort();
  assert.same(params.size, 5, 'sort preserves size');
  params.delete('a', '2');
  assert.same(params.size, 4, 'size after deleting by value');
  params.set('a', 'new');
  assert.same(params.size, 3, 'size after replacing duplicates');
  params.set('d', 6);
  assert.same(params.size, 4, 'size after setting an absent name');
  params.delete('a');
  assert.same(params.size, 3, 'size after deleting by name');
  params.delete('missing');
  assert.same(params.size, 3, 'deleting an absent name preserves size');
  params.delete('b');
  params.delete('c');
  params.delete('d');
  assert.same(params.size, 0, 'size after deleting all entries');
  params.append('a', 1);
  assert.same(params.size, 1, 'size after appending to an emptied list');

  assert.same(new URL('https://example.com/').searchParams.size, 0, 'empty URL-bound size');

  // Deno 1.2-1.7.5 replaces the searchParams object when search or href changes.
  // Fixed in 1.8.0: https://github.com/denoland/deno/pull/9276
  // Regression tests: https://github.com/denoland/deno/pull/9639
  if (DESCRIPTORS) {
    url.search = '?x=1&y=2&z=3';
    assert.same(params.size, 3, 'size after replacing search');
    params.append('w', 4);
    assert.same(params.size, 4, 'size after append following search replacement');
    url.href = 'https://example.org/?x=1&x=2&x=3';
    assert.same(params.size, 3, 'size after replacing href');
    url.search = '';
    assert.same(params.size, 0, 'size after clearing search');
  }
});

// Deno 1.10 uses the Object tag for URLSearchParams.
QUnit.test('URLSearchParams#@@toStringTag', assert => {
  const params = new URLSearchParams('a=b');
  assert.same({}.toString.call(params), '[object URLSearchParams]');
});

// Node 18-23, 24.0-24.14.0 and 25.0-25.8.1 use declaration order for RequestInit / ResponseInit.
// Fixed in 24.14.1, 25.8.2 and 26: https://github.com/nodejs/undici/pull/4841
const NODE_FETCH_ORDER = NODE && !DENO && (NODE_VERSION < 2414 || NODE_VERSION === 2414 && +nodeVersion[2] < 1
  || NODE_VERSION >= 2500 && (NODE_VERSION < 2508 || NODE_VERSION === 2508 && +nodeVersion[2] < 2));
// Node 18.6-18.12 and 19.0 (undici 5.7.0-5.11.0) read RequestInit / ResponseInit members from a null dictionary.
// Fixed in 18.13 and 19.1 (undici 5.12.0): https://github.com/nodejs/undici/pull/1687
const NODE_NULL_FETCH_INIT = NODE && !DENO && (NODE_VERSION >= 1806 && NODE_VERSION < 1813 || NODE_VERSION === 1900);
// Node 18.0-18.5 (undici 5.0.0-5.5.1) reads RequestInit members more than once and rejects non-string methods.
// Fixed in 18.6 (undici 5.7.0): https://github.com/nodejs/undici/pull/1507
const NODE_REQUEST_INIT_LEGACY = NODE && !DENO && NODE_VERSION >= 1800 && NODE_VERSION < 1806;
// Node 18.1 (undici 5.1.1) drops the headers of a Headers instance and of an input Request.
// Fixed in 18.2 (undici 5.2.0): https://github.com/nodejs/undici/pull/1401
const NODE_REQUEST_HEADERS_LOSS = NODE && !DENO && NODE_VERSION === 1801;
// Deno 1.2-1.9.0 repeats getters, misses implicit types / Response.error and retains live bodies.
// Fixed in 1.9.1: https://github.com/denoland/deno/pull/10203
const DENO_FETCH_LEGACY = DENO_VERSION >= 102 && (DENO_VERSION < 109 || DENO_VERSION === 109 && DENO_PATCH === 0);
// Deno 1.0-1.1 native Response repeats ResponseInit getters, also through the wrapper, and misses the implicit string type.
const DENO_FETCH_EARLY = DENO_VERSION > 0 && DENO_VERSION < 102;
// Deno 1.9.1-1.10.2 throws on access to unimplemented Request properties, like referrer, mode and signal.
const DENO_REQUEST_STUBS = DENO_VERSION === 109 && DENO_PATCH > 0 || DENO_VERSION === 110 && DENO_PATCH < 3;
// Deno 1.9.1-1.9.2 hangs on a Request from an input Request with headers when the options have no headers.
const DENO_REQUEST_INPUT_HANG = DENO_VERSION === 109 && DENO_PATCH > 0;
// Deno before 1.11 has no Request#signal.
const DENO_REQUEST_SIGNAL = DENO_VERSION > 0 && DENO_VERSION < 111;
// Deno 1.9.1-1.11.0 treats RequestInit / ResponseInit without enumerable properties as empty; fixed in 1.11.1.
const DENO_NON_ENUMERABLE_INIT = DENO_VERSION === 109 && DENO_PATCH > 0 || DENO_VERSION === 110 || DENO_VERSION === 111 && DENO_PATCH === 0;
// Deno 1.15.0-2.9.7 regressed ResponseInit getter order and single reads.
// https://github.com/denoland/deno/pull/12285
// https://github.com/denoland/deno/issues/37158
// Chrome 42-57 reads headers last and twice; fixed in Chrome 58.
const RESPONSE_INIT_ORDER = NODE_FETCH_ORDER || DENO_FETCH_EARLY || DENO_FETCH_LEGACY || DENO_VERSION >= 115 || CHROMIUM_VERSION > 0 && CHROMIUM_VERSION < 58;
// Chrome 54-68 converts method before headers; fixed in Chrome 69.
// https://chromium-review.googlesource.com/c/chromium/src/+/1116418
const REQUEST_INIT_ORDER = NODE_FETCH_ORDER || DENO_FETCH_LEGACY || CHROMIUM_VERSION >= 54 && CHROMIUM_VERSION < 69;
// Node 18-27 alpha and Deno 1.2-2.9.7 call overridden URLSearchParams#toString.
// Bun 0.1.1-0.5.6 has the same bug; fixed in 0.5.7.
// Node: https://github.com/nodejs/undici/issues/6195
// Deno: https://github.com/denoland/deno/issues/37157
// https://fetch.spec.whatwg.org/#concept-bodyinit-extract
const BODY_STRINGIFIER = NODE || DENO || BUN_NATIVE && BUN_VERSION < 5007;
// Bun 0.1.1-0.1.8 ignores dictionary getters; 0.1.9 reads them.
// https://webidl.spec.whatwg.org/#es-dictionary
const BUN_INIT_GETTERS = BUN_VERSION > 0 && BUN_VERSION < 1009;
// Bun 0.2.0-0.5.6 and 0.5.8-1.4.4 extracts Request bodies before dictionary conversion; 0.5.7 passes.
// https://github.com/oven-sh/bun/issues/48468
// https://fetch.spec.whatwg.org/#dom-request
const BUN_REQUEST_BODY = BUN_VERSION >= 2000 && BUN_VERSION !== 5007;
// Bun before 1.0.7 ignores statusText: https://github.com/oven-sh/bun/pull/6151
const BUN_RESPONSE_INIT = BUN_VERSION > 0 && BUN_VERSION < 1000007;
// Bun before 1.4.0 throws synchronously for fetch option errors.
// https://github.com/oven-sh/bun/pull/33649
const BUN_FETCH_ERRORS = BUN_VERSION > 0 && BUN_VERSION < 1004000;
// Native fetch in Bun 0.1.1-0.6.5 omits the form Content-Type unless wrapped; fixed in 0.6.6.
// https://fetch.spec.whatwg.org/#concept-bodyinit-extract
const BUN_FETCH_TYPE = BUN_VERSION > 0 && BUN_VERSION < 6006 && (BUN_NATIVE || BUN_VERSION >= 5007);
// Bun before 0.5.8 stringifies a Request input when options are supplied.
const BUN_REQUEST_INPUT = BUN_VERSION > 0 && BUN_VERSION < 5008;
// Node 18.18.2, 20.8.1, 20.9.0 and 21.0.0 with undici 5.26.3 drop the headers of a Request input
// when options without headers are supplied; fixed in undici 5.26.4.
const UNDICI_REQUEST_INPUT = GLOBAL.process?.versions?.undici === '5.26.3';
// Native Bun before 0.5.7 omits the implicit form type and Request.signal. The wrapper only adds the type.
// https://github.com/oven-sh/bun/pull/2051
// https://github.com/oven-sh/bun/pull/2097
const BUN_BODY_LEGACY = BUN_NATIVE && BUN_VERSION < 5007;

// Deno 1.0-1.1 has no usable native URLSearchParams: the Request wrapper serializes the body first
// and passes the other options through an object that inherits from the dictionary.
// The native Request of Deno 1.2-1.9.0 does not set the form type, so the wrapper is used there too.
// Chrome 42-48 has no native URLSearchParams, the native Response of Chrome 49-53 does not set the form type.
// In Bun 0.2.0-0.5.6 the native Request does not set the form type either.
const REQUEST_INIT_WRAPPED = DENO_VERSION > 0 && DENO_VERSION < 102 || DENO_FETCH_LEGACY
  || CHROMIUM_VERSION > 0 && CHROMIUM_VERSION < 54 || BUN_VERSION >= 2000 && BUN_VERSION < 5007;
// Chrome 54-68 ignores newTarget for native Request / Response; fixed in Chrome 69.
// https://webidl.spec.whatwg.org/#internally-create-a-new-object-implementing-the-interface
// Firefox 39-44 has no class syntax, and native Request / Response are not constructed for a subclass without it.
const BODY_SUBCLASS_BUG = CHROMIUM_VERSION >= 54 && CHROMIUM_VERSION < 69 || FIREFOX_VERSION > 0 && FIREFOX_VERSION < 45;
// Safari 14.0-27.0.1 keeps a reference to URLSearchParams instead of snapshotting its list.
// https://bugs.webkit.org/show_bug.cgi?id=330906
// https://fetch.spec.whatwg.org/#concept-bodyinit-extract
const BODY_SNAPSHOT_BUG = SAFARI_VERSION >= 14 || DENO_FETCH_LEGACY;
// Firefox 39-43 appends a charset to explicit Content-Type headers; fixed in Firefox 44.
// https://bugzilla.mozilla.org/show_bug.cgi?id=918742
const XHR_ADDED_CHARSET = FIREFOX_VERSION > 0 && FIREFOX_VERSION < 44;
// Native Safari 15.4-27.0.1 adds a form Content-Type to GET; Playwright WebKit 27.2 passes.
// https://bugs.webkit.org/show_bug.cgi?id=320791
const XHR_GET_CONTENT_TYPE = SAFARI_NATIVE && (SAFARI_VERSION < 27 || SAFARI_VERSION === 27 && +(safariVersion?.[2] || 0) < 2);
const IE_XHR = !!GLOBAL.document?.documentMode;

function createTrackedSignal() {
  const controller = new GLOBAL.AbortController();
  const { signal } = controller;
  const { addEventListener } = signal;
  const calls = [];
  signal.addEventListener = function (...args) {
    calls.push(this);
    return addEventListener.apply(this, args);
  };
  return { controller, calls };
}

function changingRequestBody(assert) {
  let reads = 0;
  const init = create(defineProperty({}, 'body', { get() {
    assert.same(this, init, 'body getter receiver');
    assert.same(++reads, 1, 'reads the body once');
    return reads === 1 ? 'first' : 'second';
  } }));
  defineProperty(init, 'method', { get() {
    assert.same(this, init, 'non-enumerable method getter receiver');
    return 'POST';
  } });
  return init;
}

if (typeof Request == 'function') {
  QUnit.test('URLSearchParams with Request', assert => {
    const body = new URLSearchParams('a=1&a=2&space=hello+world&unicode=%D0%B0');
    const headers = new Headers({ 'X-Test': 'preserved' });
    const init = { body, headers, method: 'POST' };
    const request = new Request('http://example.com/', init);
    if (!DENO_FETCH_LEGACY && !BUN_BODY_LEGACY) assert.same(request.headers.get('content-type'), 'application/x-www-form-urlencoded;charset=UTF-8');
    if (!NODE_REQUEST_HEADERS_LOSS) assert.same(request.headers.get('x-test'), 'preserved');
    assert.false(headers.has('content-type'), 'does not mutate author headers');
    assert.same(init.body, body, 'does not replace the author body');
    const bound = new Request('http://example.com/', { body: new URL('http://example.com/?b=1').searchParams, method: 'POST' });
    return request.text().then(text => {
      // Deno 1.2.0-1.2.3 re-encodes spaces; fixed in 1.3.0: https://github.com/denoland/deno/pull/7017
      assert.same(text, 'a=1&a=2&space=hello+world&unicode=%D0%B0', 'serialized body');
      return bound.text();
    }).then(text => {
      assert.same(text, 'b=1', 'serialized `searchParams` of a URL');
    });
  });

  // Chromium before 116 corrupts noncharacters in a native list that the `search` setter writes.
  // https://issues.chromium.org/issues/40256685
  QUnit.test('URLSearchParams with Request, UTF-8 noncharacters in a bound list', assert => {
    const query = '__proto__=%EF%B7%90&%EF%BF%BF=x&b=1&b=2';
    const params = new URL(`http://example.com/?${ query }`).searchParams;
    params.append('end', '\uDBFF\uDFFF');
    const request = new Request('http://example.com/', { method: 'POST', body: params });
    return request.text().then(text => assert.same(text, `${ query }&end=%F4%8F%BF%BF`));
  });

  if (DESCRIPTORS) QUnit[NODE_REQUEST_INIT_LEGACY || DENO_NON_ENUMERABLE_INIT ? 'skip' : 'test']('Request reads an ordinary body once', assert => {
    return new Request('http://example.com/', changingRequestBody(assert)).text().then(text => {
      assert.same(text, 'first');
    });
  });

  if (DESCRIPTORS) QUnit.test('Request keeps an undefined body after its getter deletes itself', assert => {
    const proto = defineProperty({}, 'body', { configurable: true, get() { delete proto.body; } });
    const init = create(proto);
    init.method = 'POST';
    const input = { toString() {
      if (!('body' in init)) init.body = 'second';
      return 'http://example.com/';
    } };
    return new Request(input, init).text().then(text => assert.same(text, ''));
  });

  if (typeof Proxy == 'function') QUnit.test('Request accepts an extra option key without a descriptor', assert => {
    const init = new Proxy(defineProperty({ method: 'POST' }, 'body', { get() { return 'first'; } }), {
      ownKeys() { return ['method', 'body', 'extra']; },
    });
    return new Request('http://example.com/', init).text().then(text => assert.same(text, 'first'));
  });

  QUnit.test('URLSearchParams with Request, preserved options', assert => {
    const init = {
      method: 'POST',
      body: 'a=1',
      referrer: '',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      credentials: 'include',
      mode: 'cors',
      redirect: 'manual',
    };
    const stringRequest = new Request('http://example.com/', init);
    init.body = new URLSearchParams('a=1');
    const paramsRequest = new Request('http://example.com/', init);
    const keys = ['url', 'method', 'redirect'];
    if (!DENO_REQUEST_STUBS) keys.push('referrer', 'referrerPolicy', 'cache', 'credentials', 'mode');
    for (const key of keys) {
      assert.same(paramsRequest[key], stringRequest[key], key);
    }
    const copiedRequest = new Request(paramsRequest);
    assert.same(copiedRequest.url, paramsRequest.url, 'copied URL');
    assert.same(copiedRequest.method, paramsRequest.method, 'copied method');
    if (DENO_REQUEST_INPUT_HANG) return;
    const input = new Request('http://example.com/', { method: 'POST', headers: { 'X-Test': 'preserved' } });
    const derived = new Request(input, { method: 'POST', body: new URLSearchParams('b=2') });
    if (!BUN_REQUEST_INPUT && !UNDICI_REQUEST_INPUT && !NODE_REQUEST_HEADERS_LOSS) assert.same(derived.headers.get('x-test'), 'preserved', 'headers of the input Request');
    if (!DENO_FETCH_LEGACY && !BUN_BODY_LEGACY && !BUN_REQUEST_INPUT) {
      assert.same(derived.headers.get('content-type'), 'application/x-www-form-urlencoded;charset=UTF-8', 'type with the input Request');
    }
  });

  if (typeof GLOBAL.AbortController == 'function') QUnit.test('URLSearchParams with Request, signal', assert => {
    function subscriptions(value) {
      const { controller, calls } = createTrackedSignal();
      const { signal } = controller;
      const request = new Request('http://example.com/', { body: value, method: 'POST', signal });
      controller.abort();
      if (!DENO_REQUEST_SIGNAL && (!BUN_VERSION || BUN_VERSION >= 5007)) assert.true(request.signal.aborted, 'propagates abort');
      return calls.length;
    }
    assert.same(subscriptions(new URLSearchParams('a=1')), subscriptions('a=1'), 'preserves signal subscription count');
  });

  // Bun before 0.5.8 accepts a missing input: https://github.com/oven-sh/bun/pull/2427
  QUnit[BUN_VERSION > 0 && BUN_VERSION < 5008 ? 'skip' : 'test']('URLSearchParams with Request, required argument', assert => {
    assert.throws(() => new Request(), 'requires an input');
  });

  if (DESCRIPTORS) QUnit[BUN_INIT_GETTERS || NODE_REQUEST_INIT_LEGACY ? 'skip' : 'test']('URLSearchParams with Request, dictionary conversion', assert => {
    const body = new URLSearchParams('a=1');
    const calls = [];
    const method = { toString() {
      assert.same(this, method, 'method conversion receiver');
      calls.push('convert method');
      body.append('converted', '1');
      return 'POST';
    } };
    const init = defineProperty({ body }, 'headers', { get() {
      assert.same(this, init, 'headers getter receiver');
      calls.push('headers');
      body.append('headers', '1');
      return [['X-Test', 'preserved']];
    } });
    defineProperty(init, 'method', { get() {
      if (!REQUEST_INIT_WRAPPED) assert.same(this, init, 'method getter receiver');
      calls.push('method');
      body.append('method', '1');
      return method;
    } });
    const request = new Request('http://example.com/', init);
    if (!REQUEST_INIT_ORDER) assert.deepEqual(calls, ['headers', 'method', 'convert method'], 'reads and converts each member once');
    assert.same(request.headers.get('x-test'), 'preserved');
    return request.text().then(text => {
      if (!REQUEST_INIT_ORDER && !BUN_REQUEST_BODY && !REQUEST_INIT_WRAPPED) {
        assert.same(text, 'a=1&headers=1&method=1&converted=1', 'extracts the body after dictionary conversion');
      }
    });
  });

  QUnit[BODY_STRINGIFIER ? 'skip' : 'test']('URLSearchParams with Request, internal serialization', assert => {
    const body = new URLSearchParams('a=1');
    body.toString = () => 'wrong';
    return new Request('http://example.com/', { body, method: 'POST' }).text().then(text => {
      assert.same(text, 'a=1', 'does not call an overridden toString');
    });
  });

  QUnit[BODY_SNAPSHOT_BUG ? 'skip' : 'test']('URLSearchParams with Request, body snapshot', assert => {
    const body = new URLSearchParams('a=1');
    const request = new Request('http://example.com/', { body, method: 'POST' });
    body.append('later', 'ignored');
    return request.text().then(text => { assert.same(text, 'a=1'); });
  });

  QUnit.test('URLSearchParams with Request, explicit content type', assert => {
    const request = new Request('http://example.com/', {
      body: new URLSearchParams('a=1'),
      method: 'POST',
      headers: [['cOnTeNt-TyPe', 'application/custom']],
    });
    assert.same(request.headers.get('content-type'), 'application/custom');
    return request.text().then(text => { assert.same(text, 'a=1'); });
  });

  QUnit[BODY_SUBCLASS_BUG ? 'skip' : 'test']('URLSearchParams with Request, subclassing', assert => {
    const Subclass = nativeSubclass ? nativeSubclass(Request) : function (input, init) {
      return Reflect.construct(Request, [input, init], Subclass);
    };
    if (!nativeSubclass) Subclass.prototype = create(Request.prototype, { constructor: { value: Subclass } });
    Subclass.prototype.tag = () => 42;
    const request = new Subclass('http://example.com/', { method: 'POST', body: new URLSearchParams('a=1') });
    assert.true(request instanceof Subclass);
    assert.true(request instanceof Request);
    assert.same(getPrototypeOf(request), Subclass.prototype);
    assert.same(request.tag(), 42);
    if (!DENO_FETCH_LEGACY && !BUN_BODY_LEGACY) assert.same(request.headers.get('content-type'), 'application/x-www-form-urlencoded;charset=UTF-8');
    return request.text().then(text => { assert.same(text, 'a=1'); });
  });
}

// native APIs of another realm are not wrapped and take only native `URLSearchParams` objects
// Chrome 42-48 has no native `URLSearchParams`.
if (GLOBAL.document && typeof Request == 'function' && (!CHROMIUM_VERSION || CHROMIUM_VERSION >= 49)) QUnit.test('URLSearchParams with Request of another realm', assert => {
  const iframe = GLOBAL.document.createElement('iframe');
  GLOBAL.document.documentElement.appendChild(iframe);
  function remove() {
    return GLOBAL.document.documentElement.removeChild(iframe);
  }
  const params = new URLSearchParams('c=3&b=2&a=0');
  params.append('d', '4');
  params.append('__proto__', '5');
  params.append('b', '0');
  params.set('a', '1');
  params.delete('d');
  params.delete('b', '0');
  params.sort();
  let request;
  try {
    request = new iframe.contentWindow.Request('https://example.com/', { body: params, method: 'POST' });
    assert.same(request.headers.get('content-type'), 'application/x-www-form-urlencoded;charset=UTF-8', 'content type');
  } catch (error) {
    remove();
    throw error;
  }
  // Firefox 40-49 stops running the promise jobs of a removed frame: the chain continues on a promise of this realm
  return timeLimitedPromise(10000, new Promise((resolve, reject) => {
    request.text().then(resolve, reject);
  }).then(text => {
    assert.same(text, '__proto__=5&a=1&b=2&c=3', 'serialized body');
  })).then(remove, error => {
    remove();
    throw error;
  });
});

if (typeof Response == 'function') {
  QUnit.test('URLSearchParams with Response', assert => {
    const body = new URLSearchParams('a=1&a=2&space=hello+world&unicode=%D0%B0');
    const headers = new Headers({ 'X-Test': 'preserved' });
    const init = { headers, status: 201, statusText: 'Created' };
    const response = new Response(body, init);
    if (!DENO_FETCH_LEGACY && !BUN_BODY_LEGACY) assert.same(response.headers.get('content-type'), 'application/x-www-form-urlencoded;charset=UTF-8');
    assert.same(response.headers.get('x-test'), 'preserved');
    assert.same(response.status, 201);
    if (!BUN_RESPONSE_INIT) assert.same(response.statusText, 'Created');
    assert.false(headers.has('content-type'), 'does not mutate author headers');
    const bound = new Response(new URL('http://example.com/?b=1').searchParams);
    return response.text().then(text => {
      // Deno 1.2.0-1.2.3 re-encodes spaces; fixed in 1.3.0: https://github.com/denoland/deno/pull/7017
      assert.same(text, 'a=1&a=2&space=hello+world&unicode=%D0%B0', 'serialized body');
      return bound.text();
    }).then(text => {
      assert.same(text, 'b=1', 'serialized `searchParams` of a URL');
    });
  });

  if (DESCRIPTORS) QUnit[BUN_INIT_GETTERS || DENO_NON_ENUMERABLE_INIT ? 'skip' : 'test']('URLSearchParams with Response, dictionary conversion', assert => {
    const body = new URLSearchParams('a=1');
    const calls = [];
    const init = defineProperty({}, 'headers', { get() {
      assert.same(this, init, 'headers getter receiver');
      calls.push('headers');
      body.append('headers', '1');
      return [['X-Test', 'preserved']];
    } });
    defineProperty(init, 'status', { get() {
      assert.same(this, init, 'status getter receiver');
      calls.push('status');
      body.append('status', '1');
      return 201;
    } });
    defineProperty(init, 'statusText', { get() {
      assert.same(this, init, 'statusText getter receiver');
      calls.push('statusText');
      body.append('statusText', '1');
      return 'Created';
    } });
    const response = new Response(body, init);
    if (!RESPONSE_INIT_ORDER && !BUN_RESPONSE_INIT) assert.deepEqual(calls, ['headers', 'status', 'statusText'], 'reads each member once');
    assert.same(response.status, 201);
    if (!BUN_RESPONSE_INIT) assert.same(response.statusText, 'Created');
    assert.same(response.headers.get('x-test'), 'preserved');
    return response.text().then(text => {
      if (!RESPONSE_INIT_ORDER && !BUN_RESPONSE_INIT) assert.same(text, 'a=1&headers=1&status=1&statusText=1', 'extracts the body after dictionary conversion');
    });
  });

  QUnit[BODY_STRINGIFIER ? 'skip' : 'test']('URLSearchParams with Response, internal serialization', assert => {
    const body = new URLSearchParams('a=1');
    body.toString = () => 'wrong';
    return new Response(body).text().then(text => {
      assert.same(text, 'a=1', 'does not call an overridden toString');
    });
  });

  QUnit[BODY_SNAPSHOT_BUG ? 'skip' : 'test']('URLSearchParams with Response, body snapshot', assert => {
    const body = new URLSearchParams('a=1');
    const response = new Response(body);
    body.append('later', 'ignored');
    return response.text().then(text => { assert.same(text, 'a=1'); });
  });

  QUnit.test('URLSearchParams with Response, defaults and explicit content type', assert => {
    if (!DENO_FETCH_LEGACY && !BUN_BODY_LEGACY) {
      assert.same(new Response(new URLSearchParams()).headers.get('content-type'), 'application/x-www-form-urlencoded;charset=UTF-8');
      if (!NODE_NULL_FETCH_INIT) assert.same(new Response(new URLSearchParams(), null).headers.get('content-type'), 'application/x-www-form-urlencoded;charset=UTF-8');
    }
    const response = new Response(new URLSearchParams('a=1'), { headers: [['cOnTeNt-TyPe', 'application/custom']] });
    assert.same(response.headers.get('content-type'), 'application/custom');
    // Bun 0.1.1-1.4.4 does not expose the implicit string Content-Type.
    // https://github.com/oven-sh/bun/issues/8530
    if (!BUN_VERSION && !DENO_FETCH_EARLY && !DENO_FETCH_LEGACY) assert.same(new Response('plain').headers.get('content-type'), 'text/plain;charset=UTF-8', 'other bodies');
    assert.same(new Response().headers.get('content-type'), null, 'absent body');
    // Bun before 1.3.4 allows Response without new; https://webidl.spec.whatwg.org/#es-interface-call
    if (!BUN_VERSION || BUN_VERSION >= 1003004) assert.throws(() => Response(new URLSearchParams()), TypeError, 'requires new');
    return response.text().then(text => { assert.same(text, 'a=1'); });
  });

  // Firefox 39-58 treats null as a string body; fixed in Firefox 59.
  // https://bugzilla.mozilla.org/show_bug.cgi?id=1303025
  // Chrome 42-48 has the same bug; fixed in Chrome 49.
  QUnit[FIREFOX_VERSION > 0 && FIREFOX_VERSION < 59 || CHROMIUM_VERSION > 0 && CHROMIUM_VERSION < 49 ? 'skip' : 'test']('URLSearchParams with Response, null body', assert => {
    assert.same(new Response(null).headers.get('content-type'), null, 'null body');
  });

  // Firefox 39-43 and Bun 0.1.1-1.4.4 accept a body with status 204; fixed in Firefox 44.
  // https://bugzilla.mozilla.org/show_bug.cgi?id=1187011
  // https://github.com/oven-sh/bun/issues/42499
  // Chrome 42-45 also accepts it; fixed in Chrome 46.
  QUnit[BUN_VERSION || FIREFOX_VERSION > 0 && FIREFOX_VERSION < 44
    || CHROMIUM_VERSION > 0 && CHROMIUM_VERSION < 46 ? 'skip' : 'test']('URLSearchParams with Response, null body status', assert => {
    // eslint-disable-next-line unicorn/no-invalid-response-options -- a body with status 204 must throw
    assert.throws(() => new Response(new URLSearchParams(), { status: 204 }), TypeError, 'null body status');
  });

  QUnit[BODY_SUBCLASS_BUG ? 'skip' : 'test']('URLSearchParams with Response, subclassing and statics', assert => {
    const Subclass = nativeSubclass ? nativeSubclass(Response) : function (body) {
      return Reflect.construct(Response, [body], Subclass);
    };
    if (!nativeSubclass) Subclass.prototype = create(Response.prototype, { constructor: { value: Subclass } });
    Subclass.prototype.tag = () => 42;
    const response = new Subclass(new URLSearchParams('a=1'));
    assert.true(response instanceof Subclass);
    assert.true(response instanceof Response);
    assert.same(getPrototypeOf(response), Subclass.prototype);
    assert.same(response.tag(), 42);
    if (!DENO_FETCH_LEGACY && !BUN_BODY_LEGACY) assert.same(response.headers.get('content-type'), 'application/x-www-form-urlencoded;charset=UTF-8');
    return response.text().then(text => { assert.same(text, 'a=1'); });
  });

  // Deno 1.0-1.7.0 lacks error() and requires redirect status; fixed in 1.7.1:
  // https://github.com/denoland/deno/pull/9305 (error() followed in 1.9.1, #10203).
  // Chrome 42 lacks error() and redirect(), Chrome 43 lacks redirect(); fixed in Chrome 44.
  QUnit[DENO_VERSION > 0 && (DENO_VERSION < 107 || DENO_VERSION === 107 && DENO_PATCH === 0)
    || CHROMIUM_VERSION > 0 && CHROMIUM_VERSION < 43 ? 'skip' : 'test']('URLSearchParams with Response, statics', assert => {
    if (!DENO_FETCH_LEGACY) assert.same(Response.error().type, 'error');
    if (CHROMIUM_VERSION !== 43) assert.same(Response.redirect('https://example.com/').headers.get('location'), 'https://example.com/');
  });
}

// Bun before 0.5.7 rejects with Error instead of TypeError.
if (typeof fetch == 'function') QUnit[BUN_VERSION > 0 && BUN_VERSION < 5007 ? 'skip' : 'test']('URLSearchParams with fetch, required argument', assert => {
  return fetch().then(() => {
    assert.true(false, 'must reject');
  }, error => {
    assert.same(error.name, 'TypeError', 'requires an input');
  });
});

if (GLOBAL.document && typeof fetch == 'function') QUnit.test('URLSearchParams with fetch, receiver', assert => {
  const input = { toString() { assert.avoid('must validate the receiver first'); } };
  const init = { method: 'POST', body: new URLSearchParams('a=1') };
  return Promise.all([[input], [input, init]].map(args => {
    return Promise.try(() => fetch.call({}, ...args)).then(() => {
      assert.true(false, 'must reject');
    }, error => {
      assert.same(error.name, 'TypeError', 'rejects an invalid receiver');
    });
  }));
});

// Chrome 54-63 does not reject with an error of a dictionary getter; fixed in Chrome 64.
// https://crbug.com/666661
if (typeof fetch == 'function' && DESCRIPTORS) QUnit[BUN_FETCH_ERRORS || DENO_NON_ENUMERABLE_INIT
  || CHROMIUM_VERSION >= 54 && CHROMIUM_VERSION < 64 ? 'skip' : 'test']('URLSearchParams with fetch, dictionary errors', assert => {
  const error = new Error('body getter');
  const init = defineProperty({}, 'body', { get() { throw error; } });
  return fetch('http://example.com/', init).then(() => {
    assert.true(false, 'must reject');
  }, error_ => {
    assert.same(error_, error, 'rejects instead of throwing synchronously');
  });
});

if (GLOBAL.navigator?.sendBeacon) QUnit.test('URLSearchParams with sendBeacon, receiver', assert => {
  const input = { toString() {
    // Chrome before 43 has no accessors on DOM prototypes to check the receiver with.
    if (!CHROMIUM_VERSION || CHROMIUM_VERSION >= 43) assert.avoid('must validate the receiver first');
  } };
  const params = new URLSearchParams('a=1');
  for (const receiver of [{}, create(getPrototypeOf(GLOBAL.navigator)), null]) {
    assert.throws(() => GLOBAL.navigator.sendBeacon.call(receiver, input, params));
  }
});

if (typeof XMLHttpRequest == 'function') QUnit.test('URLSearchParams with XMLHttpRequest, receiver and argument validation', assert => {
  const xhr = new XMLHttpRequest();
  let conversions = 0;
  const counted = { toString() {
    conversions++;
    return 'GET';
  } };
  // Without an own readyState getter on the prototype, the receiver cannot be validated before conversion.
  let hasReadyStateGetter = false;
  if (DESCRIPTORS) try {
    hasReadyStateGetter = typeof getOwnPropertyDescriptor(XMLHttpRequest.prototype, 'readyState')?.get == 'function';
  } catch { /* old Firefox XPConnect WrappedNative prototypes throw on getOwnPropertyDescriptor */ }
  if (hasReadyStateGetter) {
    for (const receiver of [{}, create(XMLHttpRequest.prototype), null]) {
      assert.throws(() => XMLHttpRequest.prototype.open.call(receiver, counted, '/'));
      assert.throws(() => XMLHttpRequest.prototype.setRequestHeader.call(receiver, counted, '1'));
    }
    assert.same(conversions, 0, 'validates receiver before converting arguments');
  }
  assert.throws(() => xhr.open(counted));
  assert.throws(() => xhr.setRequestHeader(counted));
  assert.same(conversions, 0, 'checks required arguments before converting them');
  assert.throws(() => xhr.open('\u0100', counted), TypeError);
  assert.same(conversions, 0, 'rejects non-ByteString methods before converting URL');
  xhr.open('GET', '/');
  assert.same(xhr.readyState, 1, 'opens a valid request');
  xhr.setRequestHeader('X-Test', '1');
});

const nodeFS = NODE && !DENO && getBuiltInNodeModule('fs');
const nodeVM = NODE && !DENO && getBuiltInNodeModule('vm');
if (nodeFS && nodeVM) QUnit.test('URLSearchParams with preinstalled XMLHttpRequest wrappers', assert => {
  // eslint-disable-next-line node/no-sync -- a synchronous API keeps the test synchronous
  const bundle = nodeFS.readFileSync('packages/core-js-bundle/index.js', 'utf8');
  function runWithXHR(XMLHttpRequest) {
    const context = nodeVM.createContext({ XMLHttpRequest });
    nodeVM.runInContext(bundle, context);
    return nodeVM.runInContext('globalThis', context);
  }

  // React Native / WebView bridge style: expects strings, stores URL without converting in open, ignores credentials.
  {
    const calls = [];
    function MockXHR() {
      this.method = null;
      this.url = null;
      this.readyState = 0;
      this.onreadystatechange = null;
    }
    MockXHR.prototype.open = function open(method, url, ...rest) {
      if (!this || typeof this != 'object') throw new TypeError('Illegal invocation');
      this.method = method.toUpperCase();
      this.url = url;
      this.readyState = 1;
      calls.push(['open', this.method, typeof url, JSON.stringify(url), rest.length ? rest[0] : undefined]);
      if (typeof this.onreadystatechange == 'function') this.onreadystatechange();
    };
    MockXHR.prototype.setRequestHeader = function setRequestHeader(name, value) {
      if (!this || typeof this != 'object') throw new TypeError('Illegal invocation');
      const lower = name.toLowerCase();
      const stringValue = String(value);
      calls.push(['header', lower, stringValue]);
    };
    MockXHR.prototype.send = function send(data) {
      calls.push(['send', this.method, this.url, data]);
    };

    const g = runWithXHR(MockXHR);
    const xhr = new g.XMLHttpRequest();
    const body = new g.URLSearchParams('a=1');

    xhr.open('GET', '/', true, 'user', 'pass');
    xhr.send(body);
    xhr.open('gEt', new g.URL('https://example.com/a'));
    xhr.send(body);
    xhr.open('hEaD', '/', true, 7, { toString() { return 'pw'; } });
    xhr.send(body);

    xhr.open('PUT', '/put');
    xhr.send(body);

    xhr.open('POST', '/custom');
    xhr.setRequestHeader('Content-Type', 'application/custom');
    xhr.open({ toString() {
      xhr.send(body);
      return 'POST';
    } }, new g.URL('https://example.com/next'), true, 1, 2);
    xhr.send(body);

    xhr.open('POST', '/nonstring-header');
    xhr.setRequestHeader({ toString() { return 'Content-Type'; } }, 'application/from-object');
    xhr.send(body);

    xhr.open('POST', '/throwing-value');
    assert.throws(() => xhr.setRequestHeader('Content-Type', { toString() { throw new Error('value'); } }));
    xhr.send(body);

    xhr.onreadystatechange = () => {
      if (xhr.readyState === 1) {
        xhr.onreadystatechange = null;
        xhr.setRequestHeader('Content-Type', 'application/reentrant');
      }
    };
    xhr.open('POST', '/reentrant');
    xhr.send(body);

    xhr.open('GET', 'a\uD800b');

    let primitiveReceiverConversions = 0;
    const primitiveBomb = { toString() {
      primitiveReceiverConversions++;
      throw new RangeError('should not run');
    } };
    for (const receiver of [null, undefined]) {
      assert.throws(() => g.XMLHttpRequest.prototype.open.call(receiver, primitiveBomb, '/'), TypeError);
      assert.throws(() => g.XMLHttpRequest.prototype.setRequestHeader.call(receiver, primitiveBomb, '1'), TypeError);
    }
    assert.same(primitiveReceiverConversions, 0, 'rejects primitive receiver before conversion even without readyState getter');

    assert.deepEqual(calls, [
      ['open', 'GET', 'string', '"/"', true],
      ['send', 'GET', '/', 'a=1'],
      ['open', 'GET', 'string', '"https://example.com/a"', undefined],
      ['send', 'GET', 'https://example.com/a', 'a=1'],
      ['open', 'HEAD', 'string', '"/"', true],
      ['send', 'HEAD', '/', 'a=1'],
      ['open', 'PUT', 'string', '"/put"', undefined],
      ['header', 'content-type', 'application/x-www-form-urlencoded;charset=UTF-8'],
      ['send', 'PUT', '/put', 'a=1'],
      ['open', 'POST', 'string', '"/custom"', undefined],
      ['header', 'content-type', 'application/custom'],
      ['send', 'POST', '/custom', 'a=1'],
      ['open', 'POST', 'string', '"https://example.com/next"', true],
      ['header', 'content-type', 'application/x-www-form-urlencoded;charset=UTF-8'],
      ['send', 'POST', 'https://example.com/next', 'a=1'],
      ['open', 'POST', 'string', '"/nonstring-header"', undefined],
      ['header', 'content-type', 'application/from-object'],
      ['send', 'POST', '/nonstring-header', 'a=1'],
      ['open', 'POST', 'string', '"/throwing-value"', undefined],
      ['header', 'content-type', 'application/x-www-form-urlencoded;charset=UTF-8'],
      ['send', 'POST', '/throwing-value', 'a=1'],
      ['open', 'POST', 'string', '"/reentrant"', undefined],
      ['header', 'content-type', 'application/reentrant'],
      ['send', 'POST', '/reentrant', 'a=1'],
      ['open', 'GET', 'string', '"a\uFFFDb"', undefined],
    ], 'preserves string arguments and tracks state across JS XHR bridge calls');
  }

  // Sentry-style wrapper reading URL before delegating, plus receiver/arity/ByteString validation and filtering.
  {
    const headers = [];
    const brands = new WeakSet();
    function WrappedXHR() {
      brands.add(this);
      this.headers = [];
    }
    defineProperty(WrappedXHR.prototype, 'readyState', {
      configurable: true,
      get() {
        if (!brands.has(this)) throw new TypeError('Illegal invocation');
        return 0;
      },
    });
    WrappedXHR.prototype.open = function open(...args) {
      if (!brands.has(this)) throw new TypeError('Illegal invocation');
      if (args.length < 2) throw new TypeError('2 arguments required');
      const [method, url] = args;
      const parsed = typeof url == 'string' ? url : String(url);
      if (method === 'bad method') throw new Error('invalid method');
      this.method = method;
      this.url = parsed;
      this.openArgs = args;
      this.headers = [];
    };
    WrappedXHR.prototype.setRequestHeader = function setRequestHeader(name, value) {
      if (!brands.has(this)) throw new TypeError('Illegal invocation');
      if (arguments.length < 2) throw new TypeError('2 arguments required');
      if (name === 'X-Drop') return;
      this.headers.push([name.toLowerCase(), String(value)]);
    };
    WrappedXHR.prototype.send = function send() {
      headers.push(this.headers.slice());
    };

    const g = runWithXHR(WrappedXHR);
    const xhr = new g.XMLHttpRequest();
    const body = new g.URLSearchParams('a=1');

    xhr.open('POST', '/prev');
    xhr.setRequestHeader('X-Drop', 'ignored');
    xhr.setRequestHeader('Content-Type', 'application/custom');
    assert.throws(() => xhr.open('bad method', new g.URL('https://example.com/'), true, 'user', 'pass'));
    xhr.send(body);
    assert.deepEqual(headers.pop(), [['content-type', 'application/custom']], 'failed open restores state even with URL and string credentials');

    const extra = { extra: 1 };
    xhr.open('POST', '/args', false, null, undefined, extra);
    assert.deepEqual(xhr.openArgs, ['POST', '/args', false, null, undefined, extra], 'preserves async, nullish credentials and extra arguments');
    xhr.open('POST', '/args', true, 7, { toString() { return 'p\uD800'; } });
    assert.deepEqual(xhr.openArgs, ['POST', '/args', true, '7', 'p\uFFFD'], 'converts non-nullish credentials to USVString');
    xhr.open('a\u00FF', '/max-bytestring');
    assert.same(xhr.method, 'a\u00FF', 'allows ByteString code units up to 0xFF');

    xhr.open('POST', '/reent-fail');
    assert.throws(() => xhr.open('bad method', { toString() {
      xhr.open('POST', '/inner');
      xhr.setRequestHeader('Content-Type', 'application/inner');
      return '/bad';
    } }));
    xhr.send(body);
    assert.deepEqual(headers.pop(), [['content-type', 'application/inner']], 'failed open restores reentrant inner request');

    let conversions = 0;
    const bomb = { toString() {
      conversions++;
      throw new RangeError('should not run');
    } };
    for (const receiver of [{}, create(g.XMLHttpRequest.prototype), null]) {
      assert.throws(() => g.XMLHttpRequest.prototype.open.call(receiver, bomb, '/'), TypeError);
      assert.throws(() => g.XMLHttpRequest.prototype.setRequestHeader.call(receiver, bomb, '1'), TypeError);
    }
    assert.throws(() => xhr.open(bomb), TypeError);
    assert.throws(() => xhr.setRequestHeader(bomb), TypeError);
    g.RegExp.prototype.exec.call(/keep/, 'keep');
    assert.throws(() => xhr.open('\u0100', bomb), g.TypeError);
    assert.throws(() => xhr.open('a\u0100', bomb), g.TypeError);
    assert.same(g.RegExp.lastMatch, 'keep', 'ByteString check does not clobber RegExp statics');
    assert.same(conversions, 0, 'invalid receiver, missing arguments and non-ByteString method reject before conversion');

    // Facade wrapper inheriting XHR.prototype for instanceof, delegating to an inner XHR with own instance readyState.
    function FacadeXHR() {
      const inner = new WrappedXHR();
      this.inner = inner;
      defineProperty(this, 'readyState', {
        configurable: true,
        get() { return inner.readyState; },
      });
    }
    FacadeXHR.prototype = create(WrappedXHR.prototype);
    FacadeXHR.prototype.constructor = FacadeXHR;
    FacadeXHR.prototype.open = function open(...args) {
      return this.inner.open(...args);
    };
    FacadeXHR.prototype.setRequestHeader = function setRequestHeader(name, value) {
      return this.inner.setRequestHeader(name, value);
    };
    FacadeXHR.prototype.send = function send(data) {
      return this.inner.send(data);
    };
    const gFacade = runWithXHR(FacadeXHR);
    const facadeXhr = new gFacade.XMLHttpRequest();
    assert.same(facadeXhr.readyState, 0, 'facade exposes own instance readyState');
    facadeXhr.open('POST', '/facade');
    facadeXhr.setRequestHeader('X-Facade', '1');
    facadeXhr.send(new gFacade.URLSearchParams('a=1'));
    assert.deepEqual(headers.pop(), [
      ['x-facade', '1'],
      ['content-type', 'application/x-www-form-urlencoded;charset=UTF-8'],
    ], 'facade wrapper inheriting XHR prototype handles open, setRequestHeader and send');
    facadeXhr.open('POST', '/facade-str');
    facadeXhr.send('plain');
    assert.deepEqual(headers.pop(), [], 'facade wrapper handles non-URLSearchParams body');
  }
});

const TEST_SERVER = GLOBAL.TEST_SERVER || (karma ? '/core-js-echo' : undefined);
if (TEST_SERVER) {
  // QUnit 3 defaults to 3 seconds; network tests need the same 10s limit as timeLimitedPromise.
  const FORM_CONTENT_TYPE = 'application/x-www-form-urlencoded;charset=utf-8';
  function body() {
    return new URLSearchParams('a=1&a=2&space=hello+world&unicode=%D0%B0');
  }
  const expectedBody = 'a=1&a=2&space=hello+world&unicode=%D0%B0';
  function checkEcho(assert, result, contentType, checkContentType = true, method = 'POST') {
    if (DENO_VERSION !== 102) assert.same(result.body, expectedBody, 'serialized body');
    if (checkContentType && (!(DENO_FETCH_LEGACY || BUN_FETCH_TYPE) || contentType === 'application/custom')) assert.same(result.contentType.toLowerCase().replaceAll(/;\s+/g, ';'), contentType, 'content type');
    assert.same(result.method, method, 'method');
  }

  if (typeof fetch == 'function') QUnit.test('URLSearchParams with fetch', assert => {
    assert.timeout?.(10000);
    return timeLimitedPromise(10000, Promise.all([undefined, 'application/custom'].map(contentType => {
      return fetch(TEST_SERVER, {
        method: 'POST',
        body: body(),
        headers: contentType ? { 'Content-Type': contentType } : {},
      }).then(response => response.json()).then(result => {
        checkEcho(assert, result, contentType || FORM_CONTENT_TYPE);
      });
    })));
  });

  if (typeof fetch == 'function' && DESCRIPTORS) QUnit[DENO_NON_ENUMERABLE_INIT ? 'skip' : 'test']('fetch reads an ordinary body once', assert => {
    assert.timeout?.(10000);
    return timeLimitedPromise(10000, fetch(TEST_SERVER, changingRequestBody(assert)).then(response => response.json()).then(result => {
      assert.same(result.body, 'first');
    }));
  });

  if (typeof fetch == 'function' && typeof Request == 'function') QUnit.test('URLSearchParams with fetch, Request input', assert => {
    assert.timeout?.(10000);
    const request = new Request(TEST_SERVER, { method: 'POST', body: body(), headers: { 'Content-Type': 'application/custom' } });
    return timeLimitedPromise(10000, fetch(request).then(response => response.json()).then(result => {
      checkEcho(assert, result, 'application/custom');
    }));
  });

  if (typeof fetch == 'function' && typeof GLOBAL.AbortController == 'function') QUnit.test('URLSearchParams with fetch, signal', assert => {
    assert.timeout?.(10000);
    function subscriptions(value) {
      const { controller, calls } = createTrackedSignal();
      const { signal } = controller;
      return fetch(TEST_SERVER, { body: value, method: 'POST', signal }).then(response => response.json()).then(result => {
        assert.same(result.body, 'a=1');
        return calls.length;
      });
    }
    return timeLimitedPromise(10000, Promise.all([subscriptions(new URLSearchParams('a=1')), subscriptions('a=1')]).then(([params, string]) => {
      assert.same(params, string, 'preserves signal subscription count');
    }));
  });

  if (typeof fetch == 'function' && DESCRIPTORS) QUnit.test('URLSearchParams with fetch, dictionary conversion', assert => {
    assert.timeout?.(10000);
    const params = new URLSearchParams('a=1');
    let calls = 0;
    const init = defineProperty({ body: params }, 'method', { get() {
      if (!REQUEST_INIT_WRAPPED) assert.same(this, init, 'method getter receiver');
      calls++;
      params.append('method', '1');
      return 'POST';
    } });
    return timeLimitedPromise(10000, fetch(TEST_SERVER, init).then(response => response.json()).then(result => {
      // Deno 1.5.0-1.9.0 reads method twice; fixed by #10203.
      if (!(DENO_FETCH_LEGACY && DENO_VERSION >= 105)) assert.same(calls, 1, 'reads the getter once');
      if (!REQUEST_INIT_WRAPPED) assert.same(result.body, 'a=1&method=1', 'extracts the body after dictionary conversion');
      assert.same(result.method, 'POST', 'method');
    }));
  });

  if (typeof XMLHttpRequest == 'function') {
    function send(xhr, data) {
      return new Promise((resolve, reject) => {
        xhr.onload = () => { resolve(JSON.parse(xhr.responseText)); };
        xhr.onerror = reject;
        xhr.send(data);
      });
    }

    QUnit.test('URLSearchParams with XMLHttpRequest', assert => {
      assert.timeout?.(10000);
      const cases = [
        ['POST', undefined, FORM_CONTENT_TYPE],
        ['PUT', undefined, FORM_CONTENT_TYPE],
        ['POST', 'application/custom', 'application/custom'],
        ['POST', 'application/custom;charset=iso-8859-1', 'application/custom;charset=utf-8'],
      ];
      return timeLimitedPromise(10000, Promise.all(cases.map(([method, contentType, expected]) => {
        const xhr = new XMLHttpRequest();
        xhr.open(method, TEST_SERVER);
        if (contentType) xhr.setRequestHeader('cOnTeNt-TyPe', contentType);
        return send(xhr, body()).then(result => {
          // IE11 does not rewrite an explicit charset for string bodies.
          // https://xhr.spec.whatwg.org/#the-send()-method
          checkEcho(assert, result, expected, !(XHR_ADDED_CHARSET && contentType === 'application/custom')
            && !(IE_XHR && contentType === 'application/custom;charset=iso-8859-1'), method);
        });
      })));
    });

    QUnit.test('URLSearchParams with XMLHttpRequest, internal serialization', assert => {
      assert.timeout?.(10000);
      const xhr = new XMLHttpRequest();
      const params = new URLSearchParams('a=1');
      params.toString = () => { throw new Error('must not call toString'); };
      xhr.open('POST', TEST_SERVER);
      return timeLimitedPromise(10000, send(xhr, params).then(result => {
        assert.same(result.body, 'a=1', 'serializes the internal list');
        xhr.open('GET', TEST_SERVER);
        return send(xhr, params);
      }).then(result => {
        assert.same(result.body, '', 'GET ignores the body without converting it');
      }));
    });

    QUnit.test('URLSearchParams with XMLHttpRequest, reopening and reentrancy', assert => {
      assert.timeout?.(10000);
      const xhr = new XMLHttpRequest();
      xhr.open('POST', TEST_SERVER);
      xhr.setRequestHeader('Content-Type', 'application/custom');
      xhr.open('POST', TEST_SERVER);
      return timeLimitedPromise(10000, send(xhr, body()).then(result => {
        checkEcho(assert, result, FORM_CONTENT_TYPE);
        xhr.onreadystatechange = () => {
          if (xhr.readyState === 1) {
            xhr.onreadystatechange = null;
            xhr.setRequestHeader('Content-Type', 'application/reentrant');
          }
        };
        xhr.open('POST', TEST_SERVER);
        return send(xhr, body());
      }).then(result => {
        checkEcho(assert, result, 'application/reentrant', !XHR_ADDED_CHARSET);
      }));
    });

    QUnit.test('URLSearchParams with XMLHttpRequest, GET and header conversion', assert => {
      assert.timeout?.(10000);
      const xhr = new XMLHttpRequest();
      let conversions = 0;
      xhr.open('POST', TEST_SERVER);
      const valueError = new Error('header value');
      assert.throws(() => xhr.setRequestHeader('Content-Type', { toString() { throw valueError; } }), valueError, 'propagates header value conversion error');
      return timeLimitedPromise(10000, send(xhr, body()).then(result => {
        checkEcho(assert, result, FORM_CONTENT_TYPE);
        xhr.open('POST', TEST_SERVER);
        xhr.setRequestHeader({ toString() {
          conversions++;
          return 'Content-Type';
        } }, 'application/custom');
        assert.same(conversions, 1, 'converts header names once');
        return send(xhr, body());
      }).then(result => {
        checkEcho(assert, result, 'application/custom', !XHR_ADDED_CHARSET);
        xhr.open('GET', TEST_SERVER);
        return send(xhr, body());
      }).then(result => {
        assert.same(result.body, '', 'GET ignores the body');
        if (!XHR_GET_CONTENT_TYPE) assert.same(result.contentType, null, 'GET does not add a body content type');
      }));
    });

    // IE11, Firefox 39-43 and Chrome before 55 discard the previous request after an invalid open().
    // Firefox 44 and Chrome 55 preserve it; https://xhr.spec.whatwg.org/#the-open()-method
    QUnit[IE_XHR || FIREFOX_VERSION > 0 && FIREFOX_VERSION < 44
      || CHROMIUM_VERSION > 0 && CHROMIUM_VERSION < 55 ? 'skip' : 'test']('URLSearchParams with XMLHttpRequest, failed open', assert => {
      assert.timeout?.(10000);
      const xhr = new XMLHttpRequest();
      xhr.open('POST', TEST_SERVER);
      xhr.setRequestHeader('Content-Type', 'application/custom');
      assert.throws(() => xhr.open('invalid method', TEST_SERVER), 'invalid open');
      return timeLimitedPromise(10000, send(xhr, body()).then(result => {
        checkEcho(assert, result, 'application/custom', !XHR_ADDED_CHARSET);
      }));
    });

    QUnit.test('URLSearchParams with XMLHttpRequest, open argument conversion', assert => {
      assert.timeout?.(10000);
      const error = new Error('conversion');
      const cases = [
        trigger => [trigger, TEST_SERVER],
        trigger => ['POST', trigger],
        trigger => ['POST', TEST_SERVER, true, trigger],
        trigger => ['POST', TEST_SERVER, true, 'user', trigger],
      ];
      return timeLimitedPromise(10000, Promise.all(cases.map(makeArgs => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', TEST_SERVER);
        xhr.setRequestHeader('Content-Type', 'application/custom');
        let response;
        const trigger = { toString() {
          response = send(xhr, body());
          throw error;
        } };
        assert.throws(() => xhr.open(...makeArgs(trigger)), error, 'propagates the conversion error');
        return response.then(result => {
          checkEcho(assert, result, 'application/custom', !XHR_ADDED_CHARSET);
        });
      })));
    });

    if (GLOBAL.navigator?.sendBeacon) QUnit.test('URLSearchParams with sendBeacon', assert => {
      assert.timeout?.(10000);
      const id = `${ Math.random() }-${ Date.now() }`;
      const deadline = Date.now() + 10000;
      const url = `${ TEST_SERVER }?beacon=${ id }`;
      assert.throws(() => GLOBAL.navigator.sendBeacon(), 'requires a URL');
      const params = body();
      params.toString = () => { throw new Error('must not call toString'); };
      const input = { toString() {
        params.set('space', 'hello world');
        params.append('converted', '1');
        return url;
      } };
      assert.true(GLOBAL.navigator.sendBeacon(input, params), 'queued');
      return timeLimitedPromise(10000, new Promise((resolve, reject) => {
        function poll() {
          const xhr = new XMLHttpRequest();
          xhr.open('GET', url);
          xhr.onerror = reject;
          xhr.onload = () => {
            if (xhr.status === 204 && Date.now() < deadline) setTimeout(poll, 20);
            else if (xhr.status === 204) reject(new Error('Beacon was not received'));
            else resolve(JSON.parse(xhr.responseText));
          };
          xhr.send();
        }
        poll();
      })).then(result => {
        assert.same(result.body, `${ expectedBody }&converted=1`, 'converts the URL before extracting the body');
        // Chrome before 43 does not send the type of a Blob.
        if (!CHROMIUM_VERSION || CHROMIUM_VERSION >= 43) assert.same(result.contentType.toLowerCase().replaceAll(/;\s+/g, ';'), FORM_CONTENT_TYPE, 'content type');
        assert.same(result.method, 'POST', 'method');
      });
    });
  }
}
