import { withForeignRealm } from '../helpers/helpers.js';
import { GLOBAL } from '../helpers/constants.js';

QUnit.test('Uint8Array.prototype.setFromHex', assert => {
  const { setFromHex } = Uint8Array.prototype;
  assert.isFunction(setFromHex);
  assert.arity(setFromHex, 1);
  assert.name(setFromHex, 'setFromHex');
  assert.looksNative(setFromHex);
  if (GLOBAL.WebAssembly?.Memory) {
    const view = new Uint8Array(new GLOBAL.WebAssembly.Memory({ initial: 0 }).buffer);
    assert.deepEqual(view.setFromHex(''), { read: 0, written: 0 }, 'empty WebAssembly memory');
  }
  if (GLOBAL.SharedArrayBuffer) {
    const shared = new Uint8Array(new GLOBAL.SharedArrayBuffer(2));
    assert.deepEqual(shared.setFromHex('4142'), { read: 4, written: 2 }, 'shared buffer');
    assert.arrayEqual(shared, [65, 66], 'shared data');
    const empty = new Uint8Array(new GLOBAL.SharedArrayBuffer(0));
    assert.deepEqual(empty.setFromHex(''), { read: 0, written: 0 }, 'empty shared buffer');
  }

  const array1 = new Uint8Array(11);
  const result1 = array1.setFromHex('48656c6c6f20576f726c64');

  assert.deepEqual(array1, new Uint8Array([72, 101, 108, 108, 111, 32, 87, 111, 114, 108, 100]), 'array #1');
  assert.deepEqual(result1, { read: 22, written: 11 }, 'result #1');

  const array2 = new Uint8Array(10);
  const result2 = array2.setFromHex('48656c6c6f20576f726c64');

  assert.deepEqual(array2, new Uint8Array([72, 101, 108, 108, 111, 32, 87, 111, 114, 108]), 'array #2');
  assert.deepEqual(result2, { read: 20, written: 10 }, 'result #2');

  const array3 = new Uint8Array(12);
  const result3 = array3.setFromHex('48656c6c6f20576f726c64');

  assert.deepEqual(array3, new Uint8Array([72, 101, 108, 108, 111, 32, 87, 111, 114, 108, 100, 0]), 'array #3');
  assert.deepEqual(result3, { read: 22, written: 11 }, 'result #3');

  const array4 = new Uint8Array(11);

  assert.throws(() => array4.setFromHex('4865gc6c6f20576f726c64'), SyntaxError, 'throws on invalid #1');
  assert.deepEqual(array4, new Uint8Array([72, 101, 0, 0, 0, 0, 0, 0, 0, 0, 0]), 'array #4');

  // Line terminators embedded in hex string should not cause incorrect byte writes
  const array4a = new Uint8Array(3);
  assert.throws(() => array4a.setFromHex('ab\n\ncd'), SyntaxError, 'throws on line terminators');
  assert.deepEqual(array4a, new Uint8Array([171, 0, 0]), 'only first byte written before line terminator');

  if (Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Uint8Array.prototype), 'length')?.get) {
    const view = new Uint8Array(1);
    Object.defineProperty(view, 'length', { value: 0 });
    assert.deepEqual(view.setFromHex('41'), { read: 2, written: 1 }, 'ignores own length');
  }

  if (ArrayBuffer.prototype.transfer) {
    const array5 = new Uint8Array(11);
    array5.buffer.transfer();

    assert.throws(() => array5.setFromHex('48656c6c6f20576f726c64'), TypeError, 'detached');
  }

  const arrayEmpty = new Uint8Array(4);
  const resultEmpty = arrayEmpty.setFromHex('');

  assert.deepEqual(arrayEmpty, new Uint8Array([0, 0, 0, 0]), 'array empty string test');
  assert.deepEqual(resultEmpty, { read: 0, written: 0 }, 'result empty string test');

  const empty = new Uint8Array(0);
  assert.deepEqual(empty.setFromHex('?!'), { read: 0, written: 0 }, 'empty target ignores invalid pairs');
  assert.throws(() => empty.setFromHex('a'), SyntaxError, 'length is checked even for an empty target');

  const short = new Uint8Array(1);
  const input = 'aB?!';
  const { prototype } = GLOBAL.RegExp;
  const { exec } = prototype;
  let checkedTail = false;
  let shortResult;
  try {
    prototype.exec = function (string) {
      if (string === input && this.lastIndex >= 2) checkedTail = true;
      return exec.call(this, string);
    };
    shortResult = short.setFromHex(input);
  } finally {
    prototype.exec = exec;
  }
  assert.false(checkedTail, 'does not match pairs after the target is full');
  assert.deepEqual(shortResult, { read: 2, written: 1 });
  assert.arrayEqual(short, [0xAB]);

  // Should not throw an error on length-tracking views over ResizableArrayBuffer
  // https://issues.chromium.org/issues/454630441
  assert.notThrows(() => {
    const rab = new ArrayBuffer(16, { maxByteLength: 1024 });
    new Uint8Array(rab).setFromHex('cafed00d');
  }, 'not throw an error on ResizableArrayBuffer');

  assert.throws(() => setFromHex.call(Array(11), '48656c6c6f20576f726c64'), TypeError, "isn't generic, this #1");
  assert.throws(() => setFromHex.call(new Int8Array(11), '48656c6c6f20576f726c64'), TypeError, "isn't generic, this #2");

  const fake = Object.defineProperty([0, 0], Symbol.toStringTag, { value: 'Uint8Array' });
  assert.throws(() => setFromHex.call(fake, '01ff'), TypeError, 'rejects an object with an Uint8Array tag');
  const tagged = new Uint8Array(2);
  // typed arrays of old Firefox are not extensible
  if (Object.isExtensible(tagged)) {
    Object.defineProperty(tagged, Symbol.toStringTag, { get() { return assert.avoid(); } });
    setFromHex.call(tagged, '01ff');
    assert.arrayEqual(tagged, [1, 255], 'ignores an own @@toStringTag');
  }
  withForeignRealm(foreign => {
    const array = new foreign.Uint8Array(2);
    setFromHex.call(array, '01ff');
    assert.arrayEqual(array, [1, 255], 'accepts an Uint8Array from another realm');
  });
  assert.throws(() => new Uint8Array(11).setFromHex(null), TypeError, "isn't generic, arg #1");
  assert.throws(() => new Uint8Array(11).setFromHex(undefined), TypeError, "isn't generic, arg #2");
  assert.throws(() => new Uint8Array(11).setFromHex(1234), TypeError, "isn't generic, arg #3");
  assert.throws(() => new Uint8Array(11).setFromHex(Object('48656c6c6f20576f726c64')), TypeError, "isn't generic, arg #4");
  assert.throws(() => new Uint8Array(11).setFromHex('48656c6c6f20576f726c641'), SyntaxError, 'throws on invalid #2');
  assert.throws(() => new Uint8Array(11).setFromHex('48656c6c6f20576f726c64 '), SyntaxError, 'throws on invalid #3');
  assert.throws(() => new Uint8Array(11).setFromHex('48656c6c6f20576f726c64\n'), SyntaxError, 'throws on invalid #4');

  // Test262
  // Copyright 2024 Kevin Gibbons. All rights reserved.
  // This code is governed by the BSD license found in the https://github.com/tc39/test262/blob/main/LICENSE file.
  [
    'a.a',
    'aa^',
    'a a',
    'a\ta',
    'a\u000Aa',
    'a\u000Ca',
    'a\u000Da',
    'a\u00A0a', // nbsp
    'a\u2009a', // thin space
    'a\u2028a', // line separator
  ].forEach(value => assert.throws(() => new Uint8Array([255, 255, 255, 255, 255]).setFromHex(value), SyntaxError));

  [
    ['', []],
    ['66', [102]],
    ['666f', [102, 111]],
    ['666F', [102, 111]],
    ['666f6f', [102, 111, 111]],
    ['666F6f', [102, 111, 111]],
    ['666f6f62', [102, 111, 111, 98]],
    ['666f6f6261', [102, 111, 111, 98, 97]],
    ['666f6f626172', [102, 111, 111, 98, 97, 114]],
  ].forEach(([string, bytes]) => {
    const allFF = [255, 255, 255, 255, 255, 255, 255, 255];
    const target = new Uint8Array(allFF);
    const result = target.setFromHex(string);
    assert.same(result.read, string.length);
    assert.same(result.written, bytes.length);

    const expected = bytes.concat(allFF.slice(bytes.length));
    assert.arrayEqual(target, expected, `decoding ${ string }`);
  });

  const base = new Uint8Array([255, 255, 255, 255, 255, 255, 255]);
  const subarray = base.subarray(2, 5);

  let result = subarray.setFromHex('aabbcc');
  assert.same(result.read, 6);
  assert.same(result.written, 3);
  assert.arrayEqual(subarray, [170, 187, 204]);
  assert.arrayEqual(base, [255, 255, 170, 187, 204, 255, 255]);

  // buffer too small
  let target = new Uint8Array([255, 255]);
  result = target.setFromHex('aabbcc');
  assert.same(result.read, 4);
  assert.same(result.written, 2);
  assert.arrayEqual(target, [170, 187]);

  // buffer exact
  target = new Uint8Array([255, 255, 255]);
  result = target.setFromHex('aabbcc');
  assert.same(result.read, 6);
  assert.same(result.written, 3);
  assert.arrayEqual(target, [170, 187, 204]);

  // buffer too large
  target = new Uint8Array([255, 255, 255, 255]);
  result = target.setFromHex('aabbcc');
  assert.same(result.read, 6);
  assert.same(result.written, 3);
  assert.arrayEqual(target, [170, 187, 204, 255]);

  [
    'aaa ',
    'aaag',
  ].forEach(value => {
    target = new Uint8Array([255, 255, 255, 255, 255]);
    assert.throws(() => target.setFromHex(value), SyntaxError);
    assert.arrayEqual(target, [170, 255, 255, 255, 255], `decoding from ${ value }`);
  });

  target = new Uint8Array([255, 255, 255, 255, 255]);
  assert.throws(() => target.setFromHex('aaa'), SyntaxError);
  assert.arrayEqual(target, [255, 255, 255, 255, 255], 'when length is odd no data is written');
});
