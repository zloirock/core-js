/* eslint-disable unicorn/prefer-url-href, unicorn/relative-url-style -- required for testing */
import { checkNoArraySpecies } from '../helpers/helpers.js';
import { BUN, DESCRIPTORS, GLOBAL, NODE, DENO, DENO_URL_READS_SPECIES, DENO_VERSION } from '../helpers/constants.js';
import urlTestData from '../wpt-url-resources/urltestdata.js';
import javascriptURLTestData from '../wpt-url-resources/urltestdata-javascript-only.js';
import settersTestData from '../wpt-url-resources/setters.js';
import toASCIITestData from '../wpt-url-resources/toascii.js';

const { hasOwnProperty } = Object.prototype;

// --- Defects of the natives that the polyfill replaces ---
// Native Firefox 94-105 checks the UTF-16 label length before IDNA mapping; fixed in 106.
// https://bugzilla.mozilla.org/show_bug.cgi?id=1788115
// Native Deno 1.2.0 keeps the base host in network-path references; fixed in 1.2.1.
// https://github.com/denoland/deno/pull/6807

// Engines without `String.prototype.normalize` use the polyfill, which does not normalize domains there
// and rejects the compatibility characters it does not map itself.
// eslint-disable-next-line es/no-string-prototype-normalize -- detection
const NORMALIZE_EXISTS = typeof String.prototype.normalize == 'function';
// the native method of Deno before 1.8 leaves a string as it is
// eslint-disable-next-line es/no-string-prototype-normalize -- detection
const NORMALIZE = NORMALIZE_EXISTS && 'A\u030A'.normalize('NFC') === '\u00C5';
const nodeVersion = NODE && !DENO ? GLOBAL.process.versions.node.split('.') : [0, 0];
const NODE_VERSION = nodeVersion[0] * 100 + +nodeVersion[1];
// The native `URL` is used in Node 18.20, 20.12+, 21.7+ and 22+.
const NODE_NATIVE = NODE_VERSION >= 1820 && NODE_VERSION < 1900 || NODE_VERSION >= 2012 && NODE_VERSION < 2100 || NODE_VERSION >= 2107;
const CHROMIUM_VERSION = +(/(?:Chrome|Chromium)\/(\d+)/.exec(GLOBAL.navigator?.userAgent)?.[1] || 0);
// Firefox 122 shipped the new parser of non-special URLs, Firefox 123 reverted it till 133
const FIREFOX_122 = /Firefox\/122\./.test(GLOBAL.navigator?.userAgent);

QUnit.test('URL constructor', assert => {
  if (!DENO_URL_READS_SPECIES) checkNoArraySpecies(assert, () => new URL('c', 'https://a/b/d'));

  assert.isFunction(URL);
  // Deno 1.10 exposes arity 2.
  assert.arity(URL, 1);
  assert.name(URL, 'URL');
  // Deno 1.x implements this API in JavaScript without native-looking source strings.
  if (!NODE && !DENO) assert.looksNative(URL);

  if (URL.createObjectURL) assert.enumerable(URL, 'createObjectURL');
  if (URL.revokeObjectURL) assert.enumerable(URL, 'revokeObjectURL');

  assert.same(String(new URL('http://www.domain.com/a/b')), 'http://www.domain.com/a/b');
  assert.same(String(new URL('/c/d', 'http://www.domain.com/a/b')), 'http://www.domain.com/c/d');
  assert.same(String(new URL('b/c', 'http://www.domain.com/a/b')), 'http://www.domain.com/a/b/c');
  assert.same(String(new URL('b/c', new URL('http://www.domain.com/a/b'))), 'http://www.domain.com/a/b/c');
  assert.same(String(new URL({ toString: () => 'https://example.org/' })), 'https://example.org/');

  assert.same(String(new URL('nonspecial://example.com/')), 'nonspecial://example.com/');

  // SPECIAL_AUTHORITY_SLASHES state - special schemes without base
  assert.same(String(new URL('http://example.com/path')), 'http://example.com/path', 'special authority slashes with //');
  assert.same(String(new URL('http:/example.com/path')), 'http://example.com/path', 'special authority slashes with single /');
  assert.same(String(new URL('http:example.com/path')), 'http://example.com/path', 'special authority slashes without /');
  assert.same(String(new URL('https:////example.com/path')), 'https://example.com/path', 'special authority slashes with extra /');

  assert.same(String(new URL('https://測試')), 'https://xn--g6w251d/', 'unicode parsing');
  assert.same(String(new URL('https://xxпривет.тест')), 'https://xn--xx-flcmn5bht.xn--e1aybc/', 'unicode parsing');
  assert.same(String(new URL('https://xxПРИВЕТ.тест')), 'https://xn--xx-flcmn5bht.xn--e1aybc/', 'unicode parsing');
  assert.same(String(new URL('http://Example.com/', 'https://example.org/')), 'http://example.com/');
  assert.same(String(new URL('https://Example.com/', 'https://example.org/')), 'https://example.com/');
  assert.same(String(new URL('nonspecial://Example.com/', 'https://example.org/')), 'nonspecial://Example.com/');
  assert.same(String(new URL('http:Example.com/', 'https://example.org/')), 'http://example.com/');
  assert.same(String(new URL('https:Example.com/', 'https://example.org/')), 'https://example.org/Example.com/');
  assert.same(String(new URL('nonspecial:Example.com/', 'https://example.org/')), 'nonspecial:Example.com/');

  assert.same(String(new URL('http://0300.168.0xF0')), 'http://192.168.0.240/');
  assert.same(String(new URL('http://[20:0:0:1:0:0:0:ff]')), 'http://[20:0:0:1::ff]/');
  assert.throws(() => new URL('http://257.168.0xF0'), 'invalid IPv4: octet > 255'); // accepted by native Firefox 57-118
  assert.same(String(new URL('http://0300.168.0xG0')), 'http://0300.168.0xg0/', 'incorrect IPv4 parsed as host');

  // no error in Chrome 67 and Safari 14
  // Firefox 57-118 also accepts these invalid numeric hosts.
  // https://bugzilla.mozilla.org/show_bug.cgi?id=1723456
  assert.throws(() => new URL('http://1.2.3.4.5/'), 'IPv4 with > 4 parts');
  assert.throws(() => new URL('http://a.b.c.d.5/'), 'host ending in number with non-numeric parts');
  assert.throws(() => new URL('http://foo.1/'), 'host ending in number with non-IPv4');

  // https://url.spec.whatwg.org/#forbidden-domain-code-point
  // no error in Safari 14
  // https://bugs.webkit.org/show_bug.cgi?id=232034
  assert.throws(() => new URL('http://a\u0001b.example.com/'), 'C0 control in a domain');
  assert.throws(() => new URL('https://a\u001Fb/'), 'C0 control in a domain');
  assert.throws(() => new URL('ws://a\u000Bb/'), 'C0 control in a domain');
  // Firefox discards the file host: https://bugzilla.mozilla.org/show_bug.cgi?id=1507354
  // assert.throws(() => new URL('file://a\u000Cb/c'), 'C0 control in a file: domain'); // 'ab' in Chromium and WebKit, '' in FF
  assert.throws(() => new URL('http://a\u007Fb.example.com/'), 'DELETE in a domain'); // accepted by native Firefox 57-97
  // Native Firefox 57-93 accepts these disallowed IDNA code points.
  assert.throws(() => new URL('http://a\u0085b.example.com/'), 'C1 control in a domain');
  assert.throws(() => new URL('http://a\u202Eb.example.com/'), 'right-to-left override in a domain');
  assert.throws(() => new URL('http://a\uFFFDb.example.com/'), 'replacement character in a domain');
  assert.throws(() => new URL('http://a\uFDD0b.example.com/'), 'noncharacter in a domain');
  assert.throws(() => new URL('http://a\uFFFFb.example.com/'), 'noncharacter in a domain');
  assert.throws(() => new URL('http://a\uE000b.example.com/'), 'private use character in a domain');
  assert.throws(() => new URL('http://a\uD800b.example.com/'), 'lone surrogate in a domain');
  // assert.throws(() => new URL('http://a\u00A0b.example.com/'), 'no-break space in a domain'); // 'a%20b.example.com' in Chromium
  // assert.throws(() => new URL('http://a\u3000b.example.com/'), 'ideographic space in a domain'); // 'a%20b.example.com' in Chromium
  assert.throws(() => new URL('http://a\uFF03b.example.com/'), 'full-width form of a forbidden domain code point'); // no error in Chrome 67 and 109
  // Native Node 10-14 accepts a domain mapped to an empty string; fixed in Node 15.0.0.
  // https://github.com/nodejs/node/pull/33770
  assert.throws(() => new URL('http://\u00AD/'), 'domain mapped to the empty string');

  // the forbidden host code point set is smaller - an opaque host keeps them percent-encoded
  // TypeError in Safari 16, '' in Chrome 67 and 109
  // https://bugs.webkit.org/show_bug.cgi?id=235709
  if (URL.parse('nonspecial://a\u0001b/')?.hostname === 'a%01b') {
    assert.same(new URL('nonspecial://a\u0001b/').hostname, 'a%01b', 'C0 control in an opaque host');
    assert.same(new URL('nonspecial://a\u007Fb/').hostname, 'a%7Fb', 'DELETE in an opaque host');
  }

  // https://www.unicode.org/reports/tr46/#IDNA_Mapping_Table
  assert.same(new URL('http://a\u00ADb.example.com/').hostname, 'ab.example.com', 'ignored code point in a domain');
  assert.same(new URL('http://a\u034Fb.example.com/').hostname, 'ab.example.com', 'ignored code point in a domain');
  assert.same(new URL('http://a\u180Bb.example.com/').hostname, 'ab.example.com', 'ignored code point in a domain');
  assert.same(new URL('http://a\u200Bb.example.com/').hostname, 'ab.example.com', 'ignored code point in a domain');
  assert.same(new URL('http://a\u2060b.example.com/').hostname, 'ab.example.com', 'ignored code point in a domain');
  assert.same(new URL('http://a\uFE00b.example.com/').hostname, 'ab.example.com', 'ignored code point in a domain');
  assert.same(new URL('http://a\uFEFFb.example.com/').hostname, 'ab.example.com', 'ignored code point in a domain');
  assert.same(new URL('http://a\uDB40\uDD00b.example.com/').hostname, 'ab.example.com', 'ignored code point in a domain');
  // Older UTS#46 tables reject these entries, including Node 20.20.2 / 22.23.4; Node 23.11.1 passes.
  // https://github.com/nodejs/node/pull/57429
  // Native Firefox 57-93 punycodes these characters instead of ignoring them.
  /*
  if (URL.canParse('http://a\u180Eb.example.com/')) {
    assert.same(new URL('http://a\u115Fb.example.com/').hostname, 'ab.example.com', 'ignored code point in a domain');
    assert.same(new URL('http://a\u17B4b.example.com/').hostname, 'ab.example.com', 'ignored code point in a domain');
    assert.same(new URL('http://a\u180Eb.example.com/').hostname, 'ab.example.com', 'ignored code point in a domain');
    assert.same(new URL('http://a\u206Ab.example.com/').hostname, 'ab.example.com', 'ignored code point in a domain');
    assert.same(new URL('http://a\u3164b.example.com/').hostname, 'ab.example.com', 'ignored code point in a domain');
    assert.same(new URL('http://a\uFFA0b.example.com/').hostname, 'ab.example.com', 'ignored code point in a domain');
  }
  */
  assert.same(new URL('http://\uFF27\uFF4F.com/').hostname, 'go.com', 'full-width form mapped to ASCII');
  assert.same(new URL('http://\uFF10\uFF38\uFF43\uFF10\uFF0E\uFF10\uFF12\uFF15\uFF10\uFF0E\uFF10\uFF11/').hostname, '192.168.0.1', 'full-width form mapped to an IPv4 address');

  // a domain is percent-decoded first, https://url.spec.whatwg.org/#concept-host-parser
  assert.same(new URL('http://%41.example.com/').hostname, 'a.example.com', 'percent-decoded domain');
  assert.same(new URL('http://%D0%B1.com/').hostname, 'xn--90a.com', 'percent-decoded non-ASCII domain');
  assert.throws(() => new URL('http://%01.example.com/'), 'percent-decoded forbidden domain code point'); // no error in Safari 14
  assert.throws(() => new URL('http://a%b'), 'invalid percent sequence in a domain'); // accepted by native Firefox 57-66
  // Native Node 20.0.0 returns an empty hostname; Node 20.20.2 passes.
  assert.same(new URL('http://%31%32%37.0.0.1/').hostname, '127.0.0.1', 'percent-decoded domain parsed as IPv4');
  assert.same(new URL('http://127.0.0.%31/').hostname, '127.0.0.1', 'percent-decoded IPv4 last part');
  assert.same(new URL('http://%30x7f.0.0.1/').hostname, '127.0.0.1', 'percent-decoded hexadecimal IPv4 part');
  assert.throws(() => new URL('http://a%D0/'), 'percent sequence truncated by the end of a domain');

  // a code point whose UTS#46 mapping holds a forbidden domain code point is rejected too
  assert.throws(() => new URL('http://a\uFE6Ab.example.com/'), 'small percent sign in a domain'); // accepted by native Firefox 57-66
  assert.throws(() => new URL('http://a\uFE5Fb.example.com/'), 'small number sign in a domain'); // no error in Chrome 67 and 109
  assert.throws(() => new URL('http://a\uFE68b.example.com/'), 'small reverse solidus in a domain');
  assert.throws(() => new URL('http://a\u2100b.example.com/'), 'account-of sign in a domain');
  assert.throws(() => new URL('http://a\u2A74b.example.com/'), 'double colon equal in a domain');
  // assert.throws(() => new URL('http://a\u00A8b.example.com/'), 'diaeresis in a domain'); // 'xn--a%20b-eec' in Chromium
  assert.same(new URL('http://a\u180Ab.example.com/').hostname, 'xn--ab-t0o.example.com', 'code point just outside the ignored range');

  // the mapping table holds no supplementary code point, and must not be probed with a truncated one
  assert.same(new URL('http://a\uD807\uDFC0b.example.com/').hostname, 'xn--ab-ed4p.example.com', 'supplementary code point sharing low units with the table'); // TypeError in Chrome 67
  assert.same(new URL('http://a\uD808\uDD00b.example.com/').hostname, 'xn--ab-t44p.example.com', 'supplementary code point sharing low units with the table');

  // a lone surrogate is percent-encoded as U+FFFD, https://encoding.spec.whatwg.org/#utf-8-encoder
  assert.same(new URL('http://example.com/a\uD800b').pathname, '/a%EF%BF%BDb', 'lone surrogate in a path');
  assert.same(new URL('http://example.com/?a\uD800b').search, '?a%EF%BF%BDb', 'lone surrogate in a query');
  assert.same(new URL('http://example.com/#a\uD800b').hash, '#a%EF%BF%BDb', 'lone surrogate in a fragment');
  assert.same(new URL('nonspecial://a\uD800b/').hostname, 'a%EF%BF%BDb', 'lone surrogate in an opaque host'); // '' in Chrome 67 and 109
  assert.same(new URL('http://a\uD800b@example.com/').username, 'a%EF%BF%BDb', 'lone surrogate in a username');
  assert.same(new URL('http://example.com/\uDC00').pathname, '/%EF%BF%BD', 'trailing lone surrogate');
  assert.same(new URL('http://example.com/\uD83D\uDE00').pathname, '/%F0%9F%98%80', 'surrogate pair is kept');
  assert.same(String(new URL('file:///var/log/system.log')), 'file:///var/log/system.log', 'file scheme');

  // Chromium ~ 145 on Windows works differently
  // assert.same(String(new URL('file:foo')), 'file:///foo', 'file scheme without slashes');
  // assert.same(new URL('file:foo').host, '', 'file scheme without slashes: host');

  // https://bugzilla.mozilla.org/show_bug.cgi?id=1507354
  // assert.same(String(new URL('file://nnsc.nsf.net/bar/baz')), 'file://nnsc.nsf.net/bar/baz', 'file scheme'); // 'file:///bar/baz' in FF
  // assert.same(String(new URL('file://localhost/bar/baz')), 'file:///bar/baz', 'file scheme'); // 'file://localhost/bar/baz' in Chrome

  // FILE_SLASH state: host should be inherited from file: base
  // some browsers have a non-spec-compliant native URL implementation for this case
  // Firefox discards the base host: https://bugzilla.mozilla.org/show_bug.cgi?id=1507354
  if (new URL('file:/path', 'file://somehost/dir/file').host === 'somehost') {
    assert.same(new URL('file:/path', 'file://somehost/dir/file').href, 'file://somehost/path', 'file slash: href with inherited host');
  }

  assert.throws(() => new URL(), 'TypeError: Failed to construct URL: 1 argument required, but only 0 present.');
  assert.throws(() => new URL(''), 'TypeError: Failed to construct URL: Invalid URL');
  // Node 19.7
  // https://github.com/nodejs/node/issues/46755
  assert.throws(() => new URL('', 'about:blank'), 'TypeError: Failed to construct URL: Invalid URL');
  assert.throws(() => new URL('abc'), 'TypeError: Failed to construct URL: Invalid URL');
  assert.throws(() => new URL('//abc'), 'TypeError: Failed to construct URL: Invalid URL');
  assert.throws(() => new URL('http:///www.domain.com/', 'abc'), 'TypeError: Failed to construct URL: Invalid base URL');
  assert.throws(() => new URL('http:///www.domain.com/', null), 'TypeError: Failed to construct URL: Invalid base URL');
  assert.throws(() => new URL('//abc', null), 'TypeError: Failed to construct URL: Invalid base URL');
  assert.throws(() => new URL('http://[20:0:0:1:0:0:0:ff'), 'incorrect IPv6');
  assert.throws(() => new URL('http://[20:0:0:1:0:0:0:fg]'), 'incorrect IPv6');
  assert.throws(() => new URL('http://a%b'), 'forbidden host code point'); // no error in FF
  assert.throws(() => new URL('1http://zloirock.ru'), 'incorrect scheme');
  assert.throws(() => new URL('a,b://example.com'), 'comma in scheme');
  assert.same(String(new URL('a+b-c.d://example.com')), 'a+b-c.d://example.com', 'valid scheme with +, -, .');
  assert.same(String(new URL('relative', 'foo://host')), 'foo://host/relative', 'relative URL with non-special base with empty path'); // TypeError in Chrome 67 and 109
  assert.same(String(new URL('bar', 'foo://host/a/b')), 'foo://host/a/bar', 'relative URL with non-special base with path'); // throws in native Firefox 57-68
  assert.same(String(new URL('bar', 'https://example.com/a/b')), 'https://example.com/a/bar', 'relative URL with special base with path');

  for (const [input, base, expected] of [
    // Firefox discards nonempty file hosts, including inherited ones.
    // https://bugzilla.mozilla.org/show_bug.cgi?id=1507354
    // ['file://h/C:/a/b', undefined, 'file://h/C:/a/b'], // fails in Chrome 95 (Windows), Firefox 157, Node 14.21.3, Deno 2.9.8
    // ['file://example.net/C:/', undefined, 'file://example.net/C:/'], // fails in Chrome 95 (Windows), Firefox 157, Node 14.21.3, Deno 2.9.8
    // ['file://0.0.0.0/C:/', undefined, 'file://0.0.0.0/C:/'], // fails in Chrome 95 (Windows), Firefox 157, Node 14.21.3, Deno 2.9.8
    // ['file://[::1]/C:/', undefined, 'file://[::1]/C:/'], // fails in Chrome 95 (Windows), Firefox 157, Node 14.21.3, Deno 2.9.8
    // ['/', 'file://h/C:/a/b', 'file://h/C:/'], // fails in Chrome 95 (Windows), Chrome 155 (macOS), Firefox 157, Node 14.21.3, Deno 2.9.8
    // ['C|', 'file://host/dir/file', 'file://host/C:'], // fails in Chrome 155, Firefox 157, Node 14.21.3, Deno 2.9.8
    // ['/c:/foo', 'file://host/path', 'file://host/c:/foo'], // fails in Chrome 155 (Windows), Firefox 157, Node 14.21.3, Deno 2.9.8
    // ['file://spider///', undefined, 'file://spider///'], // fails in Firefox 157, Node 14.21.3, Deno 2.9.8
    // ['file:////foo', undefined, 'file:////foo'], // fails in Chrome 155, Node 14.21.3, Deno 2.9.8
    // ['file:////foo?query#fragment', undefined, 'file:////foo?query#fragment'], // fails in Chrome 155, Node 14.21.3, Deno 2.9.8
    // ['file://localhost//a//../..//', undefined, 'file://///'], // fails in Chrome 155, Node 14.21.3, Deno 2.9.8
    // ['/////mouse', 'file:///elephant', 'file://///mouse'], // fails in Chrome 155, Node 14.21.3, Deno 2.9.8
    ['file:', undefined, 'file:///'],
    // ['file:foo', undefined, 'file:///foo'], // fails in Chrome 155 (Windows)
  ]) {
    const url = new URL(input, base);
    assert.same(url.href, expected, input);
    assert.same(new URL(url.href).href, expected, 'serialization round trip');
  }
});

