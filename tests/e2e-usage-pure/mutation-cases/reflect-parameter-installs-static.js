import { restoreProperty } from '../../helpers/restore-property.cjs';

QUnit.test('Reflect passed to a function installs a static through its apply method', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Object, 'groupBy');
  function update(R) {
    R.apply.call(null, R.set, null, [Object, 'groupBy', () => 29]);
  }
  try {
    update(Reflect);
    assert.same(Object.groupBy(), 29);
  } finally {
    restoreProperty(Object, 'groupBy', descriptor);
  }
});
