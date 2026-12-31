import { restoreProperty } from '../../helpers/restore-property.cjs';

export function read(replacement) {
  if (replacement) {
    const { parse } = JSON,
          stored = globalThis.Array = replacement;
    return [parse('1'), stored === replacement];
  }
  return Array.from([3])[0];
}

QUnit.test('mutated-slots: a store beside an extracted binding reaches the next call', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'Array');
  const before = read();
  let written, after;
  try {
    written = read({ from: () => [9] });
    after = read();
  } finally {
    restoreProperty(globalThis, 'Array', descriptor);
  }
  assert.same(before, 3);
  assert.deepEqual(written, [1, true]);
  assert.same(after, 9);
});
