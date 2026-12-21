import { restoreProperty } from '../../helpers/restore-property.cjs';

QUnit.test('a computed install and a later extraction share the constructor', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Promise, 'try');
  try {
    (function (root, key) {
      root[key].try = () => 'user';
    })(globalThis, 'Promise');
    let P;
    try {
      ({ Promise: P } = globalThis);
    } finally { /* empty */ }
    assert.same(P.try(() => 7), 'user');
  } finally {
    restoreProperty(Promise, 'try', descriptor);
  }
});