// Native Firefox 57-93 replaces disallowed characters with U+FFFD instead of rejecting the domain.
// Fixed in Firefox 94 and ESR 91.3; the pure version uses the polyfill below Firefox 118.
// https://bugzilla.mozilla.org/show_bug.cgi?id=1724233
QUnit.test('URL domain Unicode validation: disallowed code points', assert => {
  // https://www.unicode.org/Public/18.0.0/idna/IdnaMappingTable.txt
  for (const [first, last] of [
    [0x600, 0x605],
    [0x61C, 0x61C],
    [0x6DD, 0x6DD],
    [0x70F, 0x70F],
    [0x890, 0x891],
    [0x8E2, 0x8E2],
    [0x2024, 0x2026],
    [0x2488, 0x249B],
    [0x2FF0, 0x2FFF],
    [0x31EF, 0x31EF],
    [0x33C2, 0x33C2],
    [0x33C7, 0x33C7],
    [0x33D8, 0x33D8],
    [0xFE12, 0xFE12],
    [0xFE19, 0xFE19],
    [0xFE30, 0xFE30],
    [0xFE52, 0xFE52],
    [0xFFF9, 0xFFFC],
    [0x110BD, 0x110BD],
    [0x110CD, 0x110CD],
    [0x13430, 0x1343F],
    [0x1F100, 0x1F100],
    [0xE0001, 0xE0001],
    [0xE0020, 0xE007F],
  ]) {
    for (let code = first; code <= last; code++) {
      const character = code <= 0xFFFF
        ? String.fromCharCode(code)
        : String.fromCharCode(0xD800 + ((code - 0x10000) >> 10), 0xDC00 + (code & 0x3FF));
      assert.throws(() => new URL(`https://a${ character }b.example/`), TypeError, `U+${ code.toString(16) }`);
      assert.throws(() => new URL(`https://a${ encodeURIComponent(character) }b.example/`), TypeError, `percent-encoded U+${ code.toString(16) }`);
    }
  }
});

// Native Firefox 57-93 accepts these domains; fixed in Firefox 94 and ESR 91.3.
// https://bugzilla.mozilla.org/show_bug.cgi?id=1724233
QUnit.test('URL domain Unicode validation: parsing and setters', assert => {
  for (const character of ['\u0600', '\u2024', '\uD80D\uDC30', '\uDB40\uDC41']) {
    const hostname = `a${ character }b.example`;
    const input = `https://${ hostname }/`;
    assert.same(URL.parse(input), null, 'URL.parse rejects a disallowed character');
    assert.false(URL.canParse(input), 'URL.canParse rejects a disallowed character');
    assert.throws(() => new URL(`//${ hostname }/`, 'https://example.com/'), TypeError, 'relative URL');

    if (DESCRIPTORS) {
      const original = 'https://example.com:8080/path?key=value#hash';
      const url = new URL(original);
      const params = url.searchParams;
      assert.throws(() => { url.href = input; }, TypeError, 'href setter');
      assert.same(url.href, original, 'failed href setter preserves the URL');
      assert.same(url.searchParams, params, 'failed href setter preserves searchParams identity');
      for (const key of ['host', 'hostname']) {
        url[key] = hostname;
        assert.same(url.href, original, `${ key } setter rejects the host without changing the URL`);
        assert.same(url.searchParams, params, `${ key } setter preserves searchParams identity`);
        assert.same(String(params), 'key=value', `${ key } setter preserves searchParams contents`);
      }
    }
  }
});

QUnit.test('URL domain Punycode encoding: repeated and reordered code points', assert => {
  for (const [label, encoded] of [
    ['a\u4E02b\u4E00c\u4E01d\u4E00e\u4E02f', 'xn--abcdef-cn7ichgh'],
    ['\u4E02\u4E01\u4E00\u4E02\u4E01\u4E00', 'xn--4gqabbcc'],
    ['\u4E00a\u4E00b\u4E00', 'xn--ab-uu2cbb'],
    ['a\u00E9b\u4E00c\uD83D\uDE00d\u4E00e\uD83D\uDE00f\u00E9g', 'xn--abcdefg-byaf9548qca04631kda'],
  ]) {
    const input = `https://${ label }.example/path?a=1#hash`;
    const expected = `https://${ encoded }.example/path?a=1#hash`;
    const url = new URL(input);
    assert.same(url.href, expected, 'absolute URL');
    assert.same(new URL(`//${ label }.example/path?a=1#hash`, 'https://example.org/').href, expected, 'relative URL');
    assert.same(new URL(url.href).href, expected, 'serialization round trip');
    if (DESCRIPTORS) {
      const assigned = new URL('https://example.org/path?a=1#hash');
      assigned.host = `${ label }.example:8080`;
      assert.same(assigned.host, `${ encoded }.example:8080`, 'host setter');
      assigned.hostname = `${ label }.test`;
      assert.same(assigned.host, `${ encoded }.test:8080`, 'hostname setter preserves the port');
      assigned.href = input;
      assert.same(assigned.href, expected, 'href setter');
    }
  }
});

// Native Chrome 67-91 / Edge 79-91, Firefox 57-105, and Safari 14.1 reject long IDN labels.
// Passes in Chrome / Edge 92, Firefox 106, and Safari 15.1; pure uses the polyfill below these versions.
// https://crbug.com/804688
// https://bugzilla.mozilla.org/show_bug.cgi?id=1788115
// https://bugs.webkit.org/show_bug.cgi?id=226912
QUnit.test('URL domain Punycode encoding: many distinct code points', assert => {
  let distinct = '';
  for (let index = 0; index < 128; index++) distinct += String.fromCharCode(0x4E00 + (index * 67 % 128));
  const encodedDistinct = 'xn--4gqccdefgnhijklymnopq9arstuv0cwxyz0a1d1a2a3a4a5a2e6a7a8a9azb9etb1b1b2b3b4fxb5b6b6b7bxg1b9bxcycxc2g5bzc0c1c2c1c9goc3c'
    + '4c5c6cyhrc6c7c8c9c9hwc9ctdudvdwizcxdydzdxdzi4czd0d1d2dsj7c4d5d6d4dujnd6d7d8d9d5jpdseteuere7judteueveweykzdyeze0e1e';
  const input = `https://${ distinct }.example/path?a=1#hash`;
  const expected = `https://${ encodedDistinct }.example/path?a=1#hash`;
  const url = new URL(input);
  assert.same(url.href, expected, 'absolute URL');
  assert.same(new URL(`//${ distinct }.example/path?a=1#hash`, 'https://example.org/').href, expected, 'relative URL');
  assert.same(new URL(url.href).href, expected, 'serialization round trip');
  if (DESCRIPTORS) {
    const assigned = new URL('https://example.org/path?a=1#hash');
    assigned.host = `${ distinct }.example:8080`;
    assert.same(assigned.host, `${ encodedDistinct }.example:8080`, 'host setter');
    assigned.hostname = `${ distinct }.test`;
    assert.same(assigned.host, `${ encodedDistinct }.test:8080`, 'hostname setter preserves the port');
    assigned.href = input;
    assert.same(assigned.href, expected, 'href setter');
  }
});

// Native encoders can use larger integers, so a correct result or a TypeError is allowed.
// These inputs exercise both overflow guards in the polyfilled encoder.
// Separate inputs let slow engines service Karma heartbeats between tests.
for (const [length, suffix] of [[16726, 't417146o'], [17000, 'yg88829o']]) {
  let basic = '';
  for (let index = 0; index < length; index++) basic += 'a';
  const label = `${ basic }\uD83D\uDE00`;
  const encoded = `xn--${ basic }-${ suffix }`;
  for (const [name, input, base, expected] of [
    ['absolute', `https://${ label }.example/path?a=1#hash`, undefined, `https://${ encoded }.example/path?a=1#hash`],
    ['last label', `https://prefix.${ label }/path`, undefined, `https://prefix.${ encoded }/path`],
    ['relative', `//${ label }.example/path`, 'https://example.org/', `https://${ encoded }.example/path`],
    ['base', '/path', `https://${ label }.example/base`, `https://${ encoded }.example/path`],
  ]) {
    QUnit.test(`URL domain Punycode overflow: ${ length }, ${ name }`, assert => {
      let url;
      let error;
      try {
        url = new URL(input, base);
      } catch (error_) {
        error = error_;
      }
      if (error) assert.true(error instanceof TypeError, 'constructor failure is a TypeError');
      else assert.same(url.href, expected, 'successful encoding');
      assert.same(URL.canParse(input, base), !error, 'canParse agrees with the constructor');
      const parsed = URL.parse(input, base);
      assert.same(parsed && parsed.href, error ? null : expected, 'parse agrees with the constructor');
    });
  }

  if (DESCRIPTORS) {
    for (const [key, value, expected] of [
      ['host', `${ label }:9090`, `https://user:pass@${ encoded }:9090/path?a=1#hash`],
      ['hostname', label, `https://user:pass@${ encoded }:8080/path?a=1#hash`],
      ['href', `https://${ label }/new?b=2#new`, `https://${ encoded }/new?b=2#new`],
    ]) {
      // Native Chrome 67-92 and Edge 79-92 corrupt the URL on rejected setter input; fixed in 93.
      // https://crbug.com/819342
      // https://crbug.com/1018721
      QUnit.test(`URL domain Punycode overflow: ${ length }, ${ key } setter`, assert => {
        const accepts = URL.canParse(`https://${ label }/`);
        const initial = 'https://user:pass@example.org:8080/path?a=1#hash';
        const url = new URL(initial);
        const params = url.searchParams;
        let error;
        try {
          url[key] = value;
        } catch (error_) {
          error = error_;
        }
        if (key === 'href' && !accepts) assert.true(error instanceof TypeError, 'href failure is a TypeError');
        else assert.same(error, undefined, 'a successful setter or rejected host setter does not throw');
        assert.same(url.href, accepts ? expected : initial, 'a failed setter preserves the URL');
        assert.same(url.searchParams, params, 'searchParams identity is preserved');
        assert.same(String(params), accepts && key === 'href' ? 'b=2' : 'a=1', 'searchParams contents');
        params.set('next', '3');
        assert.same(url.search, accepts && key === 'href' ? '?b=2&next=3' : '?a=1&next=3', 'searchParams stays linked');
      });
    }
  }
}

