import {
  DESCRIPTORS,
  GLOBAL,
  NATIVE,
  TYPED_ARRAYS,
  V8_LENGTH_TRACKING_VIEW_ALIGNMENT_BUG,
} from '../helpers/constants.js';
import defineProperty from 'core-js-pure/es/object/define-property';

if (DESCRIPTORS) QUnit.test('%TypedArrayPrototype%.set', assert => {
  // we can't implement %TypedArrayPrototype% in all engines, so run all tests for each typed array constructor
  for (const { name, TypedArray } of TYPED_ARRAYS) {
    const { set } = TypedArray.prototype;
    assert.isFunction(set, `${ name }::set is function`);
    if (NATIVE) assert.arity(set, 1, `${ name }::set arity is 1`);
    assert.name(set, 'set', `${ name }::set name is 'set'`);
    assert.looksNative(set, `${ name }::set looks native`);
    assert.same(new TypedArray(1).set([1]), undefined, 'void');
    const array1 = new TypedArray([1, 2, 3, 4, 5]);
    const array2 = new TypedArray(5);
    array2.set(array1);
    assert.arrayEqual(array2, [1, 2, 3, 4, 5]);
    assert.throws(() => array2.set(array1, 1));
    assert.throws(() => array2.set(array1, -1));
    array2.set(new TypedArray([99, 98]), 2);
    assert.arrayEqual(array2, [1, 2, 99, 98, 5]);
    array2.set(new TypedArray([99, 98, 97]), 2);
    assert.arrayEqual(array2, [1, 2, 99, 98, 97]);
    assert.throws(() => array2.set(new TypedArray([99, 98, 97, 96]), 2));
    assert.throws(() => array2.set([101, 102, 103, 104], 4));
    array1.set(array1.subarray(0, 3), 2);
    assert.arrayEqual(array1, [1, 2, 1, 2, 3], `${ name }: overlapping source`);
    array1.set(array1.subarray(1, 4));
    assert.arrayEqual(array1, [2, 1, 2, 2, 3], `${ name }: overlapping source after the target`);
    const array3 = new TypedArray(2);
    assert.notThrows(() => array3.set({ length: 2, 0: 1, 1: 2 }), 'set array-like #1');
    assert.arrayEqual(array3, [1, 2], 'set array-like #2');
    assert.notThrows(() => array3.set('34'), 'set string #1');
    assert.arrayEqual(array3, [3, 4], 'set string #2');
    assert.notThrows(() => array3.set(1), 'set number #1');
    assert.arrayEqual(array3, [3, 4], 'set number #2');
    assert.throws(() => set.call([1, 2, 3], [1]), "isn't generic");
  }
  const bytes = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
  const words = new Uint16Array(bytes.buffer);
  words.set(bytes.subarray(0, 4));
  assert.arrayEqual(words, [1, 2, 3, 4], 'overlapping views with different element sizes');

  const wide = new Uint16Array([1, 2, 3, 4]);
  const narrow = new Uint8Array(wide.buffer);
  narrow.set(wide.subarray(0, 2), 2);
  assert.arrayEqual(narrow.subarray(2, 4), [1, 2], 'overlapping wider source before the target');

  const signed = new Int8Array([0, 1, 0]);
  signed.set(new Uint8Array(signed.buffer, 0, 2), 1);
  assert.arrayEqual(signed, [0, 0, 1], 'overlapping signed and unsigned views of an ArrayBuffer');

  signed.set(new Uint8Array(signed.buffer, 2, 1), 1);
  assert.arrayEqual(signed, [0, 1, 1], 'adjacent source after the destination in the same buffer');
  signed.set(new Uint8Array(signed.buffer, 1, 0), 1);
  assert.arrayEqual(signed, [0, 1, 1], 'empty source in the same buffer');
  signed.set(new Uint8Array(signed.buffer, 0, 1), 1);
  assert.arrayEqual(signed, [0, 0, 1], 'adjacent source before the destination in the same buffer');

  const bits = new Uint32Array([0x7FDF0033, 0, 0]);
  const floats = new Float32Array(bits.buffer);
  floats.set(floats.subarray(0, 2), 1);
  assert.arrayEqual(bits, [0x7FDF0033, 0x7FDF0033, 0], 'overlapping floats preserve NaN bits');

  const doubleBits = new Uint32Array([0x7FF80001, 0x7FF80002, 0, 0, 0, 0]);
  const doubles = new Float64Array(doubleBits.buffer);
  doubles.set(doubles.subarray(0, 2), 1);
  assert.arrayEqual(doubleBits, [0x7FF80001, 0x7FF80002, 0x7FF80001, 0x7FF80002, 0, 0], 'overlapping doubles preserve NaN bits');

  // Neither direction alone is safe when the source starts inside the target and ends before it.
  const crossing = new Uint16Array(5);
  const middle = new Uint8Array(crossing.buffer, 2, 5);
  middle.set([1, 2, 3, 4, 5]);
  crossing.set(middle);
  assert.arrayEqual(crossing, [1, 2, 3, 4, 5], 'the wider target overtakes the source');

  const inner = new Uint8Array(crossing.buffer, 3, 5);
  inner.set(crossing);
  assert.arrayEqual(inner, [1, 2, 3, 4, 5], 'the wider source overtakes the target');

  const wider = new Float64Array(4);
  const signedBytes = new Int8Array(wider.buffer, 8, 4);
  signedBytes.set([1, -1, 2, -2]);
  wider.set(signedBytes);
  assert.arrayEqual(wider, [1, -1, 2, -2], 'overlapping bytes keep their sign when widened');

  const fractions = new Float64Array([1.5, -2.5, 3.5, -4.5]);
  const narrower = new Float32Array(fractions.buffer, 8, 4);
  narrower.set(fractions);
  assert.arrayEqual(narrower, [1.5, -2.5, 3.5, -4.5], 'overlapping floats keep their fractional parts when narrowed');

  const empty = new Float32Array(0);
  assert.same(empty.set(empty), undefined, 'an empty buffer is not detached');

  if (ArrayBuffer.prototype.transfer) {
    const buffer = new ArrayBuffer(8);
    const target = new Float32Array(buffer);
    const source = new Float32Array(1);
    assert.throws(() => target.set(source, { valueOf() {
      buffer.transfer();
      return 0;
    } }), TypeError, 'target detached while converting the offset');
    assert.throws(() => source.set(target), TypeError, 'detached float source');
    assert.throws(() => target.set([]), TypeError, 'detached target with an empty source');
    let reads = 0;
    const arrayLike = defineProperty({}, 'length', { get() {
      reads++;
      return 0;
    } });
    assert.throws(() => target.set(arrayLike), TypeError, 'detached target before source length');
    assert.same(reads, 0, 'does not read the source length for a detached target');
    source.set(arrayLike);
    assert.same(reads, 1, 'reads the source length once for an attached target');
  }

  function checkLargeOverlap(buffer, message) {
    // more than one 64 KiB chunk
    const length = 70000;
    for (const shift of [1, 65536]) {
      const data = new Uint8Array(buffer, 0, length + shift);
      for (let i = 0; i < length; i++) data[i] = i % 251;
      new Int8Array(buffer, 0, length + shift).set(new Uint8Array(buffer, 0, length), shift);
      let moved = data[0] === 0;
      for (let i = 0; i < length; i++) if (data[i + shift] !== i % 251) moved = false;
      assert.true(moved, `${ message }, shift by ${ shift }`);
    }
    // elements wider than a byte in views with an offset
    const count = 34000;
    for (const shift of [1, 32768]) {
      const wideData = new Uint16Array(buffer, 4, count + shift);
      for (let i = 0; i < count; i++) wideData[i] = i;
      new Int16Array(buffer, 4, count + shift).set(new Uint16Array(buffer, 4, count), shift);
      let moved = true;
      for (let i = 0; i < count; i++) if (wideData[i + shift] !== i) moved = false;
      assert.true(moved, `${ message }, 16-bit views, shift by ${ shift }`);
    }
  }
  // polyfilled typed arrays have an accessor per element, creating such large views can hang old engines
  // eslint-disable-next-line es/no-nonstandard-typed-array-properties -- the flag of a polyfill
  if (!Int8Array.sham) checkLargeOverlap(new ArrayBuffer(135536), 'large overlapping signed and unsigned views of an ArrayBuffer');

  function checkSharedWrappers(buffer, other) {
    const source = new Uint8Array(other, 0, 4);
    source.set([1, 2, 3, 4]);
    if (other === buffer || new Uint8Array(buffer)[0] !== 1) return;
    const target = new Uint16Array(buffer, 0, 5);
    target.set(source, 1);
    assert.arrayEqual(target.subarray(1), [1, 2, 3, 4], 'overlapping views of distinct shared buffer wrappers');
    const wideSource = new Uint16Array(other, 0, 4);
    wideSource.set([5, 6, 7, 8]);
    const narrowTarget = new Uint8Array(buffer, 0, 6);
    narrowTarget.set(wideSource, 2);
    assert.arrayEqual(narrowTarget.subarray(2), [5, 6, 7, 8], 'overlapping wider source of distinct shared buffer wrappers');
    source.set([1, 2, 3, 4]);
    new Int8Array(buffer, 0, 3).set(source.subarray(1));
    assert.arrayEqual(source, [2, 3, 4, 4], 'overlapping source after the target of distinct shared buffer wrappers');
    const shifted = new Uint8Array(other, 2, 4);
    shifted.set([1, 2, 3, 4]);
    const widened = new Uint16Array(buffer, 0, 4);
    widened.set(shifted);
    assert.arrayEqual(widened, [1, 2, 3, 4], 'overlapping narrower source after the target of distinct shared buffer wrappers');
  }
  // shared memory is handled only where SharedArrayBuffer is exposed, so not on pages without cross-origin isolation
  if (GLOBAL.SharedArrayBuffer) {
    const buffer = new GLOBAL.SharedArrayBuffer(10);
    const shared = new Int8Array(buffer, 0, 3);
    shared[1] = 1;
    shared.set(new Uint8Array(buffer, 0, 2), 1);
    assert.arrayEqual(shared, [0, 0, 1], 'overlapping signed and unsigned views of shared memory');
    if (GLOBAL.structuredClone) checkSharedWrappers(buffer, GLOBAL.structuredClone(buffer));
    let initial, grown;
    // the growth of shared WebAssembly memory creates one more wrapper of the same data
    if (GLOBAL.WebAssembly?.Memory) try {
      const memory = new GLOBAL.WebAssembly.Memory({ initial: 1, maximum: 2, shared: true });
      initial = memory.buffer;
      memory.grow(1);
      grown = memory.buffer;
    } catch { /* empty */ }
    if (grown && !(grown instanceof ArrayBuffer)) checkSharedWrappers(initial, grown);
    checkLargeOverlap(new GLOBAL.SharedArrayBuffer(135536), 'large overlapping signed and unsigned views of shared memory');
  }

  if (GLOBAL.SharedArrayBuffer?.prototype.grow) {
    const growable = new GLOBAL.SharedArrayBuffer(8, { maxByteLength: 16 });
    const target = new Int16Array(growable);
    const source = new Int16Array(growable, 0, 2);
    target[1] = 1;
    target.set(source, 1);
    assert.same(target[2], 1, 'overlapping fixed and length-tracking views of growable shared memory');
    // the clone is one more wrapper of the same data where structuredClone shares it
    const tracking = new Uint16Array(GLOBAL.structuredClone ? GLOBAL.structuredClone(growable) : growable, 2);
    tracking.set([0x101, 0x202, 0x303]);
    const trackingTarget = new Uint8Array(growable);
    trackingTarget.set(tracking, { valueOf() {
      growable.grow(12);
      return 4;
    } });
    assert.arrayEqual(trackingTarget.subarray(4, 9), [1, 2, 3, 0, 0], 'the source length is read after the conversion of the offset');
    if (!V8_LENGTH_TRACKING_VIEW_ALIGNMENT_BUG) {
      const small = new GLOBAL.SharedArrayBuffer(3, { maxByteLength: 16 });
      const first = new Uint8Array(GLOBAL.structuredClone ? GLOBAL.structuredClone(small) : small, 0, 3);
      first.set([1, 2, 3]);
      const emptyTarget = new Uint32Array(small);
      emptyTarget.set(first, { valueOf() {
        small.grow(16);
        return 0;
      } });
      assert.arrayEqual(emptyTarget.subarray(0, 3), [1, 2, 3], 'a target that is empty before the conversion of the offset');
    }
  }

  if (GLOBAL.DataView) {
    const data = new Int8Array(2);
    assert.notThrows(() => data.set(new GLOBAL.DataView(data.buffer)), 'DataView source is an ordinary object');
  }

  // the native method reads internal slots, so redefined properties of views should not be read
  if (Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Int8Array.prototype), 'length')?.get) {
    if (typeof Symbol == 'function' && typeof Symbol.toStringTag == 'symbol') {
      const tagged = new Float32Array([3]);
      const target = new Float32Array(1);
      let reads = 0;
      defineProperty(tagged, Symbol.toStringTag, { get() {
        reads++;
        return 'Other';
      } });
      target.set(tagged);
      assert.same(reads, 0, 'does not read the source toStringTag');
      assert.same(target[0], 3, 'copies a typed array with a redefined tag');
    }
    for (const Constructor of [ArrayBuffer, GLOBAL.SharedArrayBuffer]) if (Constructor) {
      const buffer = new Constructor(8);
      const source = new Uint8Array(buffer, 0, 3);
      const target = new Int8Array(buffer);
      let calls = 0;
      source.set([1, 2, 3]);
      for (const view of [source, target]) for (const key of ['buffer', 'byteLength', 'byteOffset', 'length', 'BYTES_PER_ELEMENT']) {
        Object.defineProperty(view, key, { get() {
          calls++;
          return 0;
        } });
      }
      assert.notThrows(() => target.set(source, 1), `set with redefined properties of views, ${ Constructor.name }`);
      assert.same(calls, 0, `redefined properties of views are not read, ${ Constructor.name }`);
      assert.arrayEqual(new Uint8Array(buffer, 0, 4), [1, 1, 2, 3], `views with redefined properties, ${ Constructor.name }`);
      assert.notThrows(() => target.set([4, 5], 1), `set an array to a view with redefined properties, ${ Constructor.name }`);
      assert.same(calls, 0, `redefined properties of the target are not read, ${ Constructor.name }`);
      assert.arrayEqual(new Uint8Array(buffer, 0, 4), [1, 4, 5, 3], `a target with redefined properties, ${ Constructor.name }`);
    }
  }

  if (GLOBAL.BigInt64Array) {
    // Hermes skips the content type check for empty sources.
    // https://github.com/meta/hermes/issues/2428
    const big = new GLOBAL.BigInt64Array(0);
    assert.throws(() => big.set(new Uint8Array(0)), TypeError, 'empty Number source for a BigInt target');
    assert.throws(() => new Uint8Array(0).set(big), TypeError, 'empty BigInt source for a Number target');
    if (GLOBAL.SharedArrayBuffer) {
      const bigBuffer = new GLOBAL.SharedArrayBuffer(32);
      const bigSource = new GLOBAL.BigUint64Array(bigBuffer, 0, 3);
      for (let i = 0; i < 3; i++) bigSource[i] = GLOBAL.BigInt(i + 1);
      const bigTarget = new GLOBAL.BigInt64Array(bigBuffer);
      bigTarget.set(bigSource, 1);
      assert.same(Array.from(bigTarget, Number).join(','), '1,1,2,3', 'overlapping BigInt views of shared memory');
    }
  }

  const target = new Uint8Array([0, 0]);
  target.set(defineProperty({ length: 2, 0: 1 }, 1, { get() { return target[0]; } }));
  assert.arrayEqual(target, [1, 1], 'array-like source observes earlier writes');
});
