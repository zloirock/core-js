import { withForeignRealm } from '../helpers/helpers.js';
import { GLOBAL } from '../helpers/constants.js';

QUnit.test('Uint8Array.prototype.setFromBase64', assert => {
  const { setFromBase64 } = Uint8Array.prototype;
  assert.isFunction(setFromBase64);
  assert.arity(setFromBase64, 1);
  assert.name(setFromBase64, 'setFromBase64');
  assert.looksNative(setFromBase64);
  if (GLOBAL.WebAssembly?.Memory) {
    const view = new Uint8Array(new GLOBAL.WebAssembly.Memory({ initial: 0 }).buffer);
    assert.deepEqual(view.setFromBase64(''), { read: 0, written: 0 }, 'empty WebAssembly memory');
  }
  if (GLOBAL.SharedArrayBuffer) {
    const shared = new Uint8Array(new GLOBAL.SharedArrayBuffer(2));
    assert.deepEqual(shared.setFromBase64('QUI='), { read: 4, written: 2 }, 'shared buffer');
    assert.arrayEqual(shared, [65, 66], 'shared data');
    const empty = new Uint8Array(new GLOBAL.SharedArrayBuffer(0));
    assert.deepEqual(empty.setFromBase64(''), { read: 0, written: 0 }, 'empty shared buffer');
  }

  const template = new Uint8Array([72, 101, 108, 108, 111, 32, 87, 111, 114, 108, 100, 0, 0, 0, 0, 0]);

  const array1 = new Uint8Array(16);
  const result1 = array1.setFromBase64('SGVsbG8gV29ybGQ=');

  assert.deepEqual(array1, template, 'proper result array #1');
  assert.deepEqual(result1, { read: 16, written: 11 }, 'proper result #1');

  assert.throws(() => setFromBase64.call(Array(16), 'SGVsbG8gV29ybGQ='), TypeError, "isn't generic, this #1");
  assert.throws(() => setFromBase64.call(new Int8Array(16), 'SGVsbG8gV29ybGQ='), TypeError, "isn't generic, this #2");

  const fake = Object.defineProperty([0, 0], Symbol.toStringTag, { value: 'Uint8Array' });
  assert.throws(() => setFromBase64.call(fake, 'Af8='), TypeError, 'rejects an object with an Uint8Array tag');
  const tagged = new Uint8Array(2);
  // typed arrays of old Firefox are not extensible
  if (Object.isExtensible(tagged)) {
    Object.defineProperty(tagged, Symbol.toStringTag, { get() { return assert.avoid(); } });
    setFromBase64.call(tagged, 'Af8=');
    assert.arrayEqual(tagged, [1, 255], 'ignores an own @@toStringTag');
  }
  withForeignRealm(foreign => {
    const array = new foreign.Uint8Array(2);
    setFromBase64.call(array, 'Af8=');
    assert.arrayEqual(array, [1, 255], 'accepts an Uint8Array from another realm');
  });
  assert.throws(() => new Uint8Array(16).setFromBase64(null), TypeError, "isn't generic, arg #1");
  assert.throws(() => new Uint8Array(16).setFromBase64(undefined), TypeError, "isn't generic, arg #2");
  assert.throws(() => new Uint8Array(16).setFromBase64(1234), TypeError, "isn't generic, arg #3");
  assert.throws(() => new Uint8Array(16).setFromBase64(Object('SGVsbG8gV29ybGQ=')), TypeError, "isn't generic, arg #4");
  assert.throws(() => new Uint8Array(16).setFromBase64('^'), SyntaxError, 'throws on invalid #1');
  assert.throws(() => new Uint8Array(16).setFromBase64('SGVsbG8gV29ybGQ=', null), TypeError, 'incorrect options argument #1');
  assert.throws(() => new Uint8Array(16).setFromBase64('SGVsbG8gV29ybGQ=', 1), TypeError, 'incorrect options argument #2');
  assert.throws(() => new Uint8Array(16).setFromBase64('SGVsbG8gV29ybGQ=', { alphabet: 'base32' }), TypeError, 'incorrect encoding');
  assert.throws(() => new Uint8Array(16).setFromBase64('SGVsbG8gV29ybGQ=', { lastChunkHandling: 'fff' }), TypeError, 'incorrect lastChunkHandling');

  if (Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Uint8Array.prototype), 'length')?.get) {
    const view = new Uint8Array(1);
    Object.defineProperty(view, 'length', { value: 0 });
    assert.deepEqual(view.setFromBase64('QQ=='), { read: 4, written: 1 }, 'ignores own length');
  }

  if (ArrayBuffer.prototype.transfer) {
    const array = new Uint8Array(16);
    array.buffer.transfer();

    assert.throws(() => array.setFromBase64('SGVsbG8gV29ybGQ='), TypeError, 'detached');

    const changing = new Uint8Array(1);
    const options = Object.defineProperty({}, 'lastChunkHandling', { get() {
      changing.buffer.transfer();
    } });
    assert.throws(() => changing.setFromBase64('QQ==', options), TypeError, 'detached while reading lastChunkHandling');
  }

  // Test262
  // Copyright 2024 Kevin Gibbons. All rights reserved.
  // This code is governed by the BSD license found in the https://github.com/tc39/test262/blob/main/LICENSE file.
  let target = new Uint8Array([255, 255, 255, 255]);
  let result = target.setFromBase64('x+/y');
  assert.same(result.read, 4);
  assert.same(result.written, 3);
  assert.arrayEqual(target, [199, 239, 242, 255]);

  target = new Uint8Array([255, 255, 255, 255]);
  result = target.setFromBase64('x+/y', { alphabet: 'base64' });
  assert.same(result.read, 4);
  assert.same(result.written, 3);
  assert.arrayEqual(target, [199, 239, 242, 255]);

  assert.throws(() => new Uint8Array([255, 255, 255, 255]).setFromBase64('x+/y', { alphabet: 'base64url' }), SyntaxError);

  target = new Uint8Array([255, 255, 255, 255]);
  result = target.setFromBase64('x-_y', { alphabet: 'base64url' });
  assert.same(result.read, 4);
  assert.same(result.written, 3);
  assert.arrayEqual(target, [199, 239, 242, 255]);

  assert.throws(() => new Uint8Array([255, 255, 255, 255]).setFromBase64('x-_y'), SyntaxError);
  assert.throws(() => new Uint8Array([255, 255, 255, 255]).setFromBase64('x-_y', { alphabet: 'base64' }), SyntaxError);

  [
    'Zm.9v',
    'Zm9v^',
    'Zg==&',
    'Z−==', // U+2212 'Minus Sign'
    'Z＋==', // U+FF0B 'Fullwidth Plus Sign'
    'Zg\u00A0==', // nbsp
    'Zg\u2009==', // thin space
    'Zg\u2028==', // line separator
  ].forEach(value => assert.throws(() => new Uint8Array([255, 255, 255, 255, 255]).setFromBase64(value), SyntaxError));

  target = new Uint8Array([255, 255, 255, 255, 255, 255]);
  result = target.setFromBase64('ZXhhZg==');
  assert.same(result.read, 8);
  assert.same(result.written, 4);
  assert.arrayEqual(target, [101, 120, 97, 102, 255, 255]);

  target = new Uint8Array([255, 255, 255, 255, 255, 255]);
  result = target.setFromBase64('ZXhhZg==', { lastChunkHandling: 'loose' });
  assert.same(result.read, 8);
  assert.same(result.written, 4);
  assert.arrayEqual(target, [101, 120, 97, 102, 255, 255]);

  target = new Uint8Array([255, 255, 255, 255, 255, 255]);
  result = target.setFromBase64('ZXhhZg==', { lastChunkHandling: 'stop-before-partial' });
  assert.same(result.read, 8);
  assert.same(result.written, 4);
  assert.arrayEqual(target, [101, 120, 97, 102, 255, 255]);

  target = new Uint8Array([255, 255, 255, 255, 255, 255]);
  result = target.setFromBase64('ZXhhZg==', { lastChunkHandling: 'strict' });
  assert.same(result.read, 8);
  assert.same(result.written, 4);
  assert.arrayEqual(target, [101, 120, 97, 102, 255, 255]);

  // no padding
  target = new Uint8Array([255, 255, 255, 255, 255, 255]);
  result = target.setFromBase64('ZXhhZg');
  assert.same(result.read, 6);
  assert.same(result.written, 4);
  assert.arrayEqual(target, [101, 120, 97, 102, 255, 255]);

  target = new Uint8Array([255, 255, 255, 255, 255, 255]);
  result = target.setFromBase64('ZXhhZg', { lastChunkHandling: 'loose' });
  assert.same(result.read, 6);
  assert.same(result.written, 4);
  assert.arrayEqual(target, [101, 120, 97, 102, 255, 255]);

  target = new Uint8Array([255, 255, 255, 255, 255, 255]);
  result = target.setFromBase64('ZXhhZg', { lastChunkHandling: 'stop-before-partial' });
  assert.same(result.read, 4);
  assert.same(result.written, 3);
  assert.arrayEqual(target, [101, 120, 97, 255, 255, 255]);

  assert.throws(() => new Uint8Array([255, 255, 255, 255, 255, 255]).setFromBase64('ZXhhZg', { lastChunkHandling: 'strict' }), SyntaxError);

  // non-zero padding bits
  target = new Uint8Array([255, 255, 255, 255, 255, 255]);
  result = target.setFromBase64('ZXhhZh==');
  assert.same(result.read, 8);
  assert.same(result.written, 4);
  assert.arrayEqual(target, [101, 120, 97, 102, 255, 255]);

  target = new Uint8Array([255, 255, 255, 255, 255, 255]);
  result = target.setFromBase64('ZXhhZh==', { lastChunkHandling: 'loose' });
  assert.same(result.read, 8);
  assert.same(result.written, 4);
  assert.arrayEqual(target, [101, 120, 97, 102, 255, 255]);

  target = new Uint8Array([255, 255, 255, 255, 255, 255]);
  result = target.setFromBase64('ZXhhZh==', { lastChunkHandling: 'stop-before-partial' });
  assert.same(result.read, 8);
  assert.same(result.written, 4);
  assert.arrayEqual(target, [101, 120, 97, 102, 255, 255]);

  assert.throws(() => new Uint8Array([255, 255, 255, 255, 255, 255]).setFromBase64('ZXhhZh==', { lastChunkHandling: 'strict' }), SyntaxError);

  // non-zero padding bits, no padding
  target = new Uint8Array([255, 255, 255, 255, 255, 255]);
  result = target.setFromBase64('ZXhhZh');
  assert.same(result.read, 6);
  assert.same(result.written, 4);
  assert.arrayEqual(target, [101, 120, 97, 102, 255, 255]);

  target = new Uint8Array([255, 255, 255, 255, 255, 255]);
  result = target.setFromBase64('ZXhhZh', { lastChunkHandling: 'loose' });
  assert.same(result.read, 6);
  assert.same(result.written, 4);
  assert.arrayEqual(target, [101, 120, 97, 102, 255, 255]);

  target = new Uint8Array([255, 255, 255, 255, 255, 255]);
  result = target.setFromBase64('ZXhhZh', { lastChunkHandling: 'stop-before-partial' });
  assert.same(result.read, 4);
  assert.same(result.written, 3);
  assert.arrayEqual(target, [101, 120, 97, 255, 255, 255]);

  assert.throws(() => new Uint8Array([255, 255, 255, 255, 255, 255]).setFromBase64('ZXhhZh', { lastChunkHandling: 'strict' }), SyntaxError);

  // partial padding
  assert.throws(() => new Uint8Array([255, 255, 255, 255, 255, 255]).setFromBase64('ZXhhZg='), SyntaxError);
  assert.throws(() => new Uint8Array([255, 255, 255, 255, 255, 255]).setFromBase64('ZXhhZg=', { lastChunkHandling: 'loose' }), SyntaxError);

  target = new Uint8Array([255, 255, 255, 255, 255, 255]);
  result = target.setFromBase64('ZXhhZg=', { lastChunkHandling: 'stop-before-partial' });
  assert.same(result.read, 4);
  assert.same(result.written, 3);
  assert.arrayEqual(target, [101, 120, 97, 255, 255, 255]);

  assert.throws(() => new Uint8Array([255, 255, 255, 255, 255, 255]).setFromBase64('ZXhhZg=', { lastChunkHandling: 'strict' }), SyntaxError);

  // excess padding
  assert.throws(() => new Uint8Array([255, 255, 255, 255, 255, 255]).setFromBase64('ZXhhZg==='), SyntaxError);
  assert.throws(() => new Uint8Array([255, 255, 255, 255, 255, 255]).setFromBase64('ZXhhZg===', { lastChunkHandling: 'loose' }), SyntaxError);
  assert.throws(() => new Uint8Array([255, 255, 255, 255, 255, 255]).setFromBase64('ZXhhZg===', { lastChunkHandling: 'stop-before-partial' }), SyntaxError);
  assert.throws(() => new Uint8Array([255, 255, 255, 255, 255, 255]).setFromBase64('ZXhhZg===', { lastChunkHandling: 'strict' }), SyntaxError);

  // standard test vectors from https://datatracker.ietf.org/doc/html/rfc4648#section-10
  [
    ['', []],
    ['Zg==', [102]],
    ['Zm8=', [102, 111]],
    ['Zm9v', [102, 111, 111]],
    ['Zm9vYg==', [102, 111, 111, 98]],
    ['Zm9vYmE=', [102, 111, 111, 98, 97]],
    ['Zm9vYmFy', [102, 111, 111, 98, 97, 114]],
  ].forEach(([string, bytes]) => {
    const allFF = [255, 255, 255, 255, 255, 255, 255, 255];
    target = new Uint8Array(allFF);
    result = target.setFromBase64(string);
    assert.same(result.read, string.length);
    assert.same(result.written, bytes.length);

    const expected = bytes.concat(allFF.slice(bytes.length));
    assert.arrayEqual(target, expected, `decoding ${ string }`);
  });

  const base = new Uint8Array([255, 255, 255, 255, 255, 255, 255]);
  const subarray = base.subarray(2, 5);

  result = subarray.setFromBase64('Zm9vYmFy');
  assert.same(result.read, 4);
  assert.same(result.written, 3);
  assert.arrayEqual(subarray, [102, 111, 111]);
  assert.arrayEqual(base, [255, 255, 102, 111, 111, 255, 255]);

  // buffer too small
  target = new Uint8Array([255, 255, 255, 255, 255]);
  result = target.setFromBase64('Zm9vYmFy');
  assert.same(result.read, 4);
  assert.same(result.written, 3);
  assert.arrayEqual(target, [102, 111, 111, 255, 255]);

  // buffer too small, padded
  target = new Uint8Array([255, 255, 255, 255]);
  result = target.setFromBase64('Zm9vYmE=');
  assert.same(result.read, 4);
  assert.same(result.written, 3);
  assert.arrayEqual(target, [102, 111, 111, 255]);

  // buffer exact
  target = new Uint8Array([255, 255, 255, 255, 255, 255]);
  result = target.setFromBase64('Zm9vYmFy');
  assert.same(result.read, 8);
  assert.same(result.written, 6);
  assert.arrayEqual(target, [102, 111, 111, 98, 97, 114]);

  // buffer exact, padded
  target = new Uint8Array([255, 255, 255, 255, 255]);
  result = target.setFromBase64('Zm9vYmE=');
  assert.same(result.read, 8);
  assert.same(result.written, 5);
  assert.arrayEqual(target, [102, 111, 111, 98, 97]);

  // buffer exact, not padded
  target = new Uint8Array([255, 255, 255, 255, 255]);
  result = target.setFromBase64('Zm9vYmE');
  assert.same(result.read, 7);
  assert.same(result.written, 5);
  assert.arrayEqual(target, [102, 111, 111, 98, 97]);

  // buffer exact, padded, stop-before-partial
  target = new Uint8Array([255, 255, 255, 255, 255]);
  result = target.setFromBase64('Zm9vYmE=', { lastChunkHandling: 'stop-before-partial' });
  assert.same(result.read, 8);
  assert.same(result.written, 5);
  assert.arrayEqual(target, [102, 111, 111, 98, 97]);

  // buffer exact, not padded, stop-before-partial
  target = new Uint8Array([255, 255, 255, 255, 255]);
  result = target.setFromBase64('Zm9vYmE', { lastChunkHandling: 'stop-before-partial' });
  assert.same(result.read, 4);
  assert.same(result.written, 3);
  assert.arrayEqual(target, [102, 111, 111, 255, 255]);

  // buffer too large
  target = new Uint8Array([255, 255, 255, 255, 255, 255, 255]);
  result = target.setFromBase64('Zm9vYmFy');
  assert.same(result.read, 8);
  assert.same(result.written, 6);
  assert.arrayEqual(target, [102, 111, 111, 98, 97, 114, 255]);

  [
    ['Z g==', 'space'],
    ['Z\tg==', 'tab'],
    ['Z\u000Ag==', 'LF'],
    ['Z\u000Cg==', 'FF'],
    ['Z\u000Dg==', 'CR'],
  ].forEach(([string, name]) => {
    target = new Uint8Array([255, 255, 255]);
    result = target.setFromBase64(string);
    assert.same(result.read, 5);
    assert.same(result.written, 1);
    assert.arrayEqual(target, [102, 255, 255], `ascii whitespace: ${ name }`);
  });

  target = new Uint8Array([255, 255, 255, 255, 255]);
  assert.throws(() => target.setFromBase64('MjYyZm.9v'), SyntaxError, 'illegal character in second chunk');
  assert.arrayEqual(target, [50, 54, 50, 255, 255], 'decoding from MjYyZm.9v should only write the valid chunks');

  target = new Uint8Array([255, 255, 255, 255, 255]);
  assert.throws(() => target.setFromBase64('MjYyZg', { lastChunkHandling: 'strict' }), SyntaxError, 'padding omitted with lastChunkHandling: strict');
  assert.arrayEqual(target, [50, 54, 50, 255, 255], 'decoding from MjYyZg should only write the valid chunks');

  target = new Uint8Array([255, 255, 255, 255, 255]);
  assert.throws(() => target.setFromBase64('MjYyZg==='), SyntaxError, 'extra characters after padding');
  assert.arrayEqual(target, [50, 54, 50, 255, 255], 'decoding from MjYyZg=== should not write the last chunk because it has extra padding');

  target = new Uint8Array([255, 255, 255, 255, 255]);
  assert.throws(() => target.setFromBase64('a'), SyntaxError, 'throws error on incorrect length of base64 string');
});