QUnit.test('URL domain Unicode validation: allowed separators and ignored controls', assert => {
  for (const separator of ['.', '\u3002', '\uFF0E', '\uFF61']) {
    assert.same(new URL(`https://a${ separator }b.example/`).hostname, 'a.b.example', 'IDNA separator remains allowed');
  }
  assert.same(new URL('https://a\u00ADb.example/').hostname, 'ab.example', 'ignored control remains allowed');
  assert.same(new URL('https://a\uDB40\uDD00b.example/').hostname, 'ab.example', 'supplementary variation selector remains allowed');
});

QUnit.test('URL domain ignored shorthand format controls', assert => {
  // https://www.unicode.org/Public/18.0.0/idna/IdnaMappingTable.txt
  for (let code = 0x1BCA0; code <= 0x1BCA3; code++) {
    const character = String.fromCharCode(0xD800 + ((code - 0x10000) >> 10), 0xDC00 + (code & 0x3FF));
    const hostname = `exa${ character }mple.com`;
    const input = `https://${ hostname }/path?key=value#hash`;
    const expected = 'https://example.com/path?key=value#hash';
    assert.same(new URL(input).href, expected, `U+${ code.toString(16) }`);
    assert.same(new URL(`https://exa${ encodeURIComponent(character) }mple.com/`).hostname, 'example.com', 'percent-encoded control');
    assert.same(new URL(`https://${ character }example.com${ character }/`).hostname, 'example.com', 'leading and trailing controls');
    assert.same(new URL(`//${ hostname }/`, 'https://base.example/').hostname, 'example.com', 'relative URL');
    assert.same(new URL('/relative', input).href, 'https://example.com/relative', 'base URL');
    assert.same(URL.parse(input).href, expected, 'URL.parse');
    assert.true(URL.canParse(input), 'URL.canParse');

    if (DESCRIPTORS) {
      for (const key of ['host', 'hostname', 'href']) {
        const url = new URL('https://base.example/path?key=value#hash');
        const params = url.searchParams;
        url[key] = key === 'href' ? input : hostname;
        assert.same(url.href, expected, `${ key } setter`);
        assert.same(url.searchParams, params, `${ key } preserves searchParams identity`);
        assert.same(String(params), 'key=value', `${ key } preserves searchParams contents`);
      }
    }

    assert.same(new URL(`https://1${ character }27.0.0.1/`).hostname, '127.0.0.1', 'ignored before IPv4 parsing');
    assert.throws(() => new URL(`https://${ character }/`), TypeError, 'empty domain after removing the control');
    assert.same(URL.parse(`https://${ character }/`), null, 'URL.parse rejects an empty domain');
    assert.false(URL.canParse(`https://${ character }/`), 'URL.canParse rejects an empty domain');
  }
});

// These characters became ignored in Unicode 16; older native IDNA tables reject them.
// Native Firefox 57-93 punycodes them; Firefox 94-141 rejects them (fixed in 142).
// https://bugzilla.mozilla.org/show_bug.cgi?id=1960300
// Native Chrome / Edge <= 142 reject them; fixed in 143 with ICU 77.
// https://crbug.com/421834885
// Native Node <= 23.10.0 rejects them; fixed in 23.11.0 with Ada 3.2.1.
// https://github.com/nodejs/node/pull/57429
// Native Safari 14.1 / macOS 11 and 18.3 / macOS 14 reject them; 18.6 / macOS 15 passes.
// Native Deno 2.9.7 still uses idna_adapter 1.2.0 with ICU4X 1.5.
// https://github.com/denoland/deno/pull/36652
QUnit.skip('URL domain ignored musical format controls', assert => {
  // https://www.unicode.org/Public/18.0.0/idna/IdnaMappingTable.txt
  for (let code = 0x1D173; code <= 0x1D17A; code++) {
    const character = String.fromCharCode(0xD800 + ((code - 0x10000) >> 10), 0xDC00 + (code & 0x3FF));
    const hostname = `exa${ character }mple.com`;
    const input = `https://${ hostname }/path?key=value#hash`;
    const expected = 'https://example.com/path?key=value#hash';
    assert.same(new URL(input).href, expected, `U+${ code.toString(16) }`);
    assert.same(new URL(`https://exa${ encodeURIComponent(character) }mple.com/`).hostname, 'example.com', 'percent-encoded control');
    assert.same(new URL(`https://${ character }example.com${ character }/`).hostname, 'example.com', 'leading and trailing controls');
    assert.same(new URL(`//${ hostname }/`, 'https://base.example/').hostname, 'example.com', 'relative URL');
    assert.same(new URL('/relative', input).href, 'https://example.com/relative', 'base URL');
    assert.same(URL.parse(input).href, expected, 'URL.parse');
    assert.true(URL.canParse(input), 'URL.canParse');

    if (DESCRIPTORS) {
      for (const key of ['host', 'hostname', 'href']) {
        const url = new URL('https://base.example/path?key=value#hash');
        const params = url.searchParams;
        url[key] = key === 'href' ? input : hostname;
        assert.same(url.href, expected, `${ key } setter`);
        assert.same(url.searchParams, params, `${ key } preserves searchParams identity`);
        assert.same(String(params), 'key=value', `${ key } preserves searchParams contents`);
      }
    }

    assert.same(new URL(`https://1${ character }27.0.0.1/`).hostname, '127.0.0.1', 'ignored before IPv4 parsing');
    assert.throws(() => new URL(`https://${ character }/`), TypeError, 'empty domain after removing the control');
    assert.same(URL.parse(`https://${ character }/`), null, 'URL.parse rejects an empty domain');
    assert.false(URL.canParse(`https://${ character }/`), 'URL.canParse rejects an empty domain');
  }
});

// Native Chrome 67/156 and Edge 79/143 keep localhost in file URLs without a Windows drive letter.
// https://crbug.com/41299821
QUnit.skip('URL domain ignored controls in file hosts', assert => {
  assert.same(new URL('file://localhost/path').href, 'file:///path', 'ASCII localhost');
  for (const [first, last] of [[0x1BCA0, 0x1BCA3], [0x1D173, 0x1D17A]]) {
    for (let code = first; code <= last; code++) {
      const character = String.fromCharCode(0xD800 + ((code - 0x10000) >> 10), 0xDC00 + (code & 0x3FF));
      assert.same(new URL(`file://lo${ character }calhost/path`).href, 'file:///path', 'ignored before checking localhost');
      assert.same(new URL(`file://lo${ encodeURIComponent(character) }calhost/path`).href, 'file:///path', 'percent-encoded control');
    }
  }
});

QUnit.test('URL domain case mapping', assert => {
  // https://www.unicode.org/reports/tr46/#IDNA_Mapping_Table
  for (const [domain, expected, message] of [
    ['\u03A3\u0391\u03A3.\u4E2D\u56FD', 'xn--mxa9ab.xn--fiqs8s', 'per-code-point sigma'],
    ['\u0395\u039B\u039B\u0391\u03A3', 'xn--mxahsa5b', 'single-label sigma'],
    ['a.\u039F\u0394\u039F\u03A3', 'a.xn--pxavbq', 'last-label sigma'],
    ['\u039F\u0394\u039F\u03A3-2.gr', 'xn---2-k9b7bby.gr', 'sigma before a caseless suffix'],
    ['\u0395\u039B\u039B\u0391\u03A3.gr', 'xn--mxahsa5b.gr', 'sigma before a cased suffix'],
    ['\u13E3\u13B3\u13A9.com', 'xn--f9dt7l.com', 'Cherokee capitals'],
    ['\uABB3\uAB83\uAB79.com', 'xn--f9dt7l.com', 'Cherokee small letters'],
    ['\u13A0\u13EF\u13F0\u13F5.com', 'xn--58d2ndu.com', 'Cherokee capital range endpoints'],
    ['\uAB70\uABBF\u13F8\u13FD.com', 'xn--58d2ndu.com', 'Cherokee small range endpoints'],
    ['\u1F80\u1F87\u1F88\u1F8F.gr', 'xn--uxaaaa5206aca1cd.gr', 'Greek alpha with ypogegrammeni and prosgegrammeni'],
    ['\u1F90\u1F97\u1F98\u1F9F.gr', 'xn--uxaaaa5816aca1cd.gr', 'Greek eta with ypogegrammeni and prosgegrammeni'],
    ['\u1FA0\u1FA7\u1FA8\u1FAF.gr', 'xn--uxaaaa5056aca1cd.gr', 'Greek omega with ypogegrammeni and prosgegrammeni'],
    ['\u1FB2\u1FB3\u1FB4\u1FB7\u1FBC.gr', 'xn--hxajb3abbab1694dfua.gr', 'other Greek alpha with iota'],
    ['\u1FC2\u1FC3\u1FC4\u1FC7\u1FCC.gr', 'xn--jxarbfbbab7994duxa.gr', 'other Greek eta with iota'],
    ['\u1FF2\u1FF3\u1FF4\u1FF7\u1FFC.gr', 'xn--uxaaaaa6gd1b0624c98a.gr', 'other Greek omega with iota'],
    ['a\u0345b.gr', 'xn--ab-09b.gr', 'combining Greek ypogegrammeni'],
    ['\u1C80\u1C81\u1C82\u1C83\u1C84\u1C85\u1C86\u1C87\u1C88.ru', 'xn--b1ae4amfa0dylk164l.ru', 'historic Cyrillic letters'],
    ['\u041F\u0420\u0418\u041C\u0415\u0420.\u0420\u0424', 'xn--e1afmkfd.xn--p1ai', 'ordinary Cyrillic capitals'],
    ['\u0130.com', 'xn--i-9bb.com', 'capital I with dot above'],
    ['\u018E.com', 'xn--8ja.com', 'capital reversed E'],
    ['\uFF21\uFF22\uFF23.\uFF23\uFF2F\uFF2D', 'abc.com', 'full-width capitals'],
    ['\uD801\uDC00\uD801\uDC27.com', 'xn--hj8cuc.com', 'Deseret capitals'],
    ['\uD801\uDCB0\uD801\uDCD3.com', 'xn--io8ckc.com', 'Osage capitals'],
    ['\uD803\uDC80\uD803\uDCB2.com', 'xn--cc0dkd.com', 'Old Hungarian capitals'],
    ['\uD806\uDCA0\uD806\uDCBF.com', 'xn--3t2d6b.com', 'Warang Citi capitals'],
    ['\uD83A\uDD00\uD83A\uDD21.com', 'xn--9d6h8b.com', 'Adlam capitals'],
    ['EXAMPLE.COM', 'example.com', 'ASCII capitals'],
    ['A\u00C4Z.COM', 'xn--az-via.com', 'mixed ASCII and non-ASCII capitals'],
    ['\u03A3\u0391\u03A3\u3002\u4E2D\u56FD', 'xn--mxa9ab.xn--fiqs8s', 'IDNA dot separators'],
  ]) {
    assert.same(new URL(`http://${ domain }/`).hostname, expected, message);
  }

  // Native Node 20.20.2 and 22.23.4 reject Georgian capitals; Node 24.22.2 passes.
  // assert.same(new URL('http://\u10A0\u10C5.ge/').hostname, 'xn--rkj0d.ge', 'Georgian capitals');
  assert.same(new URL('http://%CE%A3%CE%91%CE%A3/').hostname, 'xn--mxa9ab', 'case mapping after percent decoding');
  assert.same(new URL('http://%E1%8F%A3%E1%8E%B3%E1%8E%A9.com/').hostname, 'xn--f9dt7l.com', 'Cherokee after percent decoding');
  // Native Firefox < 122 and Chrome / Edge < 130 parse this as an opaque path.
  // https://bugzilla.mozilla.org/show_bug.cgi?id=1603699
  // https://crbug.com/1416006
  assert.same(new URL('nonspecial://EXAMPLE.COM/').hostname, 'EXAMPLE.COM', 'opaque host keeps its case');
  assert.same(new URL('http://EXAMPLE.COM/ABC').pathname, '/ABC', 'path keeps its case');
});

QUnit.test('URL domain case mapping in parsing and setters', assert => {
  for (const [domain, expected] of [
    ['\u03A3\u0391\u03A3.\u4E2D\u56FD', 'xn--mxa9ab.xn--fiqs8s'],
    ['\uABB3\uAB83\uAB79.com', 'xn--f9dt7l.com'],
    ['\u1FBC.gr', 'xn--mxaq.gr'],
    ['\u1C80.ru', 'xn--b1a.ru'],
  ]) {
    const input = `http://${ domain }/`;
    assert.same(URL.parse(input).hostname, expected, 'URL.parse');
    assert.true(URL.canParse(input), 'URL.canParse');
    assert.same(new URL(`//${ domain }/`, 'https://example.com/').hostname, expected, 'relative URL');

    if (DESCRIPTORS) {
      const url = new URL('http://example.com/');
      url.href = input;
      assert.same(url.hostname, expected, 'href setter');
      url.href = 'http://example.com/';
      url.host = domain;
      assert.same(url.hostname, expected, 'host setter');
      url.href = 'http://example.com/';
      url.hostname = domain;
      assert.same(url.hostname, expected, 'hostname setter');
    }

    // Native Firefox drops file hosts, still reproducible in Firefox 159.
    // The global version uses native URL from Firefox 57, the pure version from Firefox 118.
    // https://bugzilla.mozilla.org/show_bug.cgi?id=1507354
    // assert.same(new URL(`file://${ domain }/path`).hostname, expected, 'file URL');
    // const file = new URL('file:///path');
    // file.hostname = domain;
    // assert.same(file.hostname, expected, 'file hostname setter');
  }
});

