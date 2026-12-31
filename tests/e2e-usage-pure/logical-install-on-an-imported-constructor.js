import { withTemporaryProperty } from '../helpers/restore-property.cjs';
import M from '@core-js/pure/actual/map/constructor';

let calls = 0;
function key() {
  calls++;
  return 'groupBy';
}

export function install(fallback) {
  M[key()] ??= fallback;
}

export function read(xs, f) {
  return M.groupBy(xs, f);
}

QUnit.test('a logical install through a computed key keeps the imported method live', assert => {
  withTemporaryProperty(M, 'groupBy', undefined, () => {
    install(() => 'user');
    install(() => 'other');
    assert.same(read([1], String), 'user');
    assert.same(calls, 2);
  });
});
