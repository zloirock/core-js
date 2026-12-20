import { restoreProperty } from '../../helpers/restore-property.cjs';

QUnit.test('a factory result installs the static on its actual argument', assert => {
  function put(C) { C.groupBy = () => 18; }
  function get() { return put; }
  const descriptor = Object.getOwnPropertyDescriptor(Object, 'groupBy');
  try {
    const write = get();
    write(Object);
    assert.same(Object.groupBy(18), 18);
  } finally {
    restoreProperty(Object, 'groupBy', descriptor);
  }
});
