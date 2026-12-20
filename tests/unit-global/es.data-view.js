import V8_VERSION from 'core-js-pure/internals/environment-v8-version';
import { DESCRIPTORS, NATIVE, NODE } from '../helpers/constants.js';
import { nativeSubclass } from '../helpers/helpers.js';

QUnit.test('DataView', assert => {
  assert.same(DataView, Object(DataView), 'is object'); // in Safari 5 typeof DataView is 'object'
  assert.arity(DataView, 1);
  if (NATIVE) assert.name(DataView, 'DataView'); // Safari 5 bug
  if (NATIVE) assert.looksNative(DataView); // Safari 5 bug
  let dataview = new DataView(new ArrayBuffer(8));
  // old WebKit has no own `constructor` on the native `DataView.prototype`, so it's checked on an instance
  assert.same(dataview.constructor, DataView, '#constructor');
  assert.same(dataview.byteOffset, 0, '#byteOffset, passed buffer');
  assert.same(dataview.byteLength, 8, '#byteLength, passed buffer');
  dataview = new DataView(new ArrayBuffer(16), 8);
  assert.same(dataview.byteOffset, 8, '#byteOffset, passed buffer and byteOffset');
  assert.same(dataview.byteLength, 8, '#byteLength, passed buffer and byteOffset');
  dataview = new DataView(new ArrayBuffer(24), 8, 8);
  assert.same(dataview.byteOffset, 8, '#byteOffset, passed buffer, byteOffset and length');
  assert.same(dataview.byteLength, 8, '#byteLength, passed buffer, byteOffset and length');
  if (NATIVE) {
    // fails in IE / MS Edge
    dataview = new DataView(new ArrayBuffer(8), undefined);
    assert.same(dataview.byteOffset, 0, '#byteOffset, passed buffer and undefined');
    assert.same(dataview.byteLength, 8, '#byteLength, passed buffer and undefined');
    // fails in IE / MS Edge
    dataview = new DataView(new ArrayBuffer(16), 8, undefined);
    assert.same(dataview.byteOffset, 8, '#byteOffset, passed buffer, byteOffset and undefined');
    assert.same(dataview.byteLength, 8, '#byteLength, passed buffer, byteOffset and undefined');
    // fails in IE10
    dataview = new DataView(new ArrayBuffer(8), 8);
    assert.same(dataview.byteOffset, 8, '#byteOffset, passed buffer and byteOffset with buffer length');
    assert.same(dataview.byteLength, 0, '#byteLength, passed buffer and byteOffset with buffer length');
    // TypeError in IE + FF bug - TypeError instead of RangeError
    assert.throws(() => new DataView(new ArrayBuffer(8), -1), RangeError, 'If offset < 0, throw a RangeError exception');
    assert.throws(() => new DataView(new ArrayBuffer(8), 16), RangeError, 'If offset > bufferByteLength, throw a RangeError exception');
    assert.throws(() => new DataView(new ArrayBuffer(24), 8, 24), RangeError, 'If offset+newByteLength > bufferByteLength, throw a RangeError exception');
    assert.throws(() => new DataView(new ArrayBuffer(8), 0, -1), RangeError, 'negative byteLength throws RangeError');
    // Android ~ 4.0
    assert.throws(() => DataView(1), TypeError, 'throws without `new`');
  } else {
    // FF bug - TypeError instead of RangeError
    assert.throws(() => new DataView(new ArrayBuffer(8), -1), 'If offset < 0, throw a RangeError exception');
    assert.throws(() => new DataView(new ArrayBuffer(8), 16), 'If offset > bufferByteLength, throw a RangeError exception');
    assert.throws(() => new DataView(new ArrayBuffer(24), 8, 24), 'If offset+newByteLength > bufferByteLength, throw a RangeError exception');
    // V8 ~ Chrome 50-53, NodeJS 6: a native `DataView` accepts a negative `byteLength`
    assert.throws(() => new DataView(new ArrayBuffer(8), 0, -1), 'negative byteLength throws');
  }
  // V8 ~ Chrome 50-53, NodeJS 6: a native `DataView` rejects a non-integer `byteOffset`
  dataview = new DataView(new ArrayBuffer(8), 1.5);
  assert.same(dataview.byteOffset, 1, '#byteOffset, fractional byteOffset');
  assert.same(dataview.byteLength, 7, '#byteLength, fractional byteOffset');
  dataview = new DataView(new ArrayBuffer(8), NaN, 2.5);
  assert.same(dataview.byteOffset, 0, '#byteOffset, NaN byteOffset');
  assert.same(dataview.byteLength, 2, '#byteLength, fractional byteLength');
  for (const value of [-0, -0.5]) {
    dataview = new DataView(new ArrayBuffer(8), value);
    assert.same(dataview.byteOffset, 0, '#byteOffset, negative zero or fraction without length');
    assert.same(dataview.byteLength, 8, '#byteLength, negative zero or fraction without length');
    dataview = new DataView(new ArrayBuffer(8), value, value);
    assert.same(dataview.byteOffset, 0, '#byteOffset, negative zero or fraction');
    assert.same(dataview.byteLength, 0, '#byteLength, negative zero or fraction');
  }
  // Old WebKit and SpiderMonkey convert the length before checking the offset.
  if (NODE || V8_VERSION) {
    const length = { valueOf() { assert.avoid(); } };
    assert.throws(() => new DataView(new ArrayBuffer(8), 9, length), RangeError, 'offset is checked before length');
  }
  let converted = false;
  assert.throws(() => new DataView({}, { valueOf() { return converted = true; } }), 'non-ArrayBuffer argument with byteOffset');
  assert.false(converted, 'the buffer is checked before the conversion of arguments');
  if (nativeSubclass) {
    const Subclass = nativeSubclass(DataView);
    assert.true(new Subclass(new ArrayBuffer(8)) instanceof Subclass, 'correct subclassing with native classes #1');
    assert.true(new Subclass(new ArrayBuffer(8)) instanceof DataView, 'correct subclassing with native classes #2');
    assert.same(new Subclass(new ArrayBuffer(8), 1).byteOffset, 1, 'correct subclassing with native classes #3');
  }
  dataview = new DataView(new ArrayBuffer(8));
  dataview.setUint32(0, 0x12345678);
  assert.same(dataview.getUint32(0), 0x12345678, 'big endian/big endian');
  dataview.setUint32(0, 0x12345678, true);
  assert.same(dataview.getUint32(0, true), 0x12345678, 'little endian/little endian');
  dataview.setUint32(0, 0x12345678, true);
  assert.same(dataview.getUint32(0), 0x78563412, 'little endian/big endian');
  dataview.setUint32(0, 0x12345678);
  assert.same(dataview.getUint32(0, true), 0x78563412, 'big endian/little endian');
  assert.throws(() => new DataView({}), 'non-ArrayBuffer argument, object');
  assert.throws(() => new DataView('foo'), 'non-ArrayBuffer argument, string');
});

