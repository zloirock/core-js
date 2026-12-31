import { restoreProperty } from '../../helpers/restore-property.cjs';

// A rewritten static pattern splits the declaration that also saves a constructor or extends it.
// The saved constructor keeps serving its static after another call replaces the global slot.
const { parse } = JSON,
      Alias = Array,
      Heir = class extends Array { /* empty */ };

function patch(value) {
  globalThis.Array = value;
}

QUnit.test('mutated-slots: a constructor saved beside a rewritten pattern keeps its static after the slot is replaced', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'Array');
  function read(source) {
    const result = Alias.from(source, parse);
    return [result.length, result[0], result[1]];
  }
  function Shim() { /* empty */ }
  const inherited = Heir.from('34', parse);
  assert.true(inherited instanceof Heir);
  assert.deepEqual([inherited.length, inherited[0], inherited[1]], [2, 3, 4]);
  assert.deepEqual(read('34'), [2, 3, 4]);
  let after;
  try {
    patch(Shim);
    after = read('56');
  } finally {
    restoreProperty(globalThis, 'Array', descriptor);
  }
  assert.deepEqual(after, [2, 5, 6]);
});
