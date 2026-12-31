import { withTemporaryProperty } from '../helpers/restore-property.cjs';
import M from '@core-js/pure/actual/map/constructor';

let calls = '';
function key() {
  calls += 'k';
  return 'groupBy';
}
function suffix() {
  calls += 's';
  return 'By';
}
function fallback() {
  calls += 'f';
  return () => 'user';
}

export function install(template) {
  if (template) M[`${ key() }`] ??= fallback();
  // eslint-disable-next-line prefer-template -- Exercise addition with a call in the right operand.
  else M['group' + suffix()] ||= fallback();
}

export function read(xs, f) {
  return M.groupBy(xs, f);
}

QUnit.test('composed keys on an imported constructor run once before the fallback', assert => {
  for (const template of [true, false]) {
    withTemporaryProperty(M, 'groupBy', undefined, () => {
      calls = '';
      install(template);
      install(template);
      assert.same(read([1], String), 'user');
      assert.same(calls, template ? 'kfk' : 'sfs');
    });
  }
});
