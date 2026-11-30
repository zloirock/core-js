import { restoreProperty } from '../../helpers/restore-property.cjs';

QUnit.test('a stored Reflect.apply installs the method on its effective target', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Object, 'groupBy');
  try {
    const install = Reflect.apply.bind(null, Reflect.set, null);
    install([Object, 'groupBy', () => 7]);
    assert.same(Object.groupBy(), 7);
    const args = [Object, 'groupBy', () => 11];
    args[2] = () => 19;
    Reflect.set.call(null, ...args);
    assert.same(Object.groupBy(), 19);
    const rebind = Reflect.apply.bind(null).bind({}, Reflect.set, null);
    rebind([Object, 'groupBy', function () { return this === Object; }]);
    assert.same(Object.groupBy(), true);
  } finally {
    restoreProperty(Object, 'groupBy', descriptor);
  }
});
