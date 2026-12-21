import { DESCRIPTORS, RHINO, STRICT } from '../helpers/constants.js';

const { create, defineProperty } = Object;

QUnit.test('Array#reverse', assert => {
  const { reverse } = Array.prototype;
  assert.isFunction(reverse);
  assert.arity(reverse, 0);
  assert.name(reverse, 'reverse');
  assert.looksNative(reverse);
  assert.nonEnumerable(Array.prototype, 'reverse');
  const a = [1, 2.2, 3.3];
  function fn() {
    +a;
    a.reverse();
  }
  fn();
  assert.arrayEqual(a, [3.3, 2.2, 1]);
  const negative = { 0: 1, 1: 2, length: -4294967294 };
  assert.same(reverse.call(negative), negative);
  assert.same(negative[0], 1, 'negative length');
  const object = { 0: 'a', 1: 'b', 4: 'c', 6: 'd', length: 7 };
  assert.same(reverse.call(object), object);
  assert.deepEqual(object, { 0: 'd', 2: 'c', 5: 'b', 6: 'a', length: 7 }, 'swaps elements and holes');
  const inherited = create({ 0: 1 });
  inherited.length = 2;
  reverse.call(inherited);
  assert.same(inherited[1], 1, 'moves inherited elements');
  if (DESCRIPTORS) {
    const stop = new Error();
    const large = defineProperty({ length: 2 }, 1, { get() { throw stop; } });
    let stopped = false;
    try {
      reverse.call(large);
    } catch (error) {
      stopped = error === stop;
    }
    assert.true(stopped, 'stops on the upper getter');
    if (stopped) {
      large.length = 4294967297;
      const upper = new Error();
      defineProperty(large, 4294967296, { get() { throw upper; } });
      assert.throws(() => reverse.call(large), error => error === upper, 'starts at the full upper index');
    }
    if (!RHINO) {
      const locked = defineProperty({ length: 2 }, 0, { value: 1 });
      assert.throws(() => reverse.call(locked), TypeError, 'cannot delete a non-configurable element');
    }
  }
  if (STRICT) {
    assert.throws(() => reverse.call(null, () => { /* empty */ }, 1), TypeError);
    assert.throws(() => reverse.call(undefined, () => { /* empty */ }, 1), TypeError);
  }
});
