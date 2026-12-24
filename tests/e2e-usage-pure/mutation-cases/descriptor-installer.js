import { restoreProperty } from '../../helpers/restore-property.cjs';

QUnit.test('a descriptor install follows the computed constructor through a realm alias', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Promise, 'try');
  const realm = globalThis;
  try {
    (function (root, key) {
      Object.defineProperty(root[key], 'try', { configurable: true, value: () => 99 });
    })(realm, 'Promise');
    assert.same(Promise.try(() => 7), 99);
    let P;
    try {
      ({ Promise: P } = globalThis);
    } finally { /* empty */ }
    assert.same(P.try(() => 7), 99);
  } finally {
    restoreProperty(Promise, 'try', descriptor);
  }
});
