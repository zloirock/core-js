import { DESCRIPTORS, GLOBAL, STRICT } from '../helpers/constants.js';

import join from 'core-js-pure/es/array/join';
import defineProperty from 'core-js-pure/es/object/define-property';

QUnit.test('Array#join', assert => {
  assert.isFunction(join);
  assert.same(join([1, 2, 3], undefined), '1,2,3');
  assert.same(join('123'), '1,2,3');
  assert.same(join('123', '|'), '1|2|3');
  assert.same(join(['a', 'b'], ''), 'ab', 'empty separator');
  assert.same(join([1, null, undefined, 2], '|'), '1|||2', 'null and undefined contribute empty strings');

  if (DESCRIPTORS) {
    for (const target of [Array(2), { length: 2 }]) {
      let reads = 0;
      defineProperty(target, 0, { get() { return ++reads; } });
      assert.same(join(target), '1,', 'uses the first value of index 0');
      assert.same(reads, 1, 'reads index 0 once');
    }
  }

  if (typeof GLOBAL.Proxy?.revocable == 'function') {
    const { proxy, revoke } = GLOBAL.Proxy.revocable([], {});
    assert.same(join(proxy, { toString: revoke }), '', 'does not access an empty receiver after converting the separator');
  }

  if (STRICT) {
    assert.throws(() => join(null), TypeError);
    assert.throws(() => join(undefined), TypeError);
  }
});
