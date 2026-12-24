import { withTemporaryProperty } from '../../helpers/restore-property.cjs';

QUnit.test('a shim sees an absent native static through its realm parameter', assert => {
  withTemporaryProperty(Array, 'from', undefined, () => {
    (function (root) {
      if (!root.Array.from) root.Array.from = () => 'user';
    })(globalThis);
    assert.same(Array.from([1]), 'user');
  });
});
