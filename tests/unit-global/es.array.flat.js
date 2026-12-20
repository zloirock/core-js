import { DESCRIPTORS, GLOBAL, RHINO, STRICT } from '../helpers/constants.js';

QUnit.test('Array#flat', assert => {
  const { flat } = Array.prototype;
  const { defineProperty } = Object;
  assert.isFunction(flat);
  assert.name(flat, 'flat');
  assert.arity(flat, 0);
  assert.looksNative(flat);
  assert.nonEnumerable(Array.prototype, 'flat');
  assert.deepEqual([].flat(), []);
  let array = [1, [2, 3], [4, [5, 6]]];
  assert.deepEqual(array.flat(0), array);
  // eslint-disable-next-line unicorn/no-unnecessary-array-flat-depth -- testing
  assert.deepEqual(array.flat(1), [1, 2, 3, 4, [5, 6]]);
  assert.deepEqual(array.flat(), [1, 2, 3, 4, [5, 6]]);
  assert.deepEqual(array.flat(2), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(array.flat(3), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(array.flat(-1), array);
  assert.deepEqual(array.flat(Infinity), [1, 2, 3, 4, 5, 6]);
  if (STRICT) {
    assert.throws(() => flat.call(null), TypeError);
    assert.throws(() => flat.call(undefined), TypeError);
  }
  if (DESCRIPTORS) {
    assert.returns(() => flat.call(defineProperty({ length: -1 }, 0, {
      enumerable: true,
      get() {
        throw new Error();
      },
    })).length, 0, 'uses ToLength');
  }
  assert.true(Array.prototype[Symbol.unscopables].flat, 'In Array#@@unscopables');
  const source = { 0: 1, length: 1 };
  const depth = { valueOf() {
    source.length = 0;
    return 1;
  } };
  assert.deepEqual(flat.call(source, depth), [1], 'reads length before converting depth');
  array = [1];
  array.constructor = null;
  assert.returns(() => [array].flat()[0], 1, 'ignores the constructor of a nested array');
  const error = new Error();
  const badDepth = { valueOf() { throw error; } };
  assert.throws(() => array.flat(badDepth), caught => caught === error, 'converts depth before creating the species result');
  array = [];
  // eslint-disable-next-line object-shorthand -- constructor
  array.constructor = { [Symbol.species]: function () {
    return { foo: 1 };
  } };
  // eslint-disable-next-line es/no-nonstandard-array-prototype-properties -- @@species
  assert.same(array.flat().foo, 1, '@@species');
  array[0] = 1;
  assert.false('length' in array.flat(), 'does not set length on the species result');
});

QUnit.test('Array#flat, nested arrays', assert => {
  const depth = 32;
  const leaf = [42];
  let nested = leaf;
  for (let i = 0; i < depth; i++) nested = [nested];
  const input = [nested, nested];
  assert.deepEqual(input.flat(Infinity), [42, 42], 'visits both occurrences of a shared array');
  const partial = input.flat(depth);
  assert.same(partial[0], leaf, 'stops at the requested depth');
  assert.same(partial[1], leaf, 'restores the depth for the next element');
  const { Proxy } = GLOBAL;
  if (typeof Proxy == 'function') {
    const handler = {
      // Old Firefox reports a length of 0 for array proxies without a get trap.
      get: (target, key) => target[key],
      defineProperty() { throw new Error('unexpected write to source'); },
    };
    const readonly = new Proxy([new Proxy([42], handler)], handler);
    assert.deepEqual(readonly.flat(Infinity), [42], 'does not define properties on source arrays');
  }
  if (DESCRIPTORS) {
    const cycle = [];
    let reads = 0;
    Object.defineProperty(cycle, 0, { get() { return ++reads < 3 ? cycle : nested; } });
    assert.deepEqual(cycle.flat(Infinity), [42], 'handles deep nesting after a getter leaves a cycle');
  }
});

QUnit.test('Array#flat, cyclic arrays', assert => {
  const cycle = [];
  const other = [cycle];
  cycle[0] = other;
  assert.same(cycle.flat(8)[0], other, 'finite depth on a cycle');
  if (DESCRIPTORS) {
    let reads = 0;
    let stopAt = 32;
    const outer = [cycle, 2];
    const stop = new Error('stop');
    let fail = false;
    Object.defineProperty(other, 0, { get() {
      if (++reads !== stopAt) return [cycle];
      if (fail) throw stop;
      outer[1] = 3;
      outer[2] = 4;
      return 42;
    } });
    assert.deepEqual(outer.flat(Infinity), [42, 3], 'resumes at the next index within the original length');
    assert.same(reads, stopAt, 'reads the element again on reentry');
    reads = 0;
    // Let a broken implementation finish so it cannot hang the test runner.
    stopAt = 100000;
    // Rhino's interpreter can reach stopAt, while native flat throws an uncatchable Java StackOverflowError.
    // https://github.com/mozilla/rhino/issues/570#issuecomment-7895000549
    if (!RHINO) {
      assert.throws(() => cycle.flat(Infinity), 'an unbounded cycle exhausts the stack');
    }
    reads = 0;
    const depth = 3 * stopAt;
    stopAt = 32;
    assert.deepEqual(cycle.flat(depth), [42], 'finite depth permits the getter to finish');
    reads = 0;
    stopAt = 3;
    fail = true;
    assert.throws(() => cycle.flat(Infinity), error => error === stop, 'propagates a getter exception');
  }
});
