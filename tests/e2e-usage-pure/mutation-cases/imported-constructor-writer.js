import { restoreProperty } from '../../helpers/restore-property.cjs';
import HeldMap from '@core-js/pure/actual/map/constructor';
import HeldPromise from '@core-js/pure/actual/promise/constructor';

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

QUnit.test('a skipped parameter write leaves the imported Promise static available', assert => {
  function put(target, enabled) {
    (enabled ? target : {}).try = () => 'custom';
  }
  put(globalThis, false);
  put(HeldPromise, false);
  return HeldPromise.try(() => 7).then(value => {
    assert.same(value, 7);
  });
});
