import Promise from 'core-js-pure/es/promise';
import Symbol from 'core-js-pure/es/symbol';
import create from 'core-js-pure/es/object/create';
import defineProperty from 'core-js-pure/es/object/define-property';
import freeze from 'core-js-pure/es/object/freeze';
import getOwnPropertyDescriptor from 'core-js-pure/es/object/get-own-property-descriptor';
import getPrototypeOf from 'core-js-pure/es/object/get-prototype-of';
import hasOwn from 'core-js-pure/es/object/has-own';
import setPrototypeOf from 'core-js-pure/es/object/set-prototype-of';
import ITERATOR from 'core-js-pure/es/symbol/iterator';
import ASYNC_ITERATOR from 'core-js-pure/es/symbol/async-iterator';
import { DESCRIPTORS, FREEZES_ARRAY_LENGTH, FREEZING, GLOBAL, RHINO, STRICT } from './constants.js';

/* eslint-disable es/no-nonstandard-error-properties -- testing V8 stack formatting */
export function checkErrorStack(assert, createError) {
  if (typeof Error.captureStackTrace != 'function') return;
  const hadOwn = hasOwn(Error, 'prepareStackTrace');
  const original = Error.prepareStackTrace;
  let calls = 0;
  let before, first, second;
  try {
    Error.prepareStackTrace = () => ++calls;
    // Check native lazy formatting independently of the constructor under test.
    const probe = {};
    Error.captureStackTrace(probe);
    if (calls || probe.stack !== 1) return;

    calls = 0;
    const error = createError();
    before = calls;
    first = error.stack;
    second = error.stack;
  } finally {
    if (hadOwn) Error.prepareStackTrace = original;
    else delete Error.prepareStackTrace;
  }
  assert.same(before, 0, 'does not format the stack during construction');
  assert.same(first, 1, 'formats the stack on first access');
  assert.same(second, 1, 'reuses the formatted stack');
  assert.same(calls, 1, 'calls prepareStackTrace only once');
}
/* eslint-enable es/no-nonstandard-error-properties -- end of V8 stack checks */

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