QUnit.test('URL domain mathematical Latin letters and digits', assert => {
  // https://github.com/zloirock/core-js/issues/1223
  // Explicit alphabets include the letters encoded in Letterlike Symbols.
  for (const [letters, name] of [
    ['𝐀𝐁𝐂𝐃𝐄𝐅𝐆𝐇𝐈𝐉𝐊𝐋𝐌𝐍𝐎𝐏𝐐𝐑𝐒𝐓𝐔𝐕𝐖𝐗𝐘𝐙𝐚𝐛𝐜𝐝𝐞𝐟𝐠𝐡𝐢𝐣𝐤𝐥𝐦𝐧𝐨𝐩𝐪𝐫𝐬𝐭𝐮𝐯𝐰𝐱𝐲𝐳', 'bold'],
    ['𝐴𝐵𝐶𝐷𝐸𝐹𝐺𝐻𝐼𝐽𝐾𝐿𝑀𝑁𝑂𝑃𝑄𝑅𝑆𝑇𝑈𝑉𝑊𝑋𝑌𝑍𝑎𝑏𝑐𝑑𝑒𝑓𝑔ℎ𝑖𝑗𝑘𝑙𝑚𝑛𝑜𝑝𝑞𝑟𝑠𝑡𝑢𝑣𝑤𝑥𝑦𝑧', 'italic'],
    ['𝑨𝑩𝑪𝑫𝑬𝑭𝑮𝑯𝑰𝑱𝑲𝑳𝑴𝑵𝑶𝑷𝑸𝑹𝑺𝑻𝑼𝑽𝑾𝑿𝒀𝒁𝒂𝒃𝒄𝒅𝒆𝒇𝒈𝒉𝒊𝒋𝒌𝒍𝒎𝒏𝒐𝒑𝒒𝒓𝒔𝒕𝒖𝒗𝒘𝒙𝒚𝒛', 'bold italic'],
    ['𝒜ℬ𝒞𝒟ℰℱ𝒢ℋℐ𝒥𝒦ℒℳ𝒩𝒪𝒫𝒬ℛ𝒮𝒯𝒰𝒱𝒲𝒳𝒴𝒵𝒶𝒷𝒸𝒹ℯ𝒻ℊ𝒽𝒾𝒿𝓀𝓁𝓂𝓃ℴ𝓅𝓆𝓇𝓈𝓉𝓊𝓋𝓌𝓍𝓎𝓏', 'script'],
    ['𝓐𝓑𝓒𝓓𝓔𝓕𝓖𝓗𝓘𝓙𝓚𝓛𝓜𝓝𝓞𝓟𝓠𝓡𝓢𝓣𝓤𝓥𝓦𝓧𝓨𝓩𝓪𝓫𝓬𝓭𝓮𝓯𝓰𝓱𝓲𝓳𝓴𝓵𝓶𝓷𝓸𝓹𝓺𝓻𝓼𝓽𝓾𝓿𝔀𝔁𝔂𝔃', 'bold script'],
    ['𝔄𝔅ℭ𝔇𝔈𝔉𝔊ℌℑ𝔍𝔎𝔏𝔐𝔑𝔒𝔓𝔔ℜ𝔖𝔗𝔘𝔙𝔚𝔛𝔜ℨ𝔞𝔟𝔠𝔡𝔢𝔣𝔤𝔥𝔦𝔧𝔨𝔩𝔪𝔫𝔬𝔭𝔮𝔯𝔰𝔱𝔲𝔳𝔴𝔵𝔶𝔷', 'fraktur'],
    ['𝔸𝔹ℂ𝔻𝔼𝔽𝔾ℍ𝕀𝕁𝕂𝕃𝕄ℕ𝕆ℙℚℝ𝕊𝕋𝕌𝕍𝕎𝕏𝕐ℤ𝕒𝕓𝕔𝕕𝕖𝕗𝕘𝕙𝕚𝕛𝕜𝕝𝕞𝕟𝕠𝕡𝕢𝕣𝕤𝕥𝕦𝕧𝕨𝕩𝕪𝕫', 'double-struck'],
    ['𝕬𝕭𝕮𝕯𝕰𝕱𝕲𝕳𝕴𝕵𝕶𝕷𝕸𝕹𝕺𝕻𝕼𝕽𝕾𝕿𝖀𝖁𝖂𝖃𝖄𝖅𝖆𝖇𝖈𝖉𝖊𝖋𝖌𝖍𝖎𝖏𝖐𝖑𝖒𝖓𝖔𝖕𝖖𝖗𝖘𝖙𝖚𝖛𝖜𝖝𝖞𝖟', 'bold fraktur'],
    ['𝖠𝖡𝖢𝖣𝖤𝖥𝖦𝖧𝖨𝖩𝖪𝖫𝖬𝖭𝖮𝖯𝖰𝖱𝖲𝖳𝖴𝖵𝖶𝖷𝖸𝖹𝖺𝖻𝖼𝖽𝖾𝖿𝗀𝗁𝗂𝗃𝗄𝗅𝗆𝗇𝗈𝗉𝗊𝗋𝗌𝗍𝗎𝗏𝗐𝗑𝗒𝗓', 'sans-serif'],
    ['𝗔𝗕𝗖𝗗𝗘𝗙𝗚𝗛𝗜𝗝𝗞𝗟𝗠𝗡𝗢𝗣𝗤𝗥𝗦𝗧𝗨𝗩𝗪𝗫𝗬𝗭𝗮𝗯𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝘀𝘁𝘂𝘃𝘄𝘅𝘆𝘇', 'sans-serif bold'],
    ['𝘈𝘉𝘊𝘋𝘌𝘍𝘎𝘏𝘐𝘑𝘒𝘓𝘔𝘕𝘖𝘗𝘘𝘙𝘚𝘛𝘜𝘝𝘞𝘟𝘠𝘡𝘢𝘣𝘤𝘥𝘦𝘧𝘨𝘩𝘪𝘫𝘬𝘭𝘮𝘯𝘰𝘱𝘲𝘳𝘴𝘵𝘶𝘷𝘸𝘹𝘺𝘻', 'sans-serif italic'],
    ['𝘼𝘽𝘾𝘿𝙀𝙁𝙂𝙃𝙄𝙅𝙆𝙇𝙈𝙉𝙊𝙋𝙌𝙍𝙎𝙏𝙐𝙑𝙒𝙓𝙔𝙕𝙖𝙗𝙘𝙙𝙚𝙛𝙜𝙝𝙞𝙟𝙠𝙡𝙢𝙣𝙤𝙥𝙦𝙧𝙨𝙩𝙪𝙫𝙬𝙭𝙮𝙯', 'sans-serif bold italic'],
    ['𝙰𝙱𝙲𝙳𝙴𝙵𝙶𝙷𝙸𝙹𝙺𝙻𝙼𝙽𝙾𝙿𝚀𝚁𝚂𝚃𝚄𝚅𝚆𝚇𝚈𝚉𝚊𝚋𝚌𝚍𝚎𝚏𝚐𝚑𝚒𝚓𝚔𝚕𝚖𝚗𝚘𝚙𝚚𝚛𝚜𝚝𝚞𝚟𝚠𝚡𝚢𝚣', 'monospace'],
  ]) {
    assert.same(
      new URL(`https://${ letters }.example/`).hostname,
      'abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyz.example',
      name,
    );
  }

  for (const [character, expected] of [
    ['\u2107', 'xn--ab-0fb.example'], // Euler constant
    ['\u210F', 'xn--ab-moa.example'], // Planck constant over two pi
    ['\u2113', 'alb.example'], // script small l
    ['\u2139', 'aib.example'], // information source
    ['\u2145', 'adb.example'], // double-struck italic D
    ['\u2146', 'adb.example'], // double-struck italic d
    ['\u2147', 'aeb.example'], // double-struck italic e
    ['\u2148', 'aib.example'], // double-struck italic i
    ['\u2149', 'ajb.example'], // double-struck italic j
    ['\uD835\uDEA4', 'xn--ab-hpa.example'], // mathematical italic dotless i
    ['\uD835\uDEA5', 'xn--ab-xcb.example'], // mathematical italic dotless j
    // Unicode 18 mathematical italic long s ligature, rejected by native Node 27,
    // Chrome 156, Firefox 159, and Safari 18.
    // https://www.unicode.org/Public/18.0.0/idna/IdnaMappingTable.txt
    // ['\uD835\uDEA6', 'assb.example'],
  ]) {
    assert.same(new URL(`https://a${ character }b.example/`).hostname, expected, 'additional mathematical Latin letter');
  }

  for (const digits of [
    '𝟎𝟏𝟐𝟑𝟒𝟓𝟔𝟕𝟖𝟗',
    '𝟘𝟙𝟚𝟛𝟜𝟝𝟞𝟟𝟠𝟡',
    '𝟢𝟣𝟤𝟥𝟦𝟧𝟨𝟩𝟪𝟫',
    '𝟬𝟭𝟮𝟯𝟰𝟱𝟲𝟳𝟴𝟵',
    '𝟶𝟷𝟸𝟹𝟺𝟻𝟼𝟽𝟾𝟿',
  ]) {
    assert.same(new URL(`https://${ digits }.example/`).hostname, '0123456789.example', 'mathematical digits');
  }
});

// Native Firefox 57-93 accepts these unassigned positions; fixed in 94 and ESR 91.3.
// The pure version uses the polyfill below Firefox 118.
// https://bugzilla.mozilla.org/show_bug.cgi?id=1724233
QUnit.test('URL domain unassigned mathematical Latin positions', assert => {
  for (const character of [
    '\uD835\uDC55',
    '\uD835\uDC9D',
    '\uD835\uDCA0',
    '\uD835\uDCA1',
    '\uD835\uDCA3',
    '\uD835\uDCA4',
    '\uD835\uDCA7',
    '\uD835\uDCA8',
    '\uD835\uDCAD',
    '\uD835\uDCBA',
    '\uD835\uDCBC',
    '\uD835\uDCC4',
    '\uD835\uDD06',
    '\uD835\uDD0B',
    '\uD835\uDD0C',
    '\uD835\uDD15',
    '\uD835\uDD1D',
    '\uD835\uDD3A',
    '\uD835\uDD3F',
    '\uD835\uDD45',
    '\uD835\uDD47',
    '\uD835\uDD48',
    '\uD835\uDD49',
    '\uD835\uDD51',
  ]) {
    assert.throws(() => new URL(`https://a${ character }b.example/`), TypeError, 'unassigned position');
  }
});

QUnit.test('URL domain mathematical mapping in parsing and setters', assert => {
  const input = 'https://\uD835\uDE8D\uD835\uDE92\uD835\uDE9C\uD835\uDE8C\uD835\uDE98\uD835\uDE9B\uD835\uDE8D.gg/';
  assert.same(new URL(input).hostname, 'discord.gg', '#1223');
  assert.same(URL.parse(input).hostname, 'discord.gg', 'URL.parse');
  assert.true(URL.canParse(input), 'URL.canParse');
  assert.same(new URL(input.slice(6), 'https://example.com/').hostname, 'discord.gg', 'relative URL');
  assert.same(
    new URL('https://%F0%9D%9A%8D%F0%9D%9A%92%F0%9D%9A%9C%F0%9D%9A%8C%F0%9D%9A%98%F0%9D%9A%9B%F0%9D%9A%8D.gg/').hostname,
    'discord.gg',
    'percent decoding before mapping',
  );

  if (DESCRIPTORS) {
    const url = new URL('https://example.com/path?key=value#hash');
    const params = url.searchParams;
    for (const key of ['href', 'host', 'hostname']) {
      url[key] = key === 'href' ? input : input.slice(8, -1);
      assert.same(url.hostname, 'discord.gg', `${ key } setter`);
      assert.same(url.searchParams, params, `${ key } preserves searchParams identity`);
      url.href = 'https://example.com/path?key=value#hash';
    }
  }

  // Native Node 20.0.0 returns an empty hostname; Node 20.20.2 passes.
  assert.same(
    new URL('http://\uD835\uDFD9\uD835\uDFDA\uD835\uDFDF.\uD835\uDFD8.\uD835\uDFD8.\uD835\uDFD9/').hostname,
    '127.0.0.1',
    'mathematical digits before IPv4 parsing',
  );
});

if (NORMALIZE) QUnit.test('URL domain normalization', assert => {
  for (const [domain, expected, message] of [
    ['a\u0308.com', 'xn--4ca.com', 'canonical composition'],
    ['A\u0308.com', 'xn--4ca.com', 'canonical composition after case mapping'],
    ['q\u0301\u0323.com', 'xn--q-xbb5h.com', 'canonical reordering'],
    ['\u1100\u1161\u11A8.kr', 'xn--p39a.kr', 'Hangul composition'],
    ['a\u00AD\u0308.com', 'xn--4ca.com', 'composition through a removed ignored code point'],
    ['look\u0341out.net', 'xn--looout-kp7b.net', 'canonical singleton'],
    ['%61%CC%88.com', 'xn--4ca.com', 'composition after percent decoding'],
  ]) {
    assert.same(new URL(`https://${ domain }/`).hostname, expected, message);
  }
  // Native Chrome / Edge <= 110 percent-encode the equals sign instead; Chrome 119 passes.
  assert.same(new URL('https://=\u0338.com/').hostname, 'xn--1ch.com', 'composition replacing a forbidden code point');
  // Native Chrome <= 132, Edge <= 110, Firefox <= 128, Safari 14-18, Node 20.20.2 and 22.23.4 reject it;
  // Chrome 143, Firefox 141, Safari 26 and Node 24.22.2 pass.
  // assert.same(new URL('https://\uD87E\uDC68.com/').hostname, 'xn--snl.com', 'supplementary canonical singleton');
  assert.same(new URL('https://example.com/a\u0308?a\u0308#a\u0308').href, 'https://example.com/a%CC%88?a%CC%88#a%CC%88', 'other components are not normalized');
  // Native Chrome / Edge <= 119 and Firefox <= 128 fail; Chrome 132 and Firefox 141 pass.
  assert.same(new URL('nonspecial://a\u0308/').hostname, 'a%CC%88', 'opaque host is not normalized');
});

if (NORMALIZE) QUnit.test('URL domain compatibility mapping', assert => {
  for (const [domain, expected, message] of [
    ['\uFF76\uFF9E.jp', 'xn--mck.jp', 'half-width katakana with a voiced sound mark'],
    ['\uFB03.com', 'ffi.com', 'Latin ligature'],
    ['\u2460.com', '1.com', 'circled digit'],
    ['\u2126.com', 'xn--bya.com', 'ohm sign'],
    ['\u00B2.com', '2.com', 'superscript digit'],
    ['\u00BD.com', 'xn--12-c6t.com', 'vulgar fraction'],
    ['\u33A1.com', 'm2.com', 'square unit'],
    ['\u03F2.gr', 'xn--4xa.gr', 'lunate sigma symbol'],
    ['\uD835\uDFC2.gr', 'xn--bya.gr', 'mathematical final sigma'],
    ['%EF%BC%A1.com', 'a.com', 'full-width letter after percent decoding'],
  ]) {
    assert.same(new URL(`https://${ domain }/`).hostname, expected, message);
  }
  // Native Chrome / Edge <= 110 percent-encode the parentheses; Chrome 119 passes.
  assert.same(new URL('https://\u2477.com/').hostname, '(4).com', 'parenthesized digit');
  // Native Chrome <= 119, Edge <= 110, Firefox <= 128, Safari 14-17, Node 20.20.2 and 22.23.4 map it to `ss`,
  // as before Unicode 15.1; Chrome 132, Firefox 141, Safari 18 and Node 24.22.2 pass.
  // assert.same(new URL('https://\u1E9E.de/').hostname, 'xn--zca.de', 'capital sharp s');
  assert.same(new URL('http://\u2460\u2461\u2466.\u24EA.\u24EA.\u2460/').hostname, '127.0.0.1', 'circled digits before IPv4 parsing');
});

