import Promise from 'core-js-pure/es/promise';
import create from 'core-js-pure/es/object/create';
import defineProperty from 'core-js-pure/es/object/define-property';
import setPrototypeOf from 'core-js-pure/es/object/set-prototype-of';
import ITERATOR from 'core-js-pure/es/symbol/iterator';
import ASYNC_ITERATOR from 'core-js-pure/es/symbol/async-iterator';
import { DESCRIPTORS, STRICT } from './constants.js';

export function is(a, b) {
  // eslint-disable-next-line no-self-compare -- NaN check
  return a === b ? a !== 0 || 1 / a === 1 / b : a !== a && b !== b;
}

// null-proto copy of the expected object: `deepEqual` of a null-proto result against
// a plain literal is sensitive to prototype identity in some QUnit versions / realms
export function nullProto(source) {
  // plain copy loop: helpers run inside the unit-pure bundles too, where the modern
  // standard library must not be touched
  const result = create(null);
  for (const key in source) {
    if (Object.prototype.hasOwnProperty.call(source, key)) result[key] = source[key];
  }
  return result;
}

// An array with an inherited index beyond the length the shrinking tests cut it to.
export function createInheritingArray() {
  const prototype = create(Array.prototype);
  prototype[2] = 'inherited';
  return setPrototypeOf([1, 2, 3], prototype);
}

// The species lookup shortens the source, exposing an inherited index beyond its new length.
export function createSpeciesShrinkingArray() {
  const array = createInheritingArray();
  defineProperty(array, 'constructor', { get() {
    array.length = 1;
    return Array;
  } });
  return array;
}

export function createIterator(elements, methods) {
  let index = 0;
  const iterator = {
    called: false,
    next() {
      iterator.called = true;
      return {
        value: elements[index++],
        done: index > elements.length,
      };
    },
  };
  if (methods) for (const key in methods) iterator[key] = methods[key];
  return iterator;
}

export const observableReturn = {
  returnCalls: 0,
  return() {
    this.returnCalls++;
    return { done: true, value: undefined };
  },
};

export function createSetLike(elements) {
  return {
    size: elements.length,
    has(it) {
      return includes(elements, it);
    },
    keys() {
      return createIterator(elements);
    },
  };
}

// a Set method using `keys` of a set-like object calls it without arguments
// and rejects a primitive result of its `next`, without advancing further
export function checkSetLikeKeysProtocol(assert, call) {
  let keysArguments;
  let nextCalls = 0;
  assert.throws(() => call({
    size: 0,
    has() {
      return false;
    },
    keys(...args) {
      keysArguments = args.length;
      return {
        next() {
          return ++nextCalls === 1 ? 1 : { done: true };
        },
      };
    },
  }), TypeError, 'rejects a primitive result of `keys().next()`');
  assert.same(nextCalls, 1, 'does not advance after an invalid result');
  assert.same(keysArguments, 0, 'calls `keys` without arguments');
}

export function createIterable(elements, methods) {
  const iterable = {
    called: false,
    received: false,
    [ITERATOR]() {
      iterable.received = true;
      let index = 0;
      const iterator = {
        next() {
          iterable.called = true;
          return {
            value: elements[index++],
            done: index > elements.length,
          };
        },
      };
      if (methods) for (const key in methods) iterator[key] = methods[key];
      return iterator;
    },
  };
  return iterable;
}

// a consumer of an iterable should not close the iterator on errors from IteratorStepValue
function createIteratorStepErrorCases() {
  const expectedError = new Error('iterator step');
  const isExpectedError = error => error === expectedError;
  const cases = [
    { next: () => { throw expectedError; }, expected: isExpectedError, message: 'next throws' },
    { next: () => 42, expected: error => error instanceof TypeError, message: 'next returns a primitive' },
  ];
  if (DESCRIPTORS) for (const key of ['done', 'value']) cases.push({
    next: () => defineProperty({ done: false }, key, {
      get() { throw expectedError; },
    }),
    expected: isExpectedError,
    message: `${ key } getter throws`,
  });
  return cases;
}

function createObservableIterable(next, onReturn) {
  return createIterable([], {
    next,
    return() {
      onReturn();
      return {};
    },
  });
}

export function checkIteratorStepErrors(assert, consume) {
  for (const { next, expected, message } of createIteratorStepErrorCases()) {
    let returnCalls = 0;
    assert.throws(() => consume(createObservableIterable(next, () => returnCalls++)), expected, message);
    assert.same(returnCalls, 0, `${ message }, does not close the iterator`);
  }
}

// the same for a consumer returning a promise
export function checkIteratorStepErrorsAsync(assert, consume) {
  const promises = [];
  for (const { next, expected, message } of createIteratorStepErrorCases()) {
    let returnCalls = 0;
    promises.push(consume(createObservableIterable(next, () => returnCalls++)).then(() => {
      assert.avoid();
    }, error => {
      assert.true(expected(error), `${ message }, rejected with the error`);
    }));
    assert.same(returnCalls, 0, `${ message }, does not close the iterator`);
  }
  return Promise.all(promises);
}

