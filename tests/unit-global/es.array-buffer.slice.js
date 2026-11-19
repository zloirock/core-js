/* eslint-disable es/no-shared-array-buffer -- testing */
import { NODE_ARRAY_BUFFER_SLICE_OWN_LENGTH_BUG, RHINO } from '../helpers/constants.js';
import { arrayToBuffer, bufferToArray } from '../helpers/helpers.js';

QUnit.test('ArrayBuffer#slice', assert => {
  const { slice } = ArrayBuffer.prototype;

  assert.isFunction(slice);
  assert.arity(slice, 2);
  assert.name(slice, 'slice');
  assert.looksNative(slice);
  // assert.nonEnumerable(ArrayBuffer.prototype, 'slice');
  const buffer = arrayToBuffer([1, 2, 3, 4, 5]);
  assert.true(buffer instanceof ArrayBuffer, 'correct buffer');
  assert.same(new ArrayBuffer(0).slice().byteLength, 0, 'an empty buffer is not detached');
  assert.same(buffer.slice(0, 0).slice().byteLength, 0, 'can slice an empty result again');
  assert.notSame(buffer.slice(), buffer, 'returns new buffer');
  assert.true(buffer.slice() instanceof ArrayBuffer, 'correct instance');
  assert.same(Object.getPrototypeOf(buffer.slice()), ArrayBuffer.prototype, 'correct prototype');
  assert.arrayEqual(bufferToArray(buffer.slice()), [1, 2, 3, 4, 5]);
  assert.arrayEqual(bufferToArray(buffer.slice(1, 3)), [2, 3]);
  assert.arrayEqual(bufferToArray(buffer.slice(1, undefined)), [2, 3, 4, 5]);
  assert.arrayEqual(bufferToArray(buffer.slice(1, -1)), [2, 3, 4]);
  assert.arrayEqual(bufferToArray(buffer.slice(-2, -1)), [4]);
  assert.arrayEqual(bufferToArray(buffer.slice(-0.5)), [1, 2, 3, 4, 5], 'negative fractional start above -1');
  assert.arrayEqual(bufferToArray(buffer.slice(-0.5, undefined)), [1, 2, 3, 4, 5], 'negative fractional start with undefined end');
  assert.arrayEqual(bufferToArray(buffer.slice(-1.5)), [5], 'negative fractional start');
  assert.same(buffer.slice(0, -0.5).byteLength, 0, 'negative fractional end above -1');
  assert.arrayEqual(bufferToArray(buffer.slice(0, -1.5)), [1, 2, 3, 4], 'negative fractional end');
  assert.arrayEqual(bufferToArray(buffer.slice(-3.5, -1.5)), [3, 4], 'negative fractional start and end');
  // eslint-disable-next-line unicorn/no-unnecessary-slice-end -- testing
  assert.arrayEqual(bufferToArray(buffer.slice(0, Infinity)), [1, 2, 3, 4, 5]);
  // failed in NodeJS 0.11.0-0.11.3 with its own implementation of buffers and views: the helper reads a buffer
  // through a `DataView`, and a native `DataView` could not be created on an empty buffer or at the end of a buffer
  assert.arrayEqual(bufferToArray(buffer.slice(-2, -3)), []);

  assert.throws(() => slice.call({}), TypeError, 'non-buffer receiver');
  assert.throws(() => slice.call({ byteLength: 8 }, 0, 2), TypeError, 'receiver with a byteLength only');
  let converted = false;
  assert.throws(() => slice.call({}, { valueOf() { return converted = true; } }), TypeError, 'non-buffer receiver with an argument');
  assert.false(converted, 'the receiver is checked before the conversion of arguments');
  if (typeof SharedArrayBuffer == 'function') {
    assert.throws(() => slice.call(new SharedArrayBuffer(4), 0, 2), TypeError, 'SharedArrayBuffer receiver');
  }
  function detach(it) {
    return structuredClone(it, { transfer: [it] });
  }
  const detached = new ArrayBuffer(8);
  try {
    detach(detached);
  } catch { /* empty */ }
  // old Firefox does not allow to recognize a detached buffer
  if (detached.byteLength === 0 && detached.detached) {
    converted = false;
    assert.throws(() => detached.slice({ valueOf() { return converted = true; } }), TypeError, 'detached receiver');
    assert.false(converted, 'the detachment is checked before the conversion of arguments');
    const detachOnStart = new ArrayBuffer(8);
    assert.throws(() => detachOnStart.slice({ valueOf() {
      detach(detachOnStart);
      return 0;
    } }, 4), TypeError, 'detached during start conversion');
    const detachOnEnd = new ArrayBuffer(8);
    assert.throws(() => detachOnEnd.slice(0, { valueOf() {
      detach(detachOnEnd);
      return 4;
    } }), TypeError, 'detached during end conversion');
    const detachOnEmpty = new ArrayBuffer(8);
    assert.throws(() => detachOnEmpty.slice({ valueOf() {
      detach(detachOnEmpty);
      return 4;
    } }, 2), TypeError, 'detached during start conversion on empty range');
    // Native `slice` / `transfer` in Rhino throw uncatchable `StackOverflowError` / `NullPointerException` when
    // `Symbol.species` detaches the receiver:
    // https://github.com/mozilla/rhino/issues/2683
    // https://github.com/mozilla/rhino/issues/2516
    if (!RHINO && typeof Symbol == 'function' && Symbol.species) {
      let speciesCalled = false;
      let speciesError;
      const detachOnSpecies = new ArrayBuffer(8);
      detachOnSpecies.constructor = {
        // eslint-disable-next-line object-shorthand -- constructor
        [Symbol.species]: function (length) {
          speciesCalled = true;
          detach(detachOnSpecies);
          return new ArrayBuffer(length);
        },
      };
      try {
        detachOnSpecies.slice(0, 4);
      } catch (error) {
        speciesError = error;
      }
      if (speciesCalled) assert.true(speciesError instanceof TypeError, 'detached during species construction');
    }
  }
  if (typeof Object.setPrototypeOf == 'function' && typeof Symbol == 'function' && Symbol.species) {
    const source = new ArrayBuffer(4);
    let speciesResult, speciesPrototype;
    source.constructor = {
      // eslint-disable-next-line object-shorthand -- constructor
      [Symbol.species]: function (length) {
        speciesResult = new ArrayBuffer(length);
        try {
          // Firefox < 63 rejects changing the prototype of an ArrayBuffer
          Object.setPrototypeOf(speciesResult, null);
        } catch { /* empty */ }
        speciesPrototype = Object.getPrototypeOf(speciesResult);
        return speciesResult;
      },
    };
    const result = source.slice(1, 2);
    if (speciesResult) {
      assert.same(result, speciesResult, 'returns the species result');
      assert.same(Object.getPrototypeOf(result), speciesPrototype, 'preserves the prototype of the species result');
    }
  }
  const shadowed = arrayToBuffer([1, 2, 3, 4]);
  try {
    // the length is an own non-configurable property in some old engines
    Object.defineProperty(shadowed, 'byteLength', { value: 2 });
  } catch { /* empty */ }
  if (shadowed.byteLength === 2 && !NODE_ARRAY_BUFFER_SLICE_OWN_LENGTH_BUG) {
    assert.arrayEqual(bufferToArray(shadowed.slice(0, 4)), [1, 2, 3, 4], 'own byteLength does not replace the length');
  }
  const shadowedGetter = arrayToBuffer([1, 2, 3, 4]);
  try {
    // the length is an own non-configurable property in some old engines
    Object.defineProperty(shadowedGetter, 'byteLength', { get: () => 2 });
  } catch { /* empty */ }
  if (shadowedGetter.byteLength === 2 && !NODE_ARRAY_BUFFER_SLICE_OWN_LENGTH_BUG) {
    assert.arrayEqual(bufferToArray(shadowedGetter.slice(0, 4)), [1, 2, 3, 4], 'own byteLength getter does not replace the length');
    assert.arrayEqual(bufferToArray(shadowedGetter.slice(-1)), [4], 'own byteLength getter does not affect negative start');
  }
  if (typeof Object.setPrototypeOf == 'function' && typeof Symbol == 'function' && Symbol.toStringTag) {
    const subclassed = arrayToBuffer([1, 2, 3, 4]);
    const proto = Object.create(ArrayBuffer.prototype);
    Object.defineProperty(proto, Symbol.toStringTag, {
      get() {
        return `Packet(${ this.byteLength })`;
      },
    });
    try {
      // Firefox < 63 rejects changing the prototype of an ArrayBuffer
      Object.setPrototypeOf(subclassed, proto);
    } catch { /* empty */ }
    if (Object.getPrototypeOf(subclassed) === proto) {
      const changed = arrayToBuffer([1, 2, 3, 4]);
      assert.arrayEqual(bufferToArray(changed.slice({ valueOf() {
        Object.setPrototypeOf(changed, proto);
        return 1;
      } }, 3)), [2, 3], 'does not read @@toStringTag after converting start');
      assert.arrayEqual(bufferToArray(subclassed.slice(1, 3)), [2, 3], 'does not invoke prototype @@toStringTag getter');
    }
  }
});