// Native Chrome / Edge < 110 use transitional processing.
// https://crbug.com/694157
QUnit.test('URL domain deviation characters', assert => {
  assert.same(new URL('https://fa\u00DF.de/').hostname, 'xn--fa-hia.de', 'sharp s');
  assert.same(new URL('https://\u03C3\u03C2.gr/').hostname, 'xn--3xab.gr', 'final sigma');
});

// Native Firefox 57-93 accepts these domains; fixed in Firefox 94 and ESR 91.3.
// https://bugzilla.mozilla.org/show_bug.cgi?id=1724233
QUnit.test('URL domain unassigned and disallowed code points', assert => {
  for (const [domain, message] of [
    ['a\uD900\uDC00b.com', 'unassigned plane'],
    ['a\uFFFDb.com', 'replacement character'],
    ['a\uE000b.com', 'private use'],
    ['a\uFDD0b.com', 'noncharacter'],
    ['a\u2028b.com', 'line separator'],
    ['%F2%80%80%80.com', 'percent-encoded unassigned plane'],
  ]) {
    assert.throws(() => new URL(`https://${ domain }/`), TypeError, message);
  }
  // assert.throws(() => new URL('https://a\u00A0b.com/'), TypeError, 'no-break space'); // 'a%20b.com' in Chrome / Edge 67-156
});

// Native Firefox 57-93 accepts these domains; fixed in Firefox 94 and ESR 91.3.
// https://bugzilla.mozilla.org/show_bug.cgi?id=1724233
QUnit.test('URL domain labels beginning with a combining mark', assert => {
  for (const [domain, message] of [
    ['\u0301a.example', 'nonspacing mark'],
    ['\u093Fa.example', 'spacing mark'],
    ['\u20DDa.example', 'enclosing mark'],
    ['\uD834\uDD65a.example', 'supplementary spacing mark'],
    ['a.\u0301b.example', 'second label'],
    ['a\u3002\u0301b.example', 'after an ideographic full stop'],
    ['a\uFF0E\u0301b.example', 'after a full-width full stop'],
    ['a\uFF61\u0301b.example', 'after a half-width ideographic full stop'],
    ['\u00AD\u0301a.example', 'after a removed ignored code point'],
    ['%CC%81a.example', 'percent-encoded'],
    ['a.%CC%81b.example', 'percent-encoded in the second label'],
  ]) {
    assert.throws(() => new URL(`https://${ domain }/`), TypeError, message);
  }
});

QUnit.test('URL domain combining marks that do not begin a label', assert => {
  for (const [domain, expected, message] of [
    ['q\u0301.example', 'xn--q-xbb.example', 'mark after a base letter'],
    ['\u034Fa.example', 'a.example', 'removed combining grapheme joiner'],
    ['\uFE0Fa.example', 'a.example', 'removed variation selector'],
    ['\u0345a.example', 'xn--a-fmb.example', 'mapped ypogegrammeni'],
  ]) {
    assert.same(new URL(`https://${ domain }/`).hostname, expected, message);
  }
  assert.same(new URL('https://example.com/\u0301a?\u0301a#\u0301a').href, 'https://example.com/%CC%81a?%CC%81a#%CC%81a', 'other components');
  // Native Chrome / Edge <= 119 and Firefox <= 128 fail; Chrome 132 and Firefox 141 pass.
  assert.same(new URL('nonspecial://\u0301a/').hostname, '%CC%81a', 'opaque host');
});

// Native Chrome / Edge < 110 remove the joiners, as transitional processing does: https://crbug.com/694157
// Native Chrome <= 147, Edge <= 110 and Firefox 57-93 accept a joiner without a context; Chrome 150 and Firefox 94 pass.
// Native Deno 2.0.6 accepts it as well; Deno 2.1.14 passes.
const JOINERS_BUG = CHROMIUM_VERSION >= 130 && CHROMIUM_VERSION < 148 || DENO_VERSION >= 144 && DENO_VERSION < 201;

QUnit[JOINERS_BUG ? 'skip' : 'test']('URL domain joiners', assert => {
  for (const [domain, expected, message] of [
    ['\u0915\u094D\u200D\u0937.example', 'xn--11b2ezcw70k.example', 'zero width joiner after a virama'],
    ['\u0915\u094D\u200C\u0937.example', 'xn--11b2ezcs70k.example', 'zero width non-joiner after a virama'],
    ['\u0646\u0627\u0645\u0647\u200C\u0627\u06CC.ir', 'xn--mgba3gch31f060k.ir', 'zero width non-joiner between joining letters'],
  ]) {
    assert.same(new URL(`https://${ domain }/`).hostname, expected, message);
  }
  for (const [domain, message] of [
    ['a\u200Db.example', 'zero width joiner between Latin letters'],
    ['a\u200Cb.example', 'zero width non-joiner between Latin letters'],
    ['\u200Da.example', 'leading zero width joiner'],
    ['\u0915\u200D\u0937.example', 'zero width joiner without a virama'],
    ['\u0646\u200D\u0627.ir', 'zero width joiner between joining letters'],
    ['a%E2%80%8Db.example', 'percent-encoded zero width joiner'],
    ['xn--ab-m1t.\u00E9', 'Punycode label'],
  ]) {
    assert.throws(() => new URL(`https://${ domain }/`), TypeError, message);
  }
});

QUnit.test('URL domain Punycode labels in non-ASCII domains', assert => {
  for (const [domain, expected, message] of [
    ['xn--maana-pta.\u00E9', 'xn--maana-pta.xn--9ca', 'valid label'],
    ['XN--MAANA-PTA.\u00E9', 'xn--maana-pta.xn--9ca', 'valid label in capitals'],
    ['\uFF58\uFF4E\uFF0D\uFF0Dmaana-pta.com', 'xn--maana-pta.com', 'valid label after mapping'],
    ['xn--zca.\u00E9', 'xn--zca.xn--9ca', 'deviation'],
    ['xn--4db.\u05D0', 'xn--4db.xn--4db', 'right-to-left label'],
  ]) {
    assert.same(new URL(`https://${ domain }/`).hostname, expected, message);
  }
});

// Native Firefox 57-105 accepts these labels; Firefox 106 rejects them.
QUnit.test('URL domain invalid Punycode labels in non-ASCII domains', assert => {
  for (const [domain, message] of [
    ['xn--a.\u00E9', 'disallowed code point'],
    ['xn--a-qib.\u00E9', 'unassigned code point'],
    // Native Deno 1.30.0-2.0.6 accepts it; Deno 2.1.14 rejects it.
    // ['xn--.\u00E9', 'empty label'],
    ['xn--\u00E9.\u00E9', 'non-ASCII label'],
    ['xn--\u00E9-eha.com', 'non-ASCII label with a delimiter'],
    ['xn--a-wbb.\u00E9', 'label beginning with a combining mark'],
    ['xn--99999999.\u00E9', 'overflow'],
    ['\uFF58\uFF4E\uFF0D\uFF0Da.com', 'invalid label after mapping'],
    ['%78n--a.%C3%A9', 'percent-encoded invalid label'],
  ]) {
    assert.throws(() => new URL(`https://${ domain }/`), TypeError, message);
  }
  if (NORMALIZE) assert.throws(() => new URL('https://xn--u-ccb.\u00E9/'), TypeError, 'label not in NFC');
});

// Labels decoded to ASCII: native Chrome 67-80, Edge 79, Firefox 57-105, Safari 14, Node 20.20.2 and 22.23.4
// accept them; Chrome 100, Firefox 106, Safari 15 and Node 24.22.2 pass.
// The label beginning with the prefix: native Chrome 100-132, Edge 109-110, Firefox 57-159, Safari 15-18,
// Node 20.20.2, 22.23.4 and Deno 2.9.7 accept it; Chrome 143, Safari 26 and Node 24.22.2 pass.
QUnit.skip('URL domain Punycode labels decoded to ASCII or to the prefix', assert => {
  assert.throws(() => new URL('https://xn--abc-.\u00E9/'), TypeError, 'ASCII label');
  assert.throws(() => new URL('https://xn--a-.\u00E9/'), TypeError, 'ASCII label with a delimiter');
  assert.throws(() => new URL('https://xn--xn---epa.\u00E9/'), TypeError, 'label beginning with the prefix');
});

QUnit.test('URL domain Bidi rule', assert => {
  for (const [domain, expected, message] of [
    ['\u05D0\u05D1.com', 'xn--4dbc.com', 'right-to-left label'],
    ['\u05D0\u05B0.com', 'xn--7cb7d.com', 'right-to-left label ending with a nonspacing mark'],
    ['\u05D01.com', 'xn--1-zhc.com', 'right-to-left label ending with a digit'],
    ['\u0627\u0661.com', 'xn--mgb0j.com', 'right-to-left label ending with an Arabic digit'],
    ['%D7%900.com', 'xn--0-zhc.com', 'percent-encoded right-to-left label'],
  ]) {
    assert.same(new URL(`https://${ domain }/`).hostname, expected, message);
  }
});

// Native Firefox 57-93 accepts all of these domains: https://bugzilla.mozilla.org/show_bug.cgi?id=1724233
// Native Node 20.20.2, 22.23.4 and 25.9.0 accept the third, the fourth and the fifth one.
// The last two, labels without right-to-left characters: native Firefox <= 128, Node 24.22.2 and 26.13.0
// accept them; Chrome 67-156, Firefox 141, Safari 14-26, Bun 1.4.4 and Deno 2.9.7 reject them.
// https://github.com/whatwg/url/issues/543
// The browsers pass except native Firefox 122.
QUnit[NODE_NATIVE || FIREFOX_122 ? 'skip' : 'test']('URL domain Bidi rule: rejected labels', assert => {
  for (const [domain, message] of [
    ['\u05D0a.com', 'right-to-left label ending with a left-to-right letter'],
    ['\u05D0\u06611.com', 'European and Arabic digits'],
    ['a\u05D0.com', 'left-to-right label with a right-to-left letter'],
    ['1\u05D0.com', 'label beginning with a digit'],
    ['\u0661\u05D0.com', 'label beginning with an Arabic digit'],
    ['a-.\u05D0', 'left-to-right label ending with a hyphen'],
    ['0a.\u05D0', 'left-to-right label beginning with a digit'],
  ]) {
    assert.throws(() => new URL(`https://${ domain }/`), TypeError, message);
  }
});

// Native Firefox 57-105 accepts these hosts; Firefox 106 rejects them.
QUnit.test('URL domain label validation in parsing and setters', assert => {
  for (const hostname of ['\u0301a.example', '\u05D0a.example', 'xn--a.\u00E9']) {
    const input = `https://${ hostname }/`;
    assert.same(URL.parse(input), null, 'URL.parse rejects an invalid label');
    assert.false(URL.canParse(input), 'URL.canParse rejects an invalid label');
    assert.throws(() => new URL(`//${ hostname }/`, 'https://example.com/'), TypeError, 'relative URL');

    if (DESCRIPTORS) {
      const original = 'https://example.com:8080/path?key=value#hash';
      const url = new URL(original);
      const params = url.searchParams;
      assert.throws(() => { url.href = input; }, TypeError, 'href setter');
      assert.same(url.href, original, 'failed href setter preserves the URL');
      assert.same(url.searchParams, params, 'failed href setter preserves searchParams identity');
      for (const key of ['host', 'hostname']) {
        url[key] = hostname;
        assert.same(url.href, original, `${ key } setter rejects the host without changing the URL`);
        assert.same(url.searchParams, params, `${ key } setter preserves searchParams identity`);
        assert.same(String(params), 'key=value', `${ key } setter preserves searchParams contents`);
      }
    }
  }
});

QUnit.test('URL converts lone surrogates before removing tabs and newlines', assert => {
  for (const separator of ['\t', '\n', '\r', '\t\n\r']) {
    const input = `a\uD800${ separator }\uDC00b`;
    const expected = 'a%EF%BF%BD%EF%BF%BDb';
    const url = new URL(`http://${ input }:${ input }@example.com/${ input }?${ input }#${ input }`);
    assert.same(url.href, `http://${ expected }:${ expected }@example.com/${ expected }?${ expected }#${ expected }`, 'constructor');
    assert.same(new URL('b', `http://example.com/${ input }/`).pathname, `/${ expected }/b`, 'base');
    assert.same(new URL(`mailto:${ input }`).pathname, expected, 'opaque path');
    // Native Chromium 156 percent-encodes tabs and newlines in data: paths.
    // https://issues.chromium.org/issues/344343043
    // assert.same(new URL(`data:${ input }`).pathname, expected, 'data: path');
    // Native Firefox 57-93 accepts U+FFFD in domains.
    // https://bugzilla.mozilla.org/show_bug.cgi?id=1724233
    assert.throws(() => new URL(`http://${ input }/`), TypeError, 'invalid domain');
    assert.throws(() => new URL('b', `http://${ input }/`), TypeError, 'invalid base domain');

    if (DESCRIPTORS) {
      for (const [property, value, result] of [
        ['href', `http://example.com/${ input }`, `http://example.com/${ expected }`],
        // Native Chrome 67-92 and Edge 79-92 invalidate the URL instead of ignoring the value.
        // https://crbug.com/819342
        // https://crbug.com/1018721
        ['host', input, 'example.com'],
        ['hostname', input, 'example.com'],
        // Native Chrome 67-92 and Edge 79-92 keep tabs and newlines in pathname, search and hash.
        // https://crbug.com/1214932
        // Native Firefox 57-117 also keeps them in pathname.
        // https://bugzilla.mozilla.org/show_bug.cgi?id=1818374
        ['pathname', input, `/${ expected }`],
        // Native Firefox 57-83 keeps tabs and newlines in search and hash.
        // https://bugzilla.mozilla.org/show_bug.cgi?id=1324247
        ['search', input, `?${ expected }`],
        ['hash', input, `#${ expected }`],
      ]) {
        const target = new URL('http://example.com/');
        target[property] = value;
        assert.same(target[property], result, `${ property } setter`);
      }
    }
  }

  assert.same(new URL('http://example.com/a\uD800\uDC00b').pathname, '/a%F0%90%80%80b', 'surrogate pair is kept');
  assert.same(new URL('http://example.com/a\uD800b').pathname, '/a%EF%BF%BDb', 'lone surrogate without whitespace');
});

if (DESCRIPTORS) QUnit.test('URL setter value conversion before an early return', assert => {
  for (const [href, key] of [
    ['mailto:x', 'host'],
    ['mailto:x', 'hostname'],
    ['mailto:x', 'pathname'],
    ['mailto:x', 'port'],
    ['file:///x', 'port'],
    ['foo:/x', 'port'],
  ]) {
    const url = new URL(href);
    const error = new Error('conversion');
    let calls = 0;
    url[key] = {
      toString() {
        calls++;
        return '1';
      },
    };
    assert.same(calls, 1, `${ key } on ${ href } converts once`);
    assert.same(url.href, href, `${ key } on ${ href } ignores the converted value`);
    assert.throws(() => { url[key] = Symbol('value'); }, TypeError, `${ key } on ${ href } rejects a symbol`);
    assert.throws(() => {
      url[key] = { toString() { throw error; } };
    }, error, `${ key } on ${ href } propagates conversion errors`);
    assert.same(url.href, href, `${ key } on ${ href } preserves the URL after errors`);
  }
});