if (DESCRIPTORS) {
  QUnit.test('DataView accessors', assert => {
    const uint8array = new Uint8Array(8);
    const dataview = new DataView(uint8array.buffer);
    assert.arrayEqual(uint8array, [0, 0, 0, 0, 0, 0, 0, 0]);
    dataview.setUint8(0, 255);
    assert.arrayEqual(uint8array, [0xFF, 0, 0, 0, 0, 0, 0, 0]);
    dataview.setInt8(1, -1);
    assert.arrayEqual(uint8array, [0xFF, 0xFF, 0, 0, 0, 0, 0, 0]);
    dataview.setUint16(2, 0x1234);
    assert.arrayEqual(uint8array, [0xFF, 0xFF, 0x12, 0x34, 0, 0, 0, 0]);
    dataview.setInt16(4, -1);
    assert.arrayEqual(uint8array, [0xFF, 0xFF, 0x12, 0x34, 0xFF, 0xFF, 0, 0]);
    dataview.setUint32(1, 0x12345678);
    assert.arrayEqual(uint8array, [0xFF, 0x12, 0x34, 0x56, 0x78, 0xFF, 0, 0]);
    dataview.setInt32(4, -2023406815);
    assert.arrayEqual(uint8array, [0xFF, 0x12, 0x34, 0x56, 0x87, 0x65, 0x43, 0x21]);
    dataview.setFloat32(2, 1.2e+38);
    assert.arrayEqual(uint8array, [0xFF, 0x12, 0x7E, 0xB4, 0x8E, 0x52, 0x43, 0x21]);
    dataview.setFloat64(0, -1.2345678e+301);
    assert.arrayEqual(uint8array, [0xFE, 0x72, 0x6F, 0x51, 0x5F, 0x61, 0x77, 0xE5]);
    const data = [0x80, 0x81, 0x82, 0x83, 0x84, 0x85, 0x86, 0x87];
    for (let i = 0, { length } = data; i < length; ++i) {
      uint8array[i] = data[i];
    }
    assert.same(dataview.getUint8(0), 128);
    assert.same(dataview.getInt8(1), -127);
    assert.same(dataview.getUint16(2), 33411);
    assert.same(dataview.getInt16(3), -31868);
    assert.same(dataview.getUint32(4), 2223343239);
    assert.same(dataview.getInt32(2), -2105310075);
    assert.same(dataview.getFloat32(2), -1.932478247535851e-37);
    assert.same(dataview.getFloat64(0), -3.116851295377095e-306);
  });

  QUnit.test('DataView endian', assert => {
    const { buffer } = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7]);
    let dataview = new DataView(buffer);
    assert.same(dataview.byteLength, 8, 'buffer');
    assert.same(dataview.byteOffset, 0, 'buffer');
    assert.throws(() => dataview.getUint8(-2));
    assert.throws(() => dataview.getUint8(8), 'bounds for buffer');
    assert.throws(() => dataview.setUint8(-2, 0), 'bounds for buffer');
    assert.throws(() => dataview.setUint8(8, 0), 'bounds for buffer');
    dataview = new DataView(buffer, 2);
    assert.same(dataview.byteLength, 6, 'buffer, byteOffset');
    assert.same(dataview.byteOffset, 2, 'buffer, byteOffset');
    assert.same(dataview.getUint8(5), 7, 'buffer, byteOffset');
    assert.throws(() => dataview.getUint8(-2), 'bounds for buffer, byteOffset');
    assert.throws(() => dataview.getUint8(6), 'bounds for buffer, byteOffset');
    assert.throws(() => dataview.setUint8(-2, 0), 'bounds for buffer, byteOffset');
    assert.throws(() => dataview.setUint8(6, 0), 'bounds for buffer, byteOffset');
    assert.throws(() => new DataView(buffer, -1), 'invalid byteOffset');
    assert.throws(() => new DataView(buffer, 9), 'invalid byteOffset');
    dataview = new DataView(buffer, 2, 4);
    assert.same(dataview.byteLength, 4, 'buffer, byteOffset, length');
    assert.same(dataview.byteOffset, 2, 'buffer, byteOffset, length');
    assert.same(dataview.getUint8(3), 5, 'buffer, byteOffset, length');
    assert.throws(() => dataview.getUint8(-2), 'bounds for buffer, byteOffset, length');
    assert.throws(() => dataview.getUint8(4), 'bounds for buffer, byteOffset, length');
    assert.throws(() => dataview.setUint8(-2, 0), 'bounds for buffer, byteOffset, length');
    assert.throws(() => dataview.setUint8(4, 0), 'bounds for buffer, byteOffset, length');
    assert.throws(() => new DataView(buffer, 0, 9), 'invalid byteOffset+length');
    assert.throws(() => new DataView(buffer, 8, 1), 'invalid byteOffset+length');
    assert.throws(() => new DataView(buffer, 9, -1), 'invalid byteOffset+length');
  });
}

