import { withForeignRealm } from '../helpers/helpers.js';
import { GLOBAL } from '../helpers/constants.js';

QUnit.test('Uint8Array.prototype.toBase64', assert => {
  const { toBase64 } = Uint8Array.prototype;
  assert.isFunction(toBase64);
  assert.arity(toBase64, 0);
  assert.name(toBase64, 'toBase64');
  assert.looksNative(toBase64);

  const array = new Uint8Array([72, 101, 108, 108, 111, 32, 87, 111, 114, 108, 100]);

  assert.same(array.toBase64(), 'SGVsbG8gV29ybGQ=', 'proper result');
  if (GLOBAL.WebAssembly?.Memory) {
    assert.same(new Uint8Array(new GLOBAL.WebAssembly.Memory({ initial: 0 }).buffer).toBase64(), '', 'empty WebAssembly memory');
  }
  if (GLOBAL.SharedArrayBuffer) {
    const shared = new Uint8Array(new GLOBAL.SharedArrayBuffer(2));
    shared.set([65, 66]);
    assert.same(shared.toBase64(), 'QUI=', 'shared buffer');
    assert.same(new Uint8Array(new GLOBAL.SharedArrayBuffer(0)).toBase64(), '', 'empty shared buffer');
  }
  assert.same(array.toBase64({ alphabet: 'base64' }), 'SGVsbG8gV29ybGQ=', 'proper result, base64');
  assert.same(array.toBase64({ alphabet: 'base64url' }), 'SGVsbG8gV29ybGQ=', 'proper result, base64url');
  assert.same(array.toBase64({ omitPadding: true }), 'SGVsbG8gV29ybGQ', 'proper result');
  assert.same(array.toBase64({ omitPadding: false }), 'SGVsbG8gV29ybGQ=', 'proper result');

  assert.throws(() => array.toBase64(null), TypeError, 'incorrect options argument #1');
  assert.throws(() => array.toBase64(1), TypeError, 'incorrect options argument #2');

  assert.throws(() => array.toBase64({ alphabet: 'base32' }), TypeError, 'incorrect encoding');

  assert.same(new Uint8Array([215, 111, 247]).toBase64(), '12/3', 'encoding #1');
  assert.same(new Uint8Array([215, 111, 247]).toBase64({ alphabet: 'base64' }), '12/3', 'encoding #2');
  assert.same(new Uint8Array([215, 111, 247]).toBase64({ alphabet: 'base64url' }), '12_3', 'encoding #3');
  assert.same(new Uint8Array([215, 111, 183]).toBase64(), '12+3', 'encoding #4');
  assert.same(new Uint8Array([215, 111, 183]).toBase64({ alphabet: 'base64' }), '12+3', 'encoding #5');
  assert.same(new Uint8Array([215, 111, 183]).toBase64({ alphabet: 'base64url' }), '12-3', 'encoding #6');

  if (Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Uint8Array.prototype), 'length')?.get) {
    const view = new Uint8Array([65]);
    Object.defineProperty(view, 'length', { value: 0 });
    assert.same(view.toBase64(), 'QQ==', 'ignores own length');
  }

  if (ArrayBuffer.prototype.transfer) {
    const array2 = new Uint8Array([72, 101, 108, 108, 111, 32, 87, 111, 114, 108, 100]);
    array2.buffer.transfer();

    assert.throws(() => array2.toBase64(), TypeError, 'detached');

    const changing = new Uint8Array(1);
    const options = Object.defineProperty({}, 'omitPadding', { get() {
      changing.buffer.transfer();
    } });
    assert.throws(() => changing.toBase64(options), TypeError, 'detached while reading omitPadding');
  }

  assert.throws(() => toBase64.call(null), TypeError, "isn't generic #1");
  assert.throws(() => toBase64.call(undefined), TypeError, "isn't generic #2");
  assert.throws(() => toBase64.call(new Int16Array([1])), TypeError, "isn't generic #3");
  assert.throws(() => toBase64.call([1]), TypeError, "isn't generic #4");

  assert.throws(() => toBase64.call(Object.defineProperty([1], Symbol.toStringTag, { value: 'Uint8Array' })), TypeError, 'rejects an object with an Uint8Array tag');
  const tagged = new Uint8Array([1, 255]);
  // typed arrays of old Firefox are not extensible
  if (Object.isExtensible(tagged)) {
    Object.defineProperty(tagged, Symbol.toStringTag, { get() { return assert.avoid(); } });
    assert.same(toBase64.call(tagged), 'Af8=', 'ignores an own @@toStringTag');
  }
  withForeignRealm(foreign => {
    assert.same(toBase64.call(new foreign.Uint8Array([1, 255])), 'Af8=', 'accepts an Uint8Array from another realm');
  });

  // Test262
  // Copyright 2024 Kevin Gibbons. All rights reserved.
  // This code is governed by the BSD license found in the https://github.com/tc39/test262/blob/main/LICENSE file.
  assert.same(new Uint8Array([199, 239, 242]).toBase64(), 'x+/y');
  assert.same(new Uint8Array([199, 239, 242]).toBase64({ alphabet: 'base64' }), 'x+/y');
  assert.same(new Uint8Array([199, 239, 242]).toBase64({ alphabet: 'base64url' }), 'x-_y');
  assert.throws(() => new Uint8Array([199, 239, 242]).toBase64({ alphabet: 'other' }), TypeError);

  // works with default alphabet
  assert.same(new Uint8Array([199, 239]).toBase64(), 'x+8=');
  assert.same(new Uint8Array([199, 239]).toBase64({ omitPadding: false }), 'x+8=');
  assert.same(new Uint8Array([199, 239]).toBase64({ omitPadding: true }), 'x+8');
  assert.same(new Uint8Array([255]).toBase64({ omitPadding: true }), '/w');

  // works with base64url alphabet
  assert.same(new Uint8Array([199, 239]).toBase64({ alphabet: 'base64url' }), 'x-8=');
  assert.same(new Uint8Array([199, 239]).toBase64({ alphabet: 'base64url', omitPadding: false }), 'x-8=');
  assert.same(new Uint8Array([199, 239]).toBase64({ alphabet: 'base64url', omitPadding: true }), 'x-8');
  assert.same(new Uint8Array([255]).toBase64({ alphabet: 'base64url', omitPadding: true }), '_w');

  // performs ToBoolean on the argument
  assert.same(new Uint8Array([255]).toBase64({ omitPadding: 0 }), '/w==');
  assert.same(new Uint8Array([255]).toBase64({ omitPadding: 1 }), '/w');
});

if (typeof ArrayBuffer.prototype.resize == 'function') QUnit.test('Uint8Array.prototype.toBase64, resizable buffers', assert => {
  // https://issues.chromium.org/issues/454630441
  const rab = new ArrayBuffer(6, { maxByteLength: 12 });
  const tracking = new Uint8Array(rab);
  const fixed = new Uint8Array(rab, 1, 4);
  tracking.set([102, 111, 111, 98, 97, 114]);
  assert.same(tracking.toBase64(), 'Zm9vYmFy', 'length-tracking RAB');
  assert.same(fixed.toBase64(), 'b29iYQ==', 'fixed-length RAB with an offset');
  rab.resize(3);
  assert.same(tracking.toBase64(), 'Zm9v', 'shrunk RAB');
  rab.resize(6);
  assert.same(tracking.toBase64(), 'Zm9vAAAA', 'grown RAB');
  assert.same(fixed.toBase64(), 'b28AAA==', 'fixed-length view after growth');
});