// Native Node < 17 converts values before validating the receiver; fixed in 17.0.0.
// https://github.com/nodejs/node/pull/39752
// Native Node >= 20.0.0 regressed for href; confirmed in 26.13.0 and 27 alpha.
// https://github.com/nodejs/node/pull/47339
// https://github.com/nodejs/node/issues/67344
if (DESCRIPTORS) QUnit[NODE_NATIVE && NODE_VERSION >= 2000 ? 'skip' : 'test']('URL setter value conversion after receiver validation', assert => {
  for (const key of ['href', 'protocol', 'username', 'password', 'host', 'hostname', 'port', 'pathname', 'search', 'hash']) {
    const setter = Object.getOwnPropertyDescriptor(URL.prototype, key).set;
    let calls = 0;
    assert.throws(() => {
      setter.call({}, {
        toString() {
          calls++;
          return '';
        },
      });
    }, TypeError, `${ key } rejects an invalid receiver`);
    assert.same(calls, 0, `${ key } validates the receiver before converting the value`);
  }
});

if (DESCRIPTORS) QUnit.test('URL setter value conversion before changing state', assert => {
  const url = new URL('https://example.com/old/path?q=1#hash');
  const error = new Error('conversion');
  assert.throws(() => {
    url.pathname = { toString() { throw error; } };
  }, error);
  assert.same(url.href, 'https://example.com/old/path?q=1#hash', 'pathname is preserved after a conversion error');

  // Native Node 18.16.0-18.x and >= 19.7.0 use a URL captured before value conversion.
  // Still fails in Node 26.13.0 and 27 alpha; introduced by the Ada integration:
  // https://github.com/nodejs/node/pull/46410
  // https://github.com/nodejs/node/issues/67345
  if (!NODE_NATIVE) for (const [key, value, expected] of [
    ['host', 'other.example:8080', 'https://other.example:8080/old'],
    ['hostname', 'other.example', 'https://other.example/old'],
    ['port', '8080', 'https://example.com:8080/old'],
    ['pathname', '/new', 'https://example.com/new'],
  ]) {
    const target = new URL('mailto:x');
    target[key] = {
      toString() {
        target.href = 'https://example.com/old';
        return value;
      },
    };
    assert.same(target.href, expected, `${ key } uses the URL changed during conversion`);
    target[key] = {
      toString() {
        target.href = 'mailto:x';
        return value;
      },
    };
    assert.same(target.href, 'mailto:x', `${ key } checks for an early return after conversion`);
  }
});

QUnit.test('URL#href', assert => {
  let url = new URL('http://zloirock.ru/');

  if (DESCRIPTORS) {
    assert.false(hasOwnProperty.call(url, 'href'));
    const descriptor = Object.getOwnPropertyDescriptor(URL.prototype, 'href');
    // Deno 1.10 URL accessors are not enumerable.
    assert.true(descriptor.enumerable);
    assert.true(descriptor.configurable);
    assert.same(typeof descriptor.get, 'function');
    assert.same(typeof descriptor.set, 'function');
  }

  assert.same(url.href, 'http://zloirock.ru/');

  if (DESCRIPTORS) {
    url.searchParams.append('foo', 'bar');
    assert.same(url.href, 'http://zloirock.ru/?foo=bar');

    url = new URL('http://zloirock.ru/foo');
    url.href = 'https://測試';
    assert.same(url.href, 'https://xn--g6w251d/', 'unicode parsing');
    assert.same(String(url), 'https://xn--g6w251d/', 'unicode parsing');

    url = new URL('http://zloirock.ru/foo');
    url.href = 'https://xxпривет.тест';
    assert.same(url.href, 'https://xn--xx-flcmn5bht.xn--e1aybc/', 'unicode parsing');
    assert.same(String(url), 'https://xn--xx-flcmn5bht.xn--e1aybc/', 'unicode parsing');

    url = new URL('http://zloirock.ru/foo');
    url.href = 'https://xxПРИВЕТ.тест';
    assert.same(url.href, 'https://xn--xx-flcmn5bht.xn--e1aybc/', 'unicode parsing');
    assert.same(String(url), 'https://xn--xx-flcmn5bht.xn--e1aybc/', 'unicode parsing');

    url = new URL('http://zloirock.ru/');
    url.href = 'http://0300.168.0xF0';
    assert.same(url.href, 'http://192.168.0.240/');
    assert.same(String(url), 'http://192.168.0.240/');

    url = new URL('http://zloirock.ru/');
    url.href = 'http://[20:0:0:1:0:0:0:ff]';
    assert.same(url.href, 'http://[20:0:0:1::ff]/');
    assert.same(String(url), 'http://[20:0:0:1::ff]/');

    url = new URL('http://zloirock.ru/');
    url.href = 'http://0300.168.0xG0';
    assert.same(url.href, 'http://0300.168.0xg0/', 'incorrect IPv4 parsed as host');
    assert.same(String(url), 'http://0300.168.0xg0/', 'incorrect IPv4 parsed as host');

    url = new URL('http://192.168.0.240/');
    url.href = 'file:///var/log/system.log';
    assert.same(url.href, 'file:///var/log/system.log', 'file -> ip');
    assert.same(String(url), 'file:///var/log/system.log', 'file -> ip');

    url = new URL('file:///var/log/system.log');
    url.href = 'http://0300.168.0xF0';
    // Node 19.7
    // https://github.com/nodejs/node/issues/46755
    assert.same(url.href, 'http://192.168.0.240/', 'file -> http');
    assert.same(String(url), 'http://192.168.0.240/', 'file -> http');

    assert.throws(() => new URL('http://zloirock.ru/').href = undefined, 'incorrect URL'); // no error in Chrome
    assert.throws(() => new URL('http://zloirock.ru/').href = '', 'incorrect URL'); // no error in Chrome
    assert.throws(() => new URL('http://zloirock.ru/').href = 'abc', 'incorrect URL'); // no error in Chrome
    assert.throws(() => new URL('http://zloirock.ru/').href = '//abc', 'incorrect URL'); // no error in Chrome
    assert.throws(() => new URL('http://zloirock.ru/').href = 'http://[20:0:0:1:0:0:0:ff', 'incorrect IPv6'); // no error in Chrome
    assert.throws(() => new URL('http://zloirock.ru/').href = 'http://[20:0:0:1:0:0:0:fg]', 'incorrect IPv6'); // no error in Chrome
    assert.throws(() => new URL('http://zloirock.ru/').href = 'http://a%b', 'forbidden host code point'); // no error in Chrome and FF
    assert.throws(() => new URL('http://zloirock.ru/').href = '1http://zloirock.ru', 'incorrect scheme'); // no error in Chrome

    const href = 'https://user:pass@example.com:8080/path?q=1#fragment';
    url = new URL(href);
    const params = url.searchParams;
    // fails in Chrome 92 (Windows), Firefox 57
    // for (const invalid of ['https://evil.com:abc', 'http:', 'relative/path', 'http://[::1', 'http://a%b']) {
    //   assert.throws(() => { url.href = invalid; }, TypeError, invalid);
    //   assert.same(url.href, href, 'all URL components are preserved');
    //   assert.same(url.origin, 'https://example.com:8080', 'origin is still readable');
    //   assert.same(url.search, '?q=1');
    //   assert.same(url.searchParams, params, 'searchParams identity is preserved');
    //   assert.same(String(params), 'q=1', 'searchParams contents are preserved');
    // }

    url.href = 'foo:/next?x=2';
    assert.same(url.href, 'foo:/next?x=2', 'successful assignment replaces the URL');
    assert.same(url.searchParams, params, 'successful assignment preserves searchParams identity');
    assert.same(String(params), 'x=2');
    params.set('x', '3');
    assert.same(url.href, 'foo:/next?x=3', 'searchParams remains bound to the URL');
    url.search = '?y=4';
    assert.same(String(params), 'y=4', 'URL still updates the same searchParams');

    // failed in native Chrome 92 (Windows)
    url = new URL('https://example.com/path');
    assert.throws(() => { url.href = 'http:'; }, TypeError);
    // fails in native Firefox 122 and 133-159
    // Firefox discards the file host: https://bugzilla.mozilla.org/show_bug.cgi?id=1507354
    // url.protocol = 'file:';
    // assert.same(url.href, 'file://example.com/path', 'failed assignment cannot create a file URL with a null host');

    // failed in native Chrome 92 (Windows), Deno 1.10.3
    url = new URL('https://example.com/path?q=1');
    assert.throws(() => {
      url.href = {
        toString() {
          url.hash = 'changed';
          return 'https://evil.com:abc';
        },
      };
    }, TypeError);
    assert.same(url.href, 'https://example.com/path?q=1#changed');

    const error = new Error('conversion');
    assert.throws(() => {
      url.href = { toString() { throw error; } };
    }, error);
    assert.same(url.href, 'https://example.com/path?q=1#changed');
  }

  // URL serializing step 3 - /. prefix for non-special URLs with null host and path starting with empty segment
  // Chromium ~ 145 on Windows works differently
  // assert.same(new URL('x:/a/..//b').href, 'x:/.//b', '/. prefix prevents ambiguous serialization');
  // assert.same(new URL('x:/a/..//b').pathname, '//b', 'pathname is not affected by /. prefix');
  // assert.same(new URL('x:/.//b').href, 'x:/.//b', '/. prefix is idempotent');
  // assert.same(new URL(new URL('x:/a/..//b').href).pathname, '//b', '/. prefix round-trips correctly');
});

QUnit.test('URL#origin', assert => {
  const url = new URL('http://es6.zloirock.ru/tests.html');

  if (DESCRIPTORS) {
    assert.false(hasOwnProperty.call(url, 'origin'));
    const descriptor = Object.getOwnPropertyDescriptor(URL.prototype, 'origin');
    // Deno 1.10 URL accessors are not enumerable.
    assert.true(descriptor.enumerable);
    assert.true(descriptor.configurable);
    assert.same(typeof descriptor.get, 'function');
  }

  assert.same(url.origin, 'http://es6.zloirock.ru');

  assert.same(new URL('https://測試/tests').origin, 'https://xn--g6w251d');

  // blob URL origin should resolve to the inner URL's origin
  assert.same(new URL('blob:https://example.com/some-uuid').origin, 'https://example.com');

  for (const [input, expected] of [
    // ['blob:ftp://host/path', 'null'], // fails in Chrome 155, Firefox 127, Safari 16, Node 20.0.0, Deno 2.9.8, Bun 1.4.4
    // ['blob:ws://example.org/', 'null'], // fails in Chrome 155, Firefox 127, Safari 16, Node 20.0.0, Deno 2.9.8, Bun 1.4.4
    // ['blob:wss://example.org/', 'null'], // fails in Chrome 155, Firefox 127, Safari 16, Node 20.0.0, Deno 2.9.8, Bun 1.4.4
    // ['blob:blob:https://example.org/', 'null'], // fails in Chrome 67 (Windows), Firefox 127, Safari 16, Node 17.0.1, Deno 2.9.8
    // ['blob://h/http:example.com', 'null'], // fails in native Bun 0.5.8-; failed in native Safari 15, Node 17.0.1
    // ['blob:/https://example.org/', 'null'], // fails in native Bun 0.5.8-; failed in native Safari 15
    // ['blob:', 'null'], // fails in native Bun 0.5.8-; failed in native Safari 15
    ['blob:null/uuid', 'null'],
    // ['blob:file:///x', new URL('file:///x').origin], // fails in Node 20.0.0, Bun 1.4.4
    ['blob:https://example.org/uuid', 'https://example.org'],
    ['blob:http://example.org:88/uuid', 'http://example.org:88'],
  ]) {
    assert.same(new URL(input).origin, expected, input);
  }
});

QUnit.test('URL#protocol', assert => {
  let url = new URL('http://zloirock.ru/');

  if (DESCRIPTORS) {
    assert.false(hasOwnProperty.call(url, 'protocol'));
    const descriptor = Object.getOwnPropertyDescriptor(URL.prototype, 'protocol');
    // Deno 1.10 URL accessors are not enumerable.
    assert.true(descriptor.enumerable);
    assert.true(descriptor.configurable);
    assert.same(typeof descriptor.get, 'function');
    assert.same(typeof descriptor.set, 'function');
  }

  assert.same(url.protocol, 'http:');

  if (DESCRIPTORS) {
    url = new URL('http://zloirock.ru/');
    url.protocol = 'https';
    assert.same(url.protocol, 'https:');
    assert.same(String(url), 'https://zloirock.ru/');

    // https://nodejs.org/api/url.html#url_special_schemes
    // url = new URL('http://zloirock.ru/');
    // url.protocol = 'fish';
    // assert.same(url.protocol, 'http:');
    // assert.same(url.href, 'http://zloirock.ru/');
    // assert.same(String(url), 'http://zloirock.ru/');

    url = new URL('http://zloirock.ru/');
    url.protocol = '1http';
    assert.same(url.protocol, 'http:');
    assert.same(url.href, 'http://zloirock.ru/', 'incorrect scheme');
    assert.same(String(url), 'http://zloirock.ru/', 'incorrect scheme');

    // Chromium ~ 145 on Windows works differently
    // url = new URL('file:foo');
    // url.protocol = 'http:';
    // assert.same(url.protocol, 'file:', 'file with empty host: protocol change blocked');
  }
});

QUnit.test('URL#username', assert => {
  let url = new URL('http://zloirock.ru/');

  if (DESCRIPTORS) {
    assert.false(hasOwnProperty.call(url, 'username'));
    const descriptor = Object.getOwnPropertyDescriptor(URL.prototype, 'username');
    // Deno 1.10 URL accessors are not enumerable.
    assert.true(descriptor.enumerable);
    assert.true(descriptor.configurable);
    assert.same(typeof descriptor.get, 'function');
    assert.same(typeof descriptor.set, 'function');
  }

  assert.same(url.username, '');

  url = new URL('http://username@zloirock.ru/');
  assert.same(url.username, 'username');

  if (DESCRIPTORS) {
    url = new URL('http://zloirock.ru/');
    url.username = 'username';
    assert.same(url.username, 'username');
    assert.same(String(url), 'http://username@zloirock.ru/');

    // IPv4 address 0.0.0.0 (stored as number 0) should allow username
    url = new URL('http://0.0.0.0/');
    url.username = 'user';
    assert.same(url.username, 'user', 'username settable on 0.0.0.0');
    assert.same(String(url), 'http://user@0.0.0.0/', 'href correct after setting username on 0.0.0.0');
  }
});

QUnit.test('URL#password', assert => {
  let url = new URL('http://zloirock.ru/');

  if (DESCRIPTORS) {
    assert.false(hasOwnProperty.call(url, 'password'));
    const descriptor = Object.getOwnPropertyDescriptor(URL.prototype, 'password');
    // Deno 1.10 URL accessors are not enumerable.
    assert.true(descriptor.enumerable);
    assert.true(descriptor.configurable);
    assert.same(typeof descriptor.get, 'function');
    assert.same(typeof descriptor.set, 'function');
  }

  assert.same(url.password, '');

  url = new URL('http://username:password@zloirock.ru/');
  assert.same(url.password, 'password');

  url = new URL('http://:password@zloirock.ru/'); // TypeError in FF
  assert.same(url.password, 'password');

  if (DESCRIPTORS) {
    url = new URL('http://zloirock.ru/');
    url.username = 'username';
    url.password = 'password';
    assert.same(url.password, 'password');
    assert.same(String(url), 'http://username:password@zloirock.ru/');

    url = new URL('http://zloirock.ru/');
    url.password = 'password';
    assert.same(url.password, 'password'); // '' in FF
    assert.same(String(url), 'http://:password@zloirock.ru/'); // 'http://zloirock.ru/' in FF
  }
});

