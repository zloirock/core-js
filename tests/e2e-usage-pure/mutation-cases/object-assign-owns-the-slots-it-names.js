import { restoreProperty } from '../../helpers/restore-property.cjs';

// `Object.assign` is the one call whose writes this file can name, so handing it a container does
// not blind every other slot: the keys it installs are recorded one by one, and a sibling slot
// keeps its substitution. before the fix the target escaped like an argument of any other call,
// and the wildcard beside the precise records blocked the whole container
QUnit.test('mutated-statics: Object.assign owns the slots it names', assert => {
  const box = { patched: null, live: [1, 2, 3] };
  Object.assign(box, { patched: () => 'ASSIGNED' });
  assert.same(box.patched(), 'ASSIGNED');
  // the sibling slot the call never names still resolves through the polyfill
  assert.same(box.live.at(-1), 3);
});

QUnit.test('mutated-statics: Object.assign on a selected parameter beside a direct write', assert => {
  function read(flag) {
    (function (target) {
      target.other = 1;
      Object.assign(flag ? target : {}, { from: () => 99 });
    })(Array);
    return Array.from([7]);
  }
  const original = Object.getOwnPropertyDescriptor(Array, 'from');
  const other = Object.getOwnPropertyDescriptor(Array, 'other');
  try {
    assert.deepEqual(read(false), [7]);
    assert.same(read(true), 99);
  } finally {
    restoreProperty(Array, 'from', original);
    restoreProperty(Array, 'other', other);
  }
});