QUnit.test('Uint8Array.prototype.setFromBase64, trailing whitespace', assert => {
  assert.deepEqual(new Uint8Array(4).setFromBase64('Zm9v\n'), { read: 5, written: 3 }, 'after a full chunk with space left');
  assert.deepEqual(new Uint8Array(3).setFromBase64('Zm9v\n'), { read: 4, written: 3 }, 'after a full chunk that fills the target');
  assert.deepEqual(new Uint8Array(4).setFromBase64('\n'), { read: 1, written: 0 }, 'whitespace only');
  assert.deepEqual(new Uint8Array(8).setFromBase64('Zm9vYg==\n'), { read: 9, written: 4 }, 'after padding');
});

QUnit.test('Uint8Array.prototype.setFromBase64, last chunk that fits', assert => {
  // https://github.com/tc39/test262/pull/4605
  for (const lastChunkHandling of ['loose', 'strict', 'stop-before-partial']) {
    const target = new Uint8Array(3);
    assert.deepEqual(target.setFromBase64('Zm9v#', { lastChunkHandling }), { read: 4, written: 3 }, lastChunkHandling);
    assert.arrayEqual(target, [102, 111, 111], lastChunkHandling);
  }

  const target = new Uint8Array([0, 0, 0, 255]);
  const strict = { lastChunkHandling: 'strict' };
  assert.deepEqual(target.setFromBase64('Zm9vAAA', strict), { read: 4, written: 3 }, 'the next chunk cannot fit');
  assert.arrayEqual(target, [102, 111, 111, 255], 'only the complete chunk is written');
  assert.throws(() => target.setFromBase64('Zm9vAA#', strict), SyntaxError, 'invalid character before the stopping point');
});

