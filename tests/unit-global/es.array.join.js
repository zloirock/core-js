import { DESCRIPTORS, GLOBAL, NODE, STRICT } from '../helpers/constants.js';

QUnit.test('Array#join', assert => {
  const { join } = Array.prototype;
  assert.isFunction(join);
  assert.arity(join, 1);
  assert.name(join, 'join');
  assert.looksNative(join);
  assert.nonEnumerable(Array.prototype, 'join');
  assert.same(join.call([1, 2, 3], undefined), '1,2,3');
  assert.same(join.call('123'), '1,2,3');
  assert.same(join.call('123', '|'), '1|2|3');
  assert.same(join.call(['a', 'b'], ''), 'ab', 'empty separator');
  assert.same(join.call([1, null, undefined, 2], '|'), '1|||2', 'null and undefined contribute empty strings');

  // Preserve V8's treatment of cycles. Other engines can throw on recursion.
  if (NODE) {
    const cycle = ['a'];
    cycle[1] = cycle;
    assert.same(join.call(cycle, '|'), 'a|', 'skips a cyclic reference');
    cycle[1] = ['b', cycle];
    assert.same(join.call(cycle, '|'), 'a|b,', 'skips an indirect cyclic reference');
  }

  if (DESCRIPTORS) {
    for (const target of [Array(2), { length: 2 }]) {
      let reads = 0;
      Object.defineProperty(target, 0, { get() { return ++reads; } });
      assert.same(join.call(target), '1,', 'uses the first value of index 0');
      assert.same(reads, 1, 'reads index 0 once');
    }
  }

  if (typeof GLOBAL.Proxy?.revocable == 'function') {
    const { proxy, revoke } = GLOBAL.Proxy.revocable([], {});
    assert.same(join.call(proxy, { toString: revoke }), '', 'does not access an empty receiver after converting the separator');
  }

  if (STRICT) {
    assert.throws(() => join.call(null, 0), TypeError);
    assert.throws(() => join.call(undefined, 0), TypeError);
  }
});
