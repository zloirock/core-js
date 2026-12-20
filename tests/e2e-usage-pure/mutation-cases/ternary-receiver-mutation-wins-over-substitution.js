import { restoreProperty } from '../../helpers/restore-property.cjs';

// A ternary receiver names a built-in through either branch. The patch and read must
// route through the same constructor; cleanup in another module cannot mark this slot.
QUnit.test('mutated-statics: ternary-receiver mutation wins over substitution', assert => {
  function patched() { return 'ternary-win'; }
  const useP = true;
  const originalDescriptor = Object.getOwnPropertyDescriptor(Promise, 'any');

  (useP ? Promise : Map).any = patched;
  try {
    assert.same(Promise.any([]), 'ternary-win');
  } finally {
    restoreProperty(Promise, 'any', originalDescriptor);
  }
});

QUnit.test('mutated-statics: writing a static on a selected parameter', assert => {
  function read(flag) {
    (function (target) {
      (flag ? target : {}).from = () => 99;
    })(Array);
    return Array.from([7]);
  }
  const original = Object.getOwnPropertyDescriptor(Array, 'from');
  try {
    assert.deepEqual(read(false), [7]);
    assert.same(read(true), 99);
  } finally {
    restoreProperty(Array, 'from', original);
  }
});