if (typeof ArrayBuffer.prototype.resize == 'function') QUnit.test('Uint8Array.prototype.setFromBase64, resizable buffers', assert => {
  // https://issues.chromium.org/issues/454630441
  const rab = new ArrayBuffer(6, { maxByteLength: 12 });
  const tracking = new Uint8Array(rab);
  const fixed = new Uint8Array(rab, 0, 6);
  for (const array of [tracking, fixed]) {
    array.fill(0);
    assert.deepEqual(array.setFromBase64('Zm9vYmFy'), { read: 8, written: 6 }, 'RAB result');
    assert.arrayEqual(array, [102, 111, 111, 98, 97, 114], 'RAB bytes');
  }
  rab.resize(3);
  assert.deepEqual(tracking.setFromBase64('Zm9vYmFy'), { read: 4, written: 3 }, 'shrunk RAB result');
  assert.arrayEqual(tracking, [102, 111, 111], 'shrunk RAB bytes');
  rab.resize(12);
  assert.deepEqual(tracking.setFromBase64('Zm9vYmFyZm9vYmFy'), { read: 16, written: 12 }, 'grown RAB result');
  assert.arrayEqual(tracking, [102, 111, 111, 98, 97, 114, 102, 111, 111, 98, 97, 114], 'grown RAB bytes');
  assert.deepEqual(fixed.setFromBase64('Zm9vYmFyZm9vYmFy'), { read: 8, written: 6 }, 'fixed-length view after growth');
});

if (typeof ArrayBuffer.prototype.resize == 'function') QUnit.test('Uint8Array.prototype.setFromBase64, resize while reading options', assert => {
  const buffer = new ArrayBuffer(6, { maxByteLength: 6 });
  const target = new Uint8Array(buffer);
  const input = 'Zm9vYmFy';
  const shrink = Object.defineProperty({}, 'alphabet', { get: () => buffer.resize(3) });
  const grow = Object.defineProperty({}, 'lastChunkHandling', { get: () => buffer.resize(6) });

  assert.deepEqual(target.setFromBase64(input, shrink), { read: 4, written: 3 }, 'shrink in alphabet');
  assert.deepEqual(target.setFromBase64(input, grow), { read: 8, written: 6 }, 'grow in lastChunkHandling');
  assert.arrayEqual(target, [102, 111, 111, 98, 97, 114], 'bytes after growth');
});