// An array with inherited elements, by default at an index beyond the length the shrinking tests cut it to.
export function createInheritingArray(elements = { 2: 'inherited' }) {
  const prototype = create(Array.prototype);
  for (const index in elements) prototype[index] = elements[index];
  // V8 remembers for a literal or `Array()` that its earlier arrays got holes, and later ones hide the bugs of packed arrays.
  // `Array.call()` has no such feedback
  return setPrototypeOf(Array.call(null, 1, 2, 3), prototype);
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

// The caller chooses when to install the setter so it only observes the copy.
export function withIndexSetter(assert, run) {
  let writes = 0;
  let result;
  try {
    result = run(() => defineProperty(Object.prototype, 1, {
      configurable: true,
      set() { writes++; },
    }));
  } finally {
    delete Object.prototype[1];
  }
  assert.same(writes, 0, 'does not invoke an inherited index setter');
  return result;
}

export function checkNoArraySpecies(assert, run) {
  if (!DESCRIPTORS) return;
  const species = getOwnPropertyDescriptor(Array, Symbol.species);
  if (!species || !species.configurable) return;
  let reads = 0;
  try {
    defineProperty(Array, Symbol.species, {
      configurable: true,
      get() {
        reads++;
        return Array;
      },
    });
    run();
  } finally {
    defineProperty(Array, Symbol.species, species);
  }
  assert.same(reads, 0, 'does not read Array[@@species]');
}

// `Array.prototype.concat` nests arrays instead of joining them during the call.
export function withNonSpreadableArrays(run) {
  try {
    defineProperty(Array.prototype, Symbol.isConcatSpreadable, {
      configurable: true,
      // For non-enumerable properties, the `Symbol` polyfill would leave internal data on the prototype.
      enumerable: true,
      value: false,
    });
    return run();
  } finally {
    delete Array.prototype[Symbol.isConcatSpreadable];
  }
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

// `run` calls a method of async iterators with a callback and returns a promise of the first result
export function checkThenableResults(assert, run) {
  const error = new Error('then');
  // `Promise` that is used by the method
  const { constructor } = run(createIterator([1]), () => []);

  // like in `Promise.resolve(result).then()`, `then` of promises of the same constructor is called at once, `then` of other thenables - in a job
  function fulfills(createResult, expected, message) {
    const order = [];
    const result = createResult(order);
    return run(createIterator([1]), () => {
      Promise.resolve().then(() => order.push('job of the callback'));
      return result;
    }).then(() => {
      assert.deepEqual(order, expected, message);
    });
  }

  function rejects(result, expected, message) {
    const order = [];
    return run(createIterator([1], {
      return() {
        order.push('close');
        return { done: true };
      },
    }), () => {
      Promise.resolve().then(() => order.push('job of the callback'));
      return result;
    }).then(() => {
      assert.avoid(message);
    }, error_ => {
      assert.same(error_, error, `${ message }, rejected with the error`);
      assert.deepEqual(order, expected, `${ message }, closes the source once`);
    });
  }

  const broken = constructor.resolve();
  // eslint-disable-next-line unicorn/no-thenable -- required for testing
  broken.then = () => { throw error; };
  const checks = [
    rejects(broken, ['close', 'job of the callback'], '`then` throws'),
    fulfills(order => {
      const thenable = {
        // eslint-disable-next-line unicorn/no-thenable -- required for testing
        then(resolve) {
          order.push(this === thenable ? 'then' : 'wrong receiver of `then`');
          resolve([]);
        },
      };
      return thenable;
    }, ['job of the callback', 'then'], 'a thenable'),
    rejects({
      // eslint-disable-next-line unicorn/no-thenable -- required for testing
      then(_, reject) { reject(error); },
    }, ['job of the callback', 'close'], 'a rejected thenable'),
    fulfills(order => {
      const promise = constructor.resolve([]);
      const { then } = promise;
      promise.constructor = Object;
      // eslint-disable-next-line unicorn/no-thenable -- required for testing
      promise.then = function (...args) {
        order.push('then');
        return then.apply(this, args);
      };
      return promise;
    }, ['job of the callback', 'then'], 'a promise with another constructor'),
  ];

  if (DESCRIPTORS) checks.push(
    rejects(defineProperty(constructor.resolve(), 'then', { get() { throw error; } }), ['close', 'job of the callback'], '`then` getter of a promise throws'),
    rejects(defineProperty({}, 'then', { get() { throw error; } }), ['close', 'job of the callback'], '`then` getter of an object throws'),
    fulfills(order => defineProperty({}, 'then', { get() {
      order.push('get');
      return resolve => {
        order.push('then');
        resolve([]);
      };
    } }), ['get', 'job of the callback', 'then'], '`then` getter of a thenable, called once'),
  );

  return Promise.all(checks).then(() => {
    if (!DESCRIPTORS) return;
    // an application can replace `then` of promises after loading of `core-js`
    let { prototype } = constructor;
    while (!hasOwn(prototype, 'then')) prototype = getPrototypeOf(prototype);
    const descriptor = getOwnPropertyDescriptor(prototype, 'then');

    function restore() {
      defineProperty(prototype, 'then', descriptor);
    }

    return new Promise(resolve => {
      resolve(fulfills(order => {
        const promise = constructor.resolve([]);
        defineProperty(prototype, 'then', {
          configurable: true,
          get() {
            if (this === prototype) throw new Error('not a promise');
            return this === promise ? function (...args) {
              order.push('then');
              return descriptor.value.apply(this, args);
            } : descriptor.value;
          },
        });
        return promise;
      }, ['then', 'job of the callback'], 'replaced `then` of promises'));
    }).then(restore, error_ => {
      restore();
      throw error_;
    });
  });
}

// the same for results without `then` method: objects should not be awaited, like primitives
export function checkNonThenableResults(assert, run) {
  const order = [];
  // eslint-disable-next-line unicorn/no-thenable -- required for testing
  const object = run(createIterator([1]), () => ({ then: 42 })).then(() => order.push('object'));
  const primitive = run(createIterator([1]), () => 42).then(() => order.push('primitive'));
  return Promise.all([object, primitive]).then(() => assert.deepEqual(order, ['object', 'primitive'], 'objects are not awaited'));
}

// `next()` calls from `start` to `end` settle in the reverse order, as soon as all of them are made
export function createReorderedAsyncIterator(elements, start, end, methods) {
  const iterator = createIterator(elements, methods);
  const { next } = iterator;
  const pending = [];
  let calls = 0;
  iterator.next = () => {
    const result = next();
    const call = calls++;
    return call < start || call >= end ? Promise.resolve(result) : new Promise((resolve, reject) => {
      // Keep the regression bounded if the calls are not concurrent.
      const timer = setTimeout(() => reject(new Error('next() calls are not concurrent')), 3e3);
      pending.unshift(() => {
        clearTimeout(timer);
        resolve(result);
      });
      if (pending.length === end - start) Promise.resolve().then(() => {
        for (const settle of pending) settle();
      });
    });
  };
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
  function isExpectedError(error) { return error === expectedError; }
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
  let called = false;
  return createIterable([], {
    next() {
      // Keep the regression bounded if an invalid step is accepted.
      if (called) return { done: true };
      called = true;
      return next();
    },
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
      assert.same(returnCalls, 0, `${ message }, does not close the iterator`);
    }));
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

// Safari 7.1-8 can corrupt a typed array read by the same optimized code as sparse arrays.
function arrayFromView(view) {
  const { length } = view;
  const result = Array(length);
  for (let index = 0; index < length; index++) {
    result[index] = view[index];
  } return result;
}

export function arrayFromArrayLike(source) {
  if (GLOBAL.ArrayBuffer?.isView?.(source)) return arrayFromView(source);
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

function createTrapProxy(target, ops) {
  return new GLOBAL.Proxy(target, {
    get(t, k) {
      ops.push(`get:${ String(k) }`);
      return t[k];
    },
    has(t, k) {
      ops.push(`has:${ String(k) }`);
      return k in t;
    },
    set(t, k, v) {
      ops.push(`set:${ String(k) }`);
      t[k] = v;
      return true;
    },
    deleteProperty(t, k) {
      ops.push(`del:${ String(k) }`);
      return delete t[k];
    },
  });
}

// TC39 ecma262#4103: `Array.prototype.sort` returns `ToObject(this)` without accessing indexed properties when `length <= 1`
export function checkArraySortSingleElement(assert, callSort) {
  function noop() { return 0; }

  assert.throws(() => callSort([10], null), TypeError, 'throws on null comparator for length 1');
  assert.throws(() => callSort([], null), TypeError, 'throws on null comparator for length 0');

  if (FREEZING) {
    const frozen0 = freeze([]);
    const frozen1 = freeze([10]);
    const frozenObj1 = freeze({ 0: 10, length: 1 });
    const frozenObjFloat = freeze({ 0: 10, length: 1.9 });
    assert.same(callSort(frozen0), frozen0, 'frozen empty array');
    assert.same(callSort(frozen1), frozen1, 'frozen single-element array');
    assert.same(callSort(frozen1, noop), frozen1, 'frozen single-element array with comparator');
    assert.same(callSort(frozenObj1), frozenObj1, 'frozen single-element array-like');
    assert.same(callSort(frozenObj1, noop), frozenObj1, 'frozen single-element array-like with comparator');
    assert.same(callSort(frozenObjFloat, noop), frozenObjFloat, 'frozen fractional length-1 array-like');
    assert.throws(() => callSort(frozen1, null), TypeError, 'validates comparator on frozen length-1 array');
    if (STRICT && FREEZES_ARRAY_LENGTH) {
      assert.throws(() => callSort(freeze([2, 1])), TypeError, 'frozen length-2 array still throws');
    }
  }

  if (DESCRIPTORS) {
    assert.throws(() => callSort(defineProperty({}, 'length', {
      get() {
        throw new RangeError('should not read length');
      },
    }), null), TypeError, 'validates comparator before reading length');

    assert.throws(() => callSort(defineProperty({}, 'length', {
      get() {
        throw new RangeError('length error');
      },
    })), RangeError, 'still reads length');

    const readonly1 = defineProperty([10], 0, { writable: false });
    assert.same(callSort(readonly1), readonly1, 'non-writable index 0 without comparator');
    assert.same(callSort(readonly1, noop), readonly1, 'non-writable index 0 with comparator');

    let reads = 0;
    let writes = 0;
    const accessor = {
      get() {
        reads++;
        return 10;
      },
      set() {
        writes++;
      },
    };
    const getterArr = defineProperty([0], 0, accessor);
    const getterObj = defineProperty({ length: 1 }, 0, accessor);
    assert.same(callSort(getterArr), getterArr, 'accessor array without comparator');
    assert.same(callSort(getterArr, noop), getterArr, 'accessor array with comparator');
    assert.same(callSort(getterObj), getterObj, 'accessor array-like without comparator');
    assert.same(callSort(getterObj, noop), getterObj, 'accessor array-like with comparator');
    assert.same(reads, 0, 'does not read index 0 for length 1');
    assert.same(writes, 0, 'does not write index 0 for length 1');

    const getterOnlyArr = defineProperty([0], 0, { get() { return 10; } });
    const getterOnlyObj = defineProperty({ length: 1 }, 0, { get() { return 10; } });
    assert.same(callSort(getterOnlyArr, noop), getterOnlyArr, 'getter-only array with comparator');
    assert.same(callSort(getterOnlyObj, noop), getterOnlyObj, 'getter-only array-like with comparator');

    for (const len of [0, 1]) {
      let lengthReads = 0;
      const generic = defineProperty({ 0: 3, 1: 1 }, 'length', {
        get() {
          lengthReads++;
          return len;
        },
      });
      assert.same(callSort(generic), generic, `generic length ${ len } returns receiver`);
      assert.same(lengthReads, 1, `generic length ${ len } reads length once`);
    }

    let flipped = false;
    const flipping = defineProperty({ 0: 7, 1: 1 }, 'length', {
      get() {
        if (flipped) return 1;
        flipped = true;
        return 2;
      },
    });
    assert.same(callSort(flipping), flipping, 'generic fluctuating length returns receiver');
    assert.same(flipping[0], 1, 'generic fluctuating length sorted #0');
    assert.same(flipping[1], 7, 'generic fluctuating length sorted #1');
  }

  if (typeof GLOBAL.Proxy == 'function') {
    for (const [label, target] of [['array', [10]], ['object', { 0: 10, length: 1 }], ['hole', Array(1)]]) {
      const ops = [];
      const proxy = createTrapProxy(target, ops);
      assert.same(callSort(proxy), proxy, `proxy ${ label } without comparator`);
      assert.deepEqual(ops, ['get:length'], `proxy ${ label } ops without comparator`);
      ops.length = 0;
      assert.same(callSort(proxy, noop), proxy, `proxy ${ label } with comparator`);
      assert.deepEqual(ops, ['get:length'], `proxy ${ label } ops with comparator`);
    }
  }
}

export function checkArrayToSortedSingleElement(assert, callToSorted, callSort) {
  if (DESCRIPTORS) {
    assert.throws(() => callToSorted(defineProperty({}, 'length', {
      get() {
        throw new RangeError('should not read length');
      },
    }), null), TypeError, 'validates comparator before reading length');

    for (const [len, expected] of [[0, []], [1, [7]], [2, [1, 3]]]) {
      let lengthReads = 0;
      const generic = defineProperty({ 0: len === 1 ? 7 : 3, 1: 1 }, 'length', {
        get() {
          lengthReads++;
          return len;
        },
      });
      assert.deepEqual(callToSorted(generic), expected, `generic length ${ len } result`);
      assert.same(lengthReads, 1, `generic length ${ len } reads length once`);
    }

    let flipped = false;
    const flipping = defineProperty({ 0: 7, 1: 1 }, 'length', {
      get() {
        if (flipped) return 1;
        flipped = true;
        return 2;
      },
    });
    assert.deepEqual(callToSorted(flipping), [1, 7], 'generic fluctuating length uses first read');
  }

  assert.notThrows(() => {
    assert.deepEqual(callToSorted([], () => { throw new Error('should not call'); }), [], 'empty result');
    assert.deepEqual(callToSorted([7], () => { throw new Error('should not call'); }), [7], 'single result');
  }, 'does not call comparator for length 0 or 1');

  const sparseSingle = callToSorted(Array(1));
  assert.same(sparseSingle.length, 1, 'sparse length 1');
  assert.true(hasOwn(sparseSingle, 0), 'sparse length 1 own 0');
  assert.same(sparseSingle[0], undefined, 'sparse length 1 value');

  const sym = !Symbol.sham ? Symbol('single') : null;
  if (sym) {
    const symResult = callToSorted([sym]);
    assert.true(hasOwn(symResult, 0), 'single symbol own 0');
    assert.same(symResult[0], sym, 'single symbol value');
  }

  if (typeof GLOBAL.Proxy == 'function') {
    for (const [label, target, expected, expectedOps] of [
      ['empty', { length: 0 }, [], ['get:length']],
      ['length 1', { length: 1, 0: 7 }, [7], ['get:length', 'get:0']],
      ['length 2', { length: 2, 0: 3, 1: 1 }, [1, 3], ['get:length', 'get:0', 'get:1']],
    ]) {
      const ops = [];
      assert.deepEqual(callToSorted(createTrapProxy(target, ops)), expected, `proxy ${ label } result`);
      assert.deepEqual(ops, expectedOps, `proxy ${ label } ops`);
    }
  }

  const ArrayPrototype = Array.prototype;
  const prevProtoLength = ArrayPrototype.length;
  // Safari 5.1 does not update array `length` on `Object.defineProperty`, even for inherited data properties
  ArrayPrototype[1] = 99;
  try {
    assert.deepEqual(callSort([3, 1]), [1, 3], 'sort with trailing inherited index data property');
    assert.deepEqual(callToSorted([3, 1]), [1, 3], 'toSorted with trailing inherited index data property');
  } finally {
    delete ArrayPrototype[1];
    ArrayPrototype.length = prevProtoLength;
  }

  // Safari 5.1 ignores inherited indexed getters and cannot delete configurable indexed accessors on arrays in strict mode;
  // Rhino 1.8+ exposes static Array.findLast. Its native toSorted still uses [[Set]] after the comparator fix.
  // https://github.com/mozilla/rhino/issues/2653
  // eslint-disable-next-line es/no-nonstandard-array-properties -- Rhino 1.8+ detection
  if (DESCRIPTORS && !(RHINO && typeof Array.findLast == 'function')) {
    let indexedAccessorsWork = false;
    try {
      const probe = [];
      defineProperty(probe, 0, { configurable: true, get() { return 42; }, set() { /* empty */ } });
      indexedAccessorsWork = probe[0] === 42 && delete probe[0];
    } catch { /* empty */ }

    function withIndex(holder, key, descriptor, fn) {
      const prevLength = ArrayPrototype.length;
      try {
        if (descriptor) defineProperty(holder, key, descriptor);
        return fn();
      } finally {
        delete holder[key];
        if (holder === ArrayPrototype) ArrayPrototype.length = prevLength;
      }
    }
    function withIndex0(holder, descriptor, fn) {
      return withIndex(holder, 0, descriptor, fn);
    }

    const singleCases = [
      ['[7]', () => [7], 7],
      ['[undefined]', () => [undefined], undefined],
      ['generic length 1', () => ({ length: 1, 0: 7 }), 7],
      ['generic length 1.9', () => ({ length: 1.9, 0: 7 }), 7],
      ['string length 1', () => 'a', 'a'],
    ];
    if (sym) singleCases.push(['[Symbol]', () => [sym], sym]);

    if (indexedAccessorsWork) for (const [label, holder] of [['Array.prototype', ArrayPrototype], ['Object.prototype', Object.prototype]]) {
      let reads = 0;
      let writes = 0;
      const accessor = {
        configurable: true,
        get() {
          reads++;
          return 42;
        },
        set() {
          writes++;
        },
      };

      for (const [caseLabel, makeInput, expected] of singleCases) {
        const input = makeInput();
        writes = 0;
        const result = withIndex0(holder, accessor, () => callToSorted(input));
        assert.same(writes, 0, `${ label } setter not called for ${ caseLabel }`);
        assert.true(hasOwn(result, 0), `${ label } own 0 for ${ caseLabel }`);
        assert.same(result[0], expected, `${ label } value for ${ caseLabel }`);
        if (caseLabel === '[7]') assert.deepEqual(getOwnPropertyDescriptor(result, 0), {
          value: 7,
          writable: true,
          enumerable: true,
          configurable: true,
        }, `${ label } descriptor for [7]`);
      }

      reads = writes = 0;
      const hole1 = withIndex0(holder, accessor, () => callToSorted(Array(1)));
      assert.same(reads, 1, `${ label } getter read once for hole`);
      assert.same(writes, 0, `${ label } setter not called for hole`);
      assert.true(hasOwn(hole1, 0), `${ label } own 0 for hole`);
      assert.same(hole1[0], 42, `${ label } inherited value for hole`);

      for (const [descLabel, desc] of [
        ['getter-only', { configurable: true, get() { return 42; } }],
        ['non-writable', { configurable: true, value: 99, writable: false }],
      ]) {
        const result = withIndex0(holder, desc, () => callToSorted([7]));
        assert.true(hasOwn(result, 0), `${ label } ${ descLabel } own 0`);
        assert.same(result[0], 7, `${ label } ${ descLabel } value`);
      }

      writes = 0;
      const midCall = withIndex0(holder, null, () => callToSorted(defineProperty({ length: 1 }, 0, {
        get() {
          defineProperty(holder, 0, accessor);
          return 7;
        },
      })));
      assert.same(writes, 0, `${ label } mid-call setter not called`);
      assert.true(hasOwn(midCall, 0), `${ label } mid-call own 0`);
      assert.same(midCall[0], 7, `${ label } mid-call value`);

      // Skip when native `sort` invokes or throws on prototype setters (Safari 10 - 13).
      writes = 0;
      const sortIsClean = withIndex0(holder, accessor, () => {
        try {
          callSort([3, 1]);
          return writes === 0;
        } catch {
          return false;
        }
      });
      if (sortIsClean) {
        for (const [caseLabel, makeInput] of [['[7, 3]', () => [7, 3]], ['generic length 2', () => ({ length: 2, 0: 7, 1: 3 })]]) {
          const input = makeInput();
          writes = 0;
          const result = withIndex0(holder, accessor, () => callToSorted(input));
          assert.same(writes, 0, `${ label } setter not called for ${ caseLabel }`);
          assert.true(hasOwn(result, 0), `${ label } own 0 for ${ caseLabel }`);
          assert.deepEqual(result, [3, 7], `${ label } value for ${ caseLabel }`);
        }
        for (const [caseLabel, makeInput, expected] of [
          ['[3, 1]', () => [3, 1], [1, 3]],
          ['[3, 1, 2]', () => [3, 1, 2], [1, 2, 3]],
          ['generic length 3', () => ({ length: 3, 0: 3, 1: 1, 2: 2 }), [1, 2, 3]],
          ['length 10', () => [9, 7, 5, 3, 1, 8, 6, 4, 2, 0], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]],
        ]) {
          const input = makeInput();
          writes = 0;
          const result = withIndex(holder, 1, accessor, () => callToSorted(input));
          assert.same(writes, 0, `${ label }[1] setter not called for ${ caseLabel }`);
          assert.true(hasOwn(result, 1), `${ label }[1] own 1 for ${ caseLabel }`);
          assert.deepEqual(result, expected, `${ label }[1] value for ${ caseLabel }`);
        }
        const genericInput = { length: 3, 0: 3, 1: 1, 2: 2 };
        writes = 0;
        const sortedGeneric = withIndex(holder, 1, accessor, () => callSort(genericInput));
        assert.same(writes, 0, `${ label }[1] setter not called for sort on generic length 3`);
        assert.same(sortedGeneric[0], 1, `${ label }[1] sort generic #0`);
        assert.same(sortedGeneric[1], 2, `${ label }[1] sort generic #1`);
        assert.same(sortedGeneric[2], 3, `${ label }[1] sort generic #2`);
        for (const [descLabel, desc] of [
          ['getter-only', { configurable: true, get() { return 42; } }],
          ['non-writable', { configurable: true, value: 99, writable: false }],
        ]) {
          const result = withIndex(holder, 1, desc, () => callToSorted([3, 1, 2]));
          assert.true(hasOwn(result, 1), `${ label }[1] ${ descLabel } own 1`);
          assert.deepEqual(result, [1, 2, 3], `${ label }[1] ${ descLabel } value`);
        }
      }
    }
  }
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

// In IE and older browsers, a RegExp from an iframe lacks symbol methods or `flags` added by `core-js` to the parent window.
// Use it with the `FOREIGN_REGEXP` flag and before removing the iframe.
export function withForeignRegExp(run) {
  const { document } = GLOBAL;
  const iframe = document.createElement('iframe');
  document.documentElement.appendChild(iframe);
  try {
    // In Firefox 4-14, a RegExp constructed by the parent window inherits from `RegExp.prototype` of the parent window.
    // https://bugzilla.mozilla.org/show_bug.cgi?id=631135
    run(iframe.contentWindow.eval(`(function () {
      function ForeignRegExp(pattern, flags) {
        return new RegExp(pattern, flags);
      }
      ForeignRegExp.prototype = RegExp.prototype;
      return ForeignRegExp;
    })()`));
  } finally {
    document.documentElement.removeChild(iframe);
  }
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