QUnit.test('URL#host', assert => {
  let url = new URL('http://zloirock.ru:81/path');

  if (DESCRIPTORS) {
    assert.false(hasOwnProperty.call(url, 'host'));
    const descriptor = Object.getOwnPropertyDescriptor(URL.prototype, 'host');
    // Deno 1.10 URL accessors are not enumerable.
    assert.true(descriptor.enumerable);
    assert.true(descriptor.configurable);
    assert.same(typeof descriptor.get, 'function');
    assert.same(typeof descriptor.set, 'function');
  }

  assert.same(url.host, 'zloirock.ru:81');

  if (DESCRIPTORS) {
    url = new URL('http://zloirock.ru:81/path');
    url.host = 'example.com:82';
    assert.same(url.host, 'example.com:82');
    assert.same(String(url), 'http://example.com:82/path');

    url = new URL('http://zloirock.ru:81/path');
    url.host = 'other?domain.com';
    assert.same(String(url), 'http://other:81/path'); // 'http://other/?domain.com/path' in Safari

    url = new URL('https://www.mydomain.com:8080/path/');
    url.host = 'www.otherdomain.com:80';
    assert.same(url.href, 'https://www.otherdomain.com:80/path/', 'set default port for another protocol');

    // url = new URL('https://www.mydomain.com:8080/path/');
    // url.host = 'www.otherdomain.com:443';
    // assert.same(url.href, 'https://www.otherdomain.com/path/', 'set default port');

    url = new URL('http://zloirock.ru/foo');
    url.host = '測試';
    assert.same(url.host, 'xn--g6w251d', 'unicode parsing');
    assert.same(String(url), 'http://xn--g6w251d/foo', 'unicode parsing');

    url = new URL('http://zloirock.ru/foo');
    url.host = 'xxпривет.тест';
    assert.same(url.host, 'xn--xx-flcmn5bht.xn--e1aybc', 'unicode parsing');
    assert.same(String(url), 'http://xn--xx-flcmn5bht.xn--e1aybc/foo', 'unicode parsing');

    url = new URL('http://zloirock.ru/foo');
    url.host = 'xxПРИВЕТ.тест';
    assert.same(url.host, 'xn--xx-flcmn5bht.xn--e1aybc', 'unicode parsing');
    assert.same(String(url), 'http://xn--xx-flcmn5bht.xn--e1aybc/foo', 'unicode parsing');

    url = new URL('http://zloirock.ru/foo');
    url.host = '0300.168.0xF0';
    assert.same(url.host, '192.168.0.240');
    assert.same(String(url), 'http://192.168.0.240/foo');

    url = new URL('http://zloirock.ru/foo');
    url.host = '[20:0:0:1:0:0:0:ff]';
    assert.same(url.host, '[20:0:0:1::ff]'); // ':0' in Chrome, 'zloirock.ru' in Safari
    assert.same(String(url), 'http://[20:0:0:1::ff]/foo'); // 'http://[20:0/foo' in Chrome, 'http://zloirock.ru/foo' in Safari

    // https://bugzilla.mozilla.org/show_bug.cgi?id=1507354
    // url = new URL('file:///var/log/system.log');
    // url.host = 'nnsc.nsf.net'; // does not work in FF
    // assert.same(url.hostname, 'nnsc.nsf.net', 'file');
    // assert.same(String(url), 'file://nnsc.nsf.net/var/log/system.log', 'file');

    url = new URL('http://zloirock.ru/');
    url.host = '[20:0:0:1:0:0:0:ff';
    assert.same(url.host, 'zloirock.ru', 'incorrect IPv6'); // ':0' in Chrome
    assert.same(String(url), 'http://zloirock.ru/', 'incorrect IPv6'); // 'http://[20:0/' in Chrome

    url = new URL('http://zloirock.ru/');
    url.host = '[20:0:0:1:0:0:0:fg]';
    assert.same(url.host, 'zloirock.ru', 'incorrect IPv6'); // ':0' in Chrome
    assert.same(String(url), 'http://zloirock.ru/', 'incorrect IPv6'); // 'http://[20:0/' in Chrome

    url = new URL('http://zloirock.ru/');
    url.host = 'a%b';
    assert.same(url.host, 'zloirock.ru', 'forbidden host code point'); // '' in Chrome, 'a%b' in FF
    assert.same(String(url), 'http://zloirock.ru/', 'forbidden host code point'); // 'http://a%25b/' in Chrome, 'http://a%b/' in FF
  }
});

QUnit.test('URL#hostname', assert => {
  let url = new URL('http://zloirock.ru:81/');

  if (DESCRIPTORS) {
    // a value the domain parser rejects leaves the URL untouched
    const forbiddenMapped = new URL('http://example.com/p?q#h');
    forbiddenMapped.hostname = 'a\uFE6Ab.example.com';
    assert.same(forbiddenMapped.href, 'http://example.com/p?q#h', 'hostname setter is a no-op on a rejected domain'); // 'http://a%25b.example.com/p?q#h' in Chrome 67

    assert.false(hasOwnProperty.call(url, 'hostname'));
    const descriptor = Object.getOwnPropertyDescriptor(URL.prototype, 'hostname');
    // Deno 1.10 URL accessors are not enumerable.
    assert.true(descriptor.enumerable);
    assert.true(descriptor.configurable);
    assert.same(typeof descriptor.get, 'function');
    assert.same(typeof descriptor.set, 'function');
  }

  assert.same(url.hostname, 'zloirock.ru');

  if (DESCRIPTORS) {
    url = new URL('http://zloirock.ru:81/');
    url.hostname = 'example.com';
    assert.same(url.hostname, 'example.com');
    assert.same(String(url), 'http://example.com:81/');

    // Native Deno 1.46.3-2.5.7 also accept a port instead of ignoring the assignment.
    // url = new URL('http://zloirock.ru:81/');
    // url.hostname = 'example.com:82';
    // assert.same(url.hostname, 'zloirock.ru', 'hostname with port is rejected'); // '' in Chrome 67
    // assert.same(String(url), 'http://zloirock.ru:81/', 'hostname with port is rejected'); // 'http://example.com:82:81/' in Chrome 67

    url = new URL('http://zloirock.ru/foo');
    url.hostname = '測試';
    assert.same(url.hostname, 'xn--g6w251d', 'unicode parsing');
    assert.same(String(url), 'http://xn--g6w251d/foo', 'unicode parsing');

    url = new URL('http://zloirock.ru/foo');
    url.hostname = 'xxпривет.тест';
    assert.same(url.hostname, 'xn--xx-flcmn5bht.xn--e1aybc', 'unicode parsing');
    assert.same(String(url), 'http://xn--xx-flcmn5bht.xn--e1aybc/foo', 'unicode parsing');

    url = new URL('http://zloirock.ru/foo');
    url.hostname = 'xxПРИВЕТ.тест';
    assert.same(url.hostname, 'xn--xx-flcmn5bht.xn--e1aybc', 'unicode parsing');
    assert.same(String(url), 'http://xn--xx-flcmn5bht.xn--e1aybc/foo', 'unicode parsing');

    url = new URL('http://zloirock.ru/foo');
    url.hostname = '0300.168.0xF0';
    assert.same(url.hostname, '192.168.0.240');
    assert.same(String(url), 'http://192.168.0.240/foo');

    url = new URL('http://zloirock.ru/foo');
    url.hostname = '[20:0:0:1:0:0:0:ff]';
    assert.same(url.hostname, '[20:0:0:1::ff]'); // 'zloirock.ru' in Safari
    assert.same(String(url), 'http://[20:0:0:1::ff]/foo'); // 'http://zloirock.ru/foo' in Safari

    // https://bugzilla.mozilla.org/show_bug.cgi?id=1507354
    // url = new URL('file:///var/log/system.log');
    // url.hostname = 'nnsc.nsf.net'; // does not work in FF
    // assert.same(url.hostname, 'nnsc.nsf.net', 'file');
    // assert.same(String(url), 'file://nnsc.nsf.net/var/log/system.log', 'file');

    url = new URL('http://zloirock.ru/');
    url.hostname = '[20:0:0:1:0:0:0:ff';
    assert.same(url.hostname, 'zloirock.ru', 'incorrect IPv6'); // '' in Chrome
    assert.same(String(url), 'http://zloirock.ru/', 'incorrect IPv6'); // 'http://[20:0:0:1:0:0:0:ff' in Chrome

    url = new URL('http://zloirock.ru/');
    url.hostname = '[20:0:0:1:0:0:0:fg]';
    assert.same(url.hostname, 'zloirock.ru', 'incorrect IPv6'); // '' in Chrome
    assert.same(String(url), 'http://zloirock.ru/', 'incorrect IPv6'); // 'http://[20:0:0:1:0:0:0:ff/' in Chrome

    url = new URL('http://zloirock.ru/');
    url.hostname = 'a%b';
    assert.same(url.hostname, 'zloirock.ru', 'forbidden host code point'); // '' in Chrome, 'a%b' in FF
    assert.same(String(url), 'http://zloirock.ru/', 'forbidden host code point'); // 'http://a%25b/' in Chrome, 'http://a%b/' in FF
  }
});

QUnit.test('URL#port', assert => {
  let url = new URL('http://zloirock.ru:1337/');

  if (DESCRIPTORS) {
    assert.false(hasOwnProperty.call(url, 'port'));
    const descriptor = Object.getOwnPropertyDescriptor(URL.prototype, 'port');
    // Deno 1.10 URL accessors are not enumerable.
    assert.true(descriptor.enumerable);
    assert.true(descriptor.configurable);
    assert.same(typeof descriptor.get, 'function');
    assert.same(typeof descriptor.set, 'function');
  }

  assert.same(url.port, '1337');

  if (DESCRIPTORS) {
    url = new URL('http://zloirock.ru/');
    url.port = 80;
    assert.same(url.port, '');
    assert.same(String(url), 'http://zloirock.ru/');
    url.port = 1337;
    assert.same(url.port, '1337');
    assert.same(String(url), 'http://zloirock.ru:1337/');
    // url.port = 'abcd';
    // assert.same(url.port, '1337'); // '0' in Chrome
    // assert.same(String(url), 'http://zloirock.ru:1337/'); // 'http://zloirock.ru:0/' in Chrome
    // url.port = '5678abcd';
    // assert.same(url.port, '5678'); // '1337' in FF
    // assert.same(String(url), 'http://zloirock.ru:5678/'); // 'http://zloirock.ru:1337/"' in FF
    url.port = 1234.5678;
    assert.same(url.port, '1234');
    assert.same(String(url), 'http://zloirock.ru:1234/');
    // url.port = 1e10;
    // assert.same(url.port, '1234'); // '0' in Chrome
    // assert.same(String(url), 'http://zloirock.ru:1234/'); // 'http://zloirock.ru:0/' in Chrome

    // IPv4 address 0.0.0.0 (stored as number 0) should allow port
    url = new URL('http://0.0.0.0/');
    url.port = '8080';
    assert.same(url.port, '8080', 'port settable on 0.0.0.0');
    assert.same(String(url), 'http://0.0.0.0:8080/', 'href correct after setting port on 0.0.0.0');
  }
});

QUnit.test('URL#pathname', assert => {
  let url = new URL('http://zloirock.ru/foo/bar');

  if (DESCRIPTORS) {
    assert.false(hasOwnProperty.call(url, 'pathname'));
    const descriptor = Object.getOwnPropertyDescriptor(URL.prototype, 'pathname');
    // Deno 1.10 URL accessors are not enumerable.
    assert.true(descriptor.enumerable);
    assert.true(descriptor.configurable);
    assert.same(typeof descriptor.get, 'function');
    assert.same(typeof descriptor.set, 'function');
  }

  assert.same(url.pathname, '/foo/bar');

  // fails in Node 23-
  // url = new URL('http://example.com/a^b');
  // assert.same(url.pathname, '/a%5Eb', 'caret in path is percent-encoded');

  if (DESCRIPTORS) {
    url = new URL('http://zloirock.ru/');
    url.pathname = 'bar/baz';
    assert.same(url.pathname, '/bar/baz');
    assert.same(String(url), 'http://zloirock.ru/bar/baz');

    /*
    for (const [href, pathname, expected] of [
      // Firefox discards nonempty file hosts when parsing these URLs.
      // https://bugzilla.mozilla.org/show_bug.cgi?id=1507354
      ['file://host/dir/file', 'C|', 'file://host/C:'], // fails in Chrome 95 (Windows), Chrome 155 (macOS), Firefox 157, Safari 27, Node 14.21.3, Deno 2.9.8, Bun 1.4.4
      ['file://host/dir/file', '/C:/path', 'file://host/C:/path'], // fails in Chrome 95 (Windows), Firefox 157, Node 14.21.3, Deno 2.9.8
      ['file://host/dir/file?x#y', '///path', 'file://host///path?x#y'], // fails in Firefox 157, Node 14.21.3, Deno 2.9.8
      ['file:///unicorn', '//\\/', 'file://////'], // fails in Chrome 155, Firefox 123, Node 14.21.3, Deno 2.9.8
      ['file:///unicorn', '//monkey/..//', 'file://///'], // fails in Chrome 155, Node 14.21.3, Deno 2.9.8
    ]) {
      url = new URL(href);
      url.pathname = pathname;
      assert.same(url.href, expected, pathname);
      url.href = expected;
      assert.same(url.href, expected, 'href setter');
    }
    */

    // fails in Chrome 129 (Windows), Firefox 132, Node 14.21.3
    // for (const pathname of ['', '\t\n\r']) {
    //   url = new URL('foo:/some/path?query#fragment');
    //   url.pathname = pathname;
    //   assert.same(url.href, 'foo:/?query#fragment');
    //   assert.same(url.pathname, '/');
    //   const parsed = new URL(url.href);
    //   parsed.pathname = 'next';
    //   assert.same(parsed.href, 'foo:/next?query#fragment', 'path remains hierarchical after parsing');
    //   assert.same(new URL('child', url).href, 'foo:/child', 'URL remains usable as a base');
    // }

    for (const [href, expected] of [
      ['file:///some/path', 'file:///'],
      // ['foo://somehost/some/path', 'foo://somehost'], // fails in Chrome 129 (Windows), Firefox 132, Safari 14, Deno 2.0.6
      // ['foo:///some/path', 'foo://'], // fails in Chrome 129 (Windows), Firefox 157, Safari 14, Deno 2.9.8
      ['foo:opaque', 'foo:opaque'],
    ]) {
      url = new URL(href);
      url.pathname = '';
      assert.same(url.href, expected, href);
    }
  }
});

