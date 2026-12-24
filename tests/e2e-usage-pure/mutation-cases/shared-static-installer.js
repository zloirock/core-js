import { restoreProperty, withTemporaryProperty } from '../../helpers/restore-property.cjs';

// Keep the constructor visible when the post pass receives CommonJS.
const P = require('@core-js/pure/full/promise/constructor');

QUnit.test('a shared installer compares its argument with the supplied constructor', assert => {
  function put(target, value) { target.try = value; }
  const realm = Object.getOwnPropertyDescriptor(globalThis, 'try');
  const method = Object.getOwnPropertyDescriptor(P, 'try');
  try {
    put(globalThis, () => 1);
    const before = withTemporaryProperty(P, 'try', undefined, () => P.try(() => 7));
    put(Promise, () => 99);
    assert.same(P.try(() => 7), 99);
    put(Promise, undefined);
    assert.same(P.try, undefined);
    return before.then(value => assert.same(value, 7));
  } finally {
    restoreProperty(P, 'try', method);
    restoreProperty(globalThis, 'try', realm);
  }
});
