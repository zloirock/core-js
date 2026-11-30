import { restoreProperty } from '../../helpers/restore-property.cjs';

QUnit.test('a spread with three operands writes the target and a fourth selects the receiver', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Object, 'groupBy');
  const holder = {};
  function run(extend) {
    const args = [Object, 'groupBy', () => 81];
    if (extend) {
      args[3] = holder;
      args[4] = 1;
    }
    Reflect.set(...args);
    return Object.groupBy('ab', String);
  }
  try {
    assert.same(run(true).a[0], 'a');
    assert.same(holder.groupBy(), 81);
    assert.same(run(false), 81);
  } finally {
    restoreProperty(Object, 'groupBy', descriptor);
  }
});

QUnit.test('apply reads the argument array by index when its iterator would throw', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Object, 'groupBy');
  const holder = {};
  function put(receiver) {
    const args = [Object, 'groupBy', () => 73];
    if (receiver) args[3] = receiver;
    args[Symbol.iterator] = () => { throw new Error('unexpected iterator'); };
    Reflect.set.apply(null, args);
  }
  try {
    put(holder);
    assert.same(holder.groupBy(), 73);
    assert.same(Object.groupBy('ab', String).a[0], 'a');
    put(null);
    assert.same(Object.groupBy('ab', String), 73);
  } finally {
    restoreProperty(Object, 'groupBy', descriptor);
  }
});