QUnit.test('URL#search', assert => {
  let url = new URL('http://zloirock.ru/');

  if (DESCRIPTORS) {
    assert.false(hasOwnProperty.call(url, 'search'));
    const descriptor = Object.getOwnPropertyDescriptor(URL.prototype, 'search');
    // Deno 1.10 URL accessors are not enumerable.
    assert.true(descriptor.enumerable);
    assert.true(descriptor.configurable);
    assert.same(typeof descriptor.get, 'function');
    assert.same(typeof descriptor.set, 'function');
  }

  assert.same(url.search, '');

  url = new URL('http://zloirock.ru/?foo=bar');
  assert.same(url.search, '?foo=bar');

  // query percent-encode set
  assert.same(new URL('http://x/?a="<>').search, '?a=%22%3C%3E', 'query percent-encodes ", <, >');
  assert.same(new URL('http://x/?a=\'').search, '?a=%27', 'special query percent-encodes \'');
  // fails in native Chrome 130-157
  // assert.same(new URL('foo://x/?a=\'').search, '?a=\'', 'non-special query does not percent-encode \'');

  // Native Firefox 57-61 percent-encodes spaces in opaque paths.
  // eslint-disable-next-line no-script-url -- required for testing
  assert.same(new URL('javascript:void 0').href, 'javascript:void 0', 'space preserved in opaque path');
  // eslint-disable-next-line no-script-url -- required for testing
  assert.same(new URL('javascript:void 0').pathname, 'void 0', 'space preserved in opaque pathname');
  const opaque = new URL('data:text/plain,hello');
  assert.same(opaque.href, 'data:text/plain,hello', 'opaque path serialization');
  assert.same(opaque.pathname, 'text/plain,hello', 'opaque pathname');

  // space before query or fragment in opaque paths should be percent-encoded
  /*
  assert.same(new URL('x:path ?query').href, 'x:path%20?query', 'space before query in opaque path encoded as %20');
  assert.same(new URL('x:path ?query').search, '?query', 'query parsed after encoded space');
  assert.same(new URL('x:path #frag').href, 'x:path%20#frag', 'space before fragment in opaque path encoded as %20');
  assert.same(new URL('x:path #frag').hash, '#frag', 'fragment parsed after encoded space');
  assert.same(new URL('x:a b c ?d').pathname, 'a b c%20', 'only space before query encoded');
  assert.same(new URL('x:a b c #d').pathname, 'a b c%20', 'only space before fragment encoded');
  */

  if (DESCRIPTORS) {
    url = new URL('http://zloirock.ru/?');
    assert.same(url.search, '');
    assert.same(String(url), 'http://zloirock.ru/?');
    url.search = 'foo=bar';
    assert.same(url.search, '?foo=bar');
    assert.same(String(url), 'http://zloirock.ru/?foo=bar');
    url.search = '?bar=baz';
    assert.same(url.search, '?bar=baz');
    assert.same(String(url), 'http://zloirock.ru/?bar=baz');
    url.search = '';
    assert.same(url.search, '');
    assert.same(String(url), 'http://zloirock.ru/');
  }
});

QUnit.test('URL#searchParams', assert => {
  let url = new URL('http://zloirock.ru/?foo=bar&bar=baz');

  if (DESCRIPTORS) {
    assert.false(hasOwnProperty.call(url, 'searchParams'));
    const descriptor = Object.getOwnPropertyDescriptor(URL.prototype, 'searchParams');
    // Deno 1.10 URL accessors are not enumerable.
    assert.true(descriptor.enumerable);
    assert.true(descriptor.configurable);
    assert.same(typeof descriptor.get, 'function');
  }

  assert.true(url.searchParams instanceof URLSearchParams);
  assert.same(url.searchParams.get('foo'), 'bar');
  assert.same(url.searchParams.get('bar'), 'baz');

  url = new URL('http://zloirock.ru/');
  url.searchParams.append('foo', 'bar');
  assert.same(String(url), 'http://zloirock.ru/?foo=bar');
  assert.same(url.href, 'http://zloirock.ru/?foo=bar');
  assert.same(url.search, '?foo=bar');

  if (DESCRIPTORS) {
    url = new URL('http://zloirock.ru/');
    url.search = 'foo=bar';
    assert.same(url.searchParams.get('foo'), 'bar');

    url = new URL('http://zloirock.ru/?foo=bar&bar=baz');
    url.search = '';
    assert.false(url.searchParams.has('foo'));
  }
});

// Native Chrome 67-76 decodes invalid UTF-8 as Latin-1; fixed in 77.
// https://chromium-review.googlesource.com/c/chromium/src/+/1669297
QUnit.test('URL query invalid UTF-8 lead bytes', assert => {
  for (const lead of ['F5', 'F6', 'F7']) {
    for (const [tail, expected] of [['%80', '\uFFFD\uFFFD'], ['%BF%80', '\uFFFD\uFFFD\uFFFD']]) {
      const input = `%${ lead }${ tail }`;
      const query = `${ input }=${ input }`;
      assert.same(new URL(`https://example.org/?${ query }`).searchParams.get(expected), expected, 'constructor');
      if (DESCRIPTORS) {
        for (const key of ['search', 'href']) {
          const url = new URL('https://example.org/?old=value');
          const params = url.searchParams;
          url[key] = key === 'search' ? query : `https://example.org/?${ query }`;
          assert.same(url.searchParams, params, `${ key } preserves searchParams identity`);
          assert.same(params.get(expected), expected, `${ key } decodes the new query`);
          assert.false(params.has('old'), `${ key } replaces the old query`);
          params.set('next', '1');
          const encoded = encodeURIComponent(expected);
          assert.same(url.search, `?${ encoded }=${ encoded }&next=1`, 'searchParams stays linked');
        }
      }
    }
  }
});

QUnit.test('URL#hash', assert => {
  let url = new URL('http://zloirock.ru/');

  if (DESCRIPTORS) {
    assert.false(hasOwnProperty.call(url, 'hash'));
    const descriptor = Object.getOwnPropertyDescriptor(URL.prototype, 'hash');
    // Deno 1.10 URL accessors are not enumerable.
    assert.true(descriptor.enumerable);
    assert.true(descriptor.configurable);
    assert.same(typeof descriptor.get, 'function');
    assert.same(typeof descriptor.set, 'function');
  }

  assert.same(url.hash, '');

  url = new URL('http://zloirock.ru/#foo');
  assert.same(url.hash, '#foo');

  url = new URL('http://zloirock.ru/#');
  assert.same(url.hash, '');
  assert.same(String(url), 'http://zloirock.ru/#');

  if (DESCRIPTORS) {
    url = new URL('http://zloirock.ru/#');
    url.hash = 'foo';
    assert.same(url.hash, '#foo');
    assert.same(String(url), 'http://zloirock.ru/#foo');
    url.hash = '';
    assert.same(url.hash, '');
    assert.same(String(url), 'http://zloirock.ru/');
    // url.hash = '#';
    // assert.same(url.hash, '');
    // assert.same(String(url), 'http://zloirock.ru/'); // 'http://zloirock.ru/#' in FF
    url.hash = '#foo';
    assert.same(url.hash, '#foo');
    assert.same(String(url), 'http://zloirock.ru/#foo');
    url.hash = '#foo#bar';
    assert.same(url.hash, '#foo#bar');
    assert.same(String(url), 'http://zloirock.ru/#foo#bar');

    url = new URL('http://zloirock.ru/');
    url.hash = 'абa';
    assert.same(url.hash, '#%D0%B0%D0%B1a');

    url = new URL('http://zloirock.ru/');
    url.hash = '\uDC01\uD802a';
    assert.same(url.hash, '#%EF%BF%BD%EF%BF%BDa', 'unmatched surrogates');
  }
});

QUnit.test('URL#toJSON', assert => {
  const { toJSON } = URL.prototype;
  assert.isFunction(toJSON);
  assert.arity(toJSON, 0);
  assert.name(toJSON, 'toJSON');
  // Deno 1.10 URL methods are not enumerable.
  assert.enumerable(URL.prototype, 'toJSON');
  // Deno 1.x implements this API in JavaScript without native-looking source strings.
  if (!NODE && !DENO) assert.looksNative(toJSON);

  const url = new URL('http://zloirock.ru/');
  assert.same(url.toJSON(), 'http://zloirock.ru/');

  if (DESCRIPTORS) {
    url.searchParams.append('foo', 'bar');
    assert.same(url.toJSON(), 'http://zloirock.ru/?foo=bar');
  }
});

QUnit.test('URL#toString', assert => {
  const { toString } = URL.prototype;
  assert.isFunction(toString);
  assert.arity(toString, 0);
  assert.name(toString, 'toString');
  // Deno 1.10 URL methods are not enumerable.
  assert.enumerable(URL.prototype, 'toString');
  // Deno 1.x implements this API in JavaScript without native-looking source strings.
  if (!NODE && !DENO) assert.looksNative(toString);

  const url = new URL('http://zloirock.ru/');
  assert.same(url.toString(), 'http://zloirock.ru/');

  if (DESCRIPTORS) {
    url.searchParams.append('foo', 'bar');
    assert.same(url.toString(), 'http://zloirock.ru/?foo=bar');
  }
});

// Deno 1.10 uses the Object tag for URL.
QUnit.test('URL#@@toStringTag', assert => {
  const url = new URL('http://zloirock.ru/');
  assert.same({}.toString.call(url), '[object URL]');
});

// Deno, Bun and Node take only their own `URL` objects in their APIs. Deno 1.0 file system APIs take none.
const nodeFS = NODE && !DENO && GLOBAL.process.getBuiltinModule?.('fs');
if (BUN || DENO_VERSION >= 101 || nodeFS) QUnit.test('URL in the APIs of the runtime', assert => {
  // any existing file
  const path = DENO ? GLOBAL.Deno.execPath() : BUN ? GLOBAL.Bun.main : GLOBAL.process.execPath;
  function size(file) {
    // eslint-disable-next-line node/no-sync -- a synchronous API keeps the test synchronous
    return DENO ? GLOBAL.Deno.statSync(file).size : BUN ? GLOBAL.Bun.file(file).size : nodeFS.statSync(file).size;
  }
  const expected = size(path);
  const pathname = encodeURI(path[0] === '/' ? path : `/${ path.replaceAll('\\', '/') }`).replaceAll(/[#?]/g, encodeURIComponent);

  let url = new URL(`file://${ pathname }`);
  assert.same(size(url), expected, 'a new instance');
  url.searchParams.set('a', 'b');
  assert.same(size(url), expected, 'after a change of searchParams');

  url = new URL('file:///core-js-missing-file');
  url.pathname = pathname;
  assert.same(size(url), expected, 'after the pathname setter');

  url = new URL('https://example.com/');
  url.href = `file://${ pathname }`;
  assert.same(size(url), expected, 'after the href setter');

  // a parser of the runtime can reject a URL that is valid by the standard
  let other;
  try {
    url.href = 'https://xn--a/';
    other = size(url);
  } catch { /* the runtime takes no such URL */ }
  assert.notSame(other, expected, 'a URL of another scheme after a file URL');

  if (nodeFS) {
    const { format } = GLOBAL.process.getBuiltinModule('url');
    assert.same(format(new URL('https://example.com/path?query#hash'), { fragment: false }), 'https://example.com/path?query', 'url.format');
  }
});

QUnit.test('URL.sham', assert => {
  assert.same(URL.sham, DESCRIPTORS ? undefined : true);
});

QUnit.test('WPT URL resources', assert => {
  const actual = {};
  for (const test of urlTestData) {
    if (typeof test == 'string') continue;
    if (test.input === 'http://example.org/test?a#b\u0000c') actual.fragment = test.hash;
    else if (test.input === 'file://spider///') actual.file = test.href;
    if (test.href === 'wow:%EF%BF%BF') actual.noncharacter = test.input;
  }
  for (const { href, new_value: newValue, expected } of settersTestData.hostname) {
    if (href === 'http://example.net/path' && newValue === 'example.com:8080') actual.hostname = expected.href;
  }
  for (const test of toASCIITestData) {
    if (typeof test == 'string') continue;
    if (test.input === 'xn--a') actual.ascii = test.output;
  }

  assert.same(actual.fragment, '#b%00c', 'NUL in a fragment is percent-encoded');
  assert.same(actual.file, 'file://spider///', 'empty file path segments are preserved');
  assert.same(actual.noncharacter, 'wow:\uFFFF', 'noncharacter input survives script decoding');
  assert.same(actual.hostname, 'http://example.net/path', 'a colon invalidates the hostname setter value');
  assert.same(actual.ascii, 'xn--a', 'an ASCII domain is not validated as Punycode');
});

// Native URL implementations do not pass the complete WPT corpus, and neither does the polyfill
// in engines without `String.prototype.normalize`. These suites remain disabled by default.

// see https://github.com/web-platform-tests/wpt/blob/master/url
QUnit.skip('WPT URL constructor tests', assert => {
  for (const expected of urlTestData.concat(javascriptURLTestData)) {
    if (typeof expected == 'string') continue;
    const base = expected.base === null ? undefined : expected.base;
    const name = `Parsing: <${ expected.input }> against <${ expected.base }>`;
    if (expected.failure) {
      assert.throws(() => new URL(expected.input, base), TypeError, name);
    } else {
      const url = new URL(expected.input, base);
      assert.same(url.href, expected.href, `${ name }: href`);
      assert.same(url.protocol, expected.protocol, `${ name }: protocol`);
      assert.same(url.username, expected.username, `${ name }: username`);
      assert.same(url.password, expected.password, `${ name }: password`);
      assert.same(url.host, expected.host, `${ name }: host`);
      assert.same(url.hostname, expected.hostname, `${ name }: hostname`);
      assert.same(url.port, expected.port, `${ name }: port`);
      assert.same(url.pathname, expected.pathname, `${ name }: pathname`);
      assert.same(url.search, expected.search, `${ name }: search`);
      if ('searchParams' in expected) {
        assert.same(url.searchParams.toString(), expected.searchParams, `${ name }: searchParams`);
      }
      assert.same(url.hash, expected.hash, `${ name }: hash`);
      if ('origin' in expected) {
        assert.same(url.origin, expected.origin, `${ name }: origin`);
      }
    }
  }
});

// see https://github.com/web-platform-tests/wpt/blob/master/url
if (DESCRIPTORS) QUnit.skip('WPT URL setters tests', assert => {
  for (const setter in settersTestData) {
    if (setter === 'comment') continue;
    const testCases = settersTestData[setter];
    for (const { href, new_value: newValue, comment, expected } of testCases) {
      let name = `Setting <${ href }>.${ setter } = '${ newValue }'.`;
      if (comment) name += ` ${ comment }`;

      const url = new URL(href);
      url[setter] = newValue;
      for (const attribute in expected) {
        assert.same(url[attribute], expected[attribute], name);
      }
    }
  }
});

// see https://github.com/web-platform-tests/wpt/blob/master/url
QUnit.skip('WPT conversion to ASCII tests', assert => {
  for (const test of toASCIITestData) {
    if (typeof test == 'string') continue;
    const { comment, input, output } = test;
    let name = `Parsing: <${ input }>`;
    if (comment) name += ` ${ comment }`;
    if (output === null) {
      assert.throws(() => new URL(`https://${ input }/x`), TypeError, name);
    } else {
      const url = new URL(`https://${ input }/x`);
      assert.same(url.host, output, name);
      assert.same(url.hostname, output, name);
      assert.same(url.pathname, '/x', name);
      assert.same(url.href, `https://${ output }/x`, name);
    }
  }
});