for (const name of ['setInt8', 'setUint8']) {
  QUnit.test(`DataView#${ name } argument coercion order`, assert => {
    const view = new DataView(new ArrayBuffer(1));
    const setter = view[name];
    const log = [];
    function track(key, number) {
      return {
        valueOf() {
          log.push(key);
          return number;
        },
      };
    }
    const offset = track('offset', 0);
    const value = track('value', 0x80000001);
    setter.call(view, offset, value);
    assert.arrayEqual(log, ['offset', 'value'], 'converts the offset before the value');
    assert.same(view.getUint8(0), 1, 'writes the low byte');
    log.length = 0;
    assert.throws(() => setter.call({}, offset, value), TypeError, 'rejects a non-DataView receiver');
    assert.arrayEqual(log, [], 'checks the receiver before converting either argument');
  });
}

const types = ['Uint8', 'Int8', 'Uint16', 'Int16', 'Uint32', 'Int32', 'Float32', 'Float64'];

for (const type of types) {
  const GETTER = `get${ type }`;
  const SETTER = `set${ type }`;
  QUnit.test(`DataView#${ GETTER }`, assert => {
    assert.isFunction(DataView.prototype[GETTER]);
    assert.name(DataView.prototype[GETTER], GETTER);
    assert.arity(DataView.prototype[GETTER], 1);
    const view = new DataView(new ArrayBuffer(8));
    assert.same(view[GETTER](0), 0, 'returns element');
    view[SETTER](0, 42);
    assert.same(view[GETTER](), 42, 'omitted offset');
    assert.same(view[GETTER](undefined), 42, 'undefined offset');
  });

  QUnit.test(`DataView#${ SETTER }`, assert => {
    assert.isFunction(DataView.prototype[SETTER]);
    assert.name(DataView.prototype[SETTER], SETTER);
    assert.arity(DataView.prototype[SETTER], 2);
    const view = new DataView(new ArrayBuffer(16));
    const expected = type === 'Float32' || type === 'Float64' ? NaN : 0;
    assert.same(view[SETTER](0, 0), undefined, 'void');
    view[SETTER](0, 42);
    view[SETTER]();
    assert.same(view[GETTER](0), expected, 'omitted offset and value');
    view[SETTER](8, 42);
    view[SETTER](8);
    assert.same(view[GETTER](8), expected, 'omitted value with a nonzero offset');
    view[SETTER](0, 42);
    view[SETTER](undefined, undefined);
    assert.same(view[GETTER](0), expected, 'explicit undefined arguments');
  });
}