// a consumer of an iterable should call `@@iterator` of a primitive with the primitive itself
export function checkPrimitiveIterable(assert, consume) {
  let receiver;
  // eslint-disable-next-line no-extend-native -- required for testing
  Number.prototype[ITERATOR] = function () {
    receiver = typeof this;
    return createIterator([]);
  };
  try {
    consume(42);
  } finally {
    delete Number.prototype[ITERATOR];
  }
  // without strict mode, `this` of a method is always an object
  assert.same(receiver, STRICT ? 'number' : 'object', 'does not wrap a primitive for @@iterator');
}

// a consumer of an iterable should read `next` once, not on each step
export function checkIteratorNextReadOnce(assert, consume) {
  let reread = false;
  let steps = 0;
  const iterator = {
    next() {
      iterator.next = () => {
        reread = true;
        return { done: true };
      };
      return steps++ ? { done: true } : { done: false, value: [{}, {}] };
    },
  };
  consume({ [ITERATOR]: () => iterator });
  assert.false(reread, 'reads `next` once');
  assert.same(steps, 2, 'takes both steps with the first `next`');
}

export function createAsyncIterable(elements, methods) {
  const iterable = {
    called: false,
    received: false,
    [ASYNC_ITERATOR]() {
      iterable.received = true;
      let index = 0;
      const iterator = {
        next() {
          iterable.called = true;
          return Promise.resolve({
            value: elements[index++],
            done: index > elements.length,
          });
        },
      };
      if (methods) for (const key in methods) iterator[key] = methods[key];
      return iterator;
    },
  };
  return iterable;
}

export function createConversionChecker(value, string) {
  const checker = {
    $valueOf: 0,
    $toString: 0,
    valueOf() {
      checker.$valueOf++;
      return value;
    },
    toString() {
      checker.$toString++;
      return string !== undefined ? string : String(value);
    },
  };

  return checker;
}

export function arrayFromArrayLike(source) {
  const { length } = source;
  const result = Array(length);
  for (let index = 0; index < length; index++) {
    result[index] = source[index];
  } return result;
}

export function createTypedArraySortCases(bytesPerElement) {
  const keys = [0, 1, 0, 2, 1, 1, 2, 1, 0, 0];
  const cases = [
    { input: keys, compare: () => NaN, expected: keys, label: 'NaN comparator result' },
    { input: keys, compare: () => { /* empty */ }, expected: keys, label: 'undefined comparator result' },
  ];
  // The larger stability cases use values that do not fit in 8 bits.
  if (bytesPerElement === 1) return cases;

  const descending = [];
  const ascendingGroups = [];
  for (let i = 0; i < 516; i++) {
    descending.push(515 - i);
    ascendingGroups.push(i - 2 * (i % 4) + 3);
  }

  const input = [];
  const groups = [[], [], []];
  for (let i = 0; i < 520; i++) {
    const key = keys[Math.floor(i / 52)];
    // Encode the original position and sort key as an exact binary16 integer.
    const value = 3 * i + key;
    input.push(value);
    groups[key].push(value);
  }

  cases.push(
    { input: descending, compare: (a, b) => (a / 4 | 0) - (b / 4 | 0), expected: ascendingGroups, label: 'stable #1' },
    { input, compare: (a, b) => b % 3 - a % 3, expected: groups[2].concat(groups[1], groups[0]), label: 'stable #2' },
  );
  return cases;
}

export function includes(target, wanted) {
  for (const element of target) if (wanted === element) return true;
  return false;
}

export const nativeSubclass = (() => {
  try {
    if (Function(`
      'use strict';
      class Subclass extends Object { /* empty */ };
      return new Subclass() instanceof Subclass;
    `)()) return Function('Parent', `
      'use strict';
      return class extends Parent { /* empty */ };
    `);
  } catch { /* empty */ }
})();

export function timeLimitedPromise(time, functionOrPromise) {
  let timer;
  // losing the race does not disarm the timer, and in node an armed timer alone keeps the
  // process alive - the whole `time` is then spent idling after the suite is already done
  return Promise.race([
    typeof functionOrPromise == 'function' ? new Promise(functionOrPromise) : functionOrPromise,
    new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error(`Timed out after ${ time } ms`)), time);
    }),
  ]).then(result => {
    clearTimeout(timer);
    return result;
  }, error => {
    clearTimeout(timer);
    throw error;
  });
}

export function readBlob(blob) {
  return blob.text ? blob.text() : new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    // eslint-disable-next-line unicorn/prefer-blob-reading-methods -- missing in old browsers
    reader.readAsText(blob);
  });
}

export function fromSource(source) {
  try {
    return Function(`return ${ source }`)();
  } catch { /* empty */ }
}

export function arrayToBuffer(array) {
  const { length } = array;
  const buffer = new ArrayBuffer(length);
  // eslint-disable-next-line es/no-typed-arrays -- safe
  const view = new DataView(buffer);
  for (let i = 0; i < length; ++i) {
    view.setUint8(i, array[i]);
  }
  return buffer;
}

export function bufferToArray(buffer) {
  const array = [];
  // eslint-disable-next-line es/no-typed-arrays -- safe
  const view = new DataView(buffer);
  for (let i = 0, { byteLength } = view; i < byteLength; ++i) {
    array.push(view.getUint8(i));
  }
  return array;
}
