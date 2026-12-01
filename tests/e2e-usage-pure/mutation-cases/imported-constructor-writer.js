import { restoreProperty } from '../../helpers/restore-property.cjs';
import HeldMap from '@core-js/pure/actual/map/constructor';

QUnit.test('a parameter write on the pure Map import leaves the global static independent', assert => {
  function put(C) { C.groupBy = () => 81; }
  const saved = Object.getOwnPropertyDescriptor(HeldMap, 'groupBy');
  try {
    const alias = HeldMap;
    put(alias);
    assert.same(HeldMap.groupBy([], String), 81);
    assert.same(Map.groupBy('b', String).get('b')[0], 'b');
  } finally {
    restoreProperty(HeldMap, 'groupBy', saved);
  }
});
