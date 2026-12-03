import { restoreProperty } from '../../helpers/restore-property.cjs';

QUnit.test('mutated-statics: Reflect.set receiver-host mutation wins over substitution', assert => {
  function patched() { return 'receiver-win'; }
  const originalDescriptor = Object.getOwnPropertyDescriptor(Promise, 'reject');

  Reflect.set({}, 'reject', patched, Promise);
  try {
    assert.same(Promise.reject('x'), 'receiver-win');
  } finally {
    restoreProperty(Promise, 'reject', originalDescriptor);
  }
});

QUnit.test('the appended argument selects the receiver even when the list is parenthesized', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Array, 'from');
  const mapDescriptor = Object.getOwnPropertyDescriptor(Map, 'from');
  function appendReceiver(args) { args.push(Array); }
  function read(install) {
    const args = [Map, 'from', () => [71]];
    // eslint-disable-next-line @stylistic/no-extra-parens -- unplugin retains these parentheses in its AST
    if (install) appendReceiver((args));
    Reflect.set(...args);
    return Array.from([2]);
  }
  try {
    assert.deepEqual(read(false), [2]);
    assert.deepEqual(read(true), [71]);
  } finally {
    restoreProperty(Array, 'from', descriptor);
    restoreProperty(Map, 'from', mapDescriptor);
  }
});
