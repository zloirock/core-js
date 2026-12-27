import { restoreProperty } from '../../helpers/restore-property.cjs';

// a property is read off a local alias of a constructor and the constructor's global slot is
// replaced afterwards, the read sitting in a declaration a rewritten static pattern splits
QUnit.test('mutated-slots: a constructor alias read before the slot is replaced, in a declaration a rewritten pattern splits', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'Map');
  function replace(shim) {
    const Ctor = Map;
    const { parse } = JSON,
          label = Ctor.name;
    globalThis.Map = shim;
    return [parse('[1]'), typeof label, globalThis.Map];
  }
  function ShimMap() { /* empty */ }
  try {
    assert.deepEqual(replace(ShimMap), [[1], 'string', ShimMap]);
  } finally {
    restoreProperty(globalThis, 'Map', descriptor);
  }
});
