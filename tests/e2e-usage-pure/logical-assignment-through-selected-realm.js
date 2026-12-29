import { withTemporaryProperty } from '../helpers/restore-property.cjs';

export function install(flag, other, fallback) {
  const { parse } = JSON,
        g = flag ? globalThis : { Object: other },
        C = g.Object;
  return C.values ??= fallback(parse);
}

export function replace(flag, fallback) {
  const C = (flag ? globalThis : { Array: {} }).Array;
  return C.from &&= fallback;
}

QUnit.test('logical assignment through a selected realm preserves the slot and the result', assert => {
  const other = {};
  let calls = 0;
  function fallback(parse) {
    calls++;
    return parse('7');
  }
  assert.same(install(false, other, fallback), 7);
  assert.same(install(false, other, fallback), 7);
  assert.same(calls, 1);
  withTemporaryProperty(Array.prototype, 'values', undefined, () => {
    const list = [3];
    assert.same(install(false, list, fallback).call(list).next().value, 3);
    assert.same(calls, 1);
    assert.same(Object.getOwnPropertyDescriptor(list, 'values'), undefined);
  });
  withTemporaryProperty(Object, 'values', undefined, () => {
    assert.same(install(true, other, fallback), 7);
    assert.same(Object.getOwnPropertyDescriptor(Object, 'values').value, 7);
  });
  withTemporaryProperty(Array, 'from', () => 1, () => {
    assert.same(replace(true, fallback), fallback);
    assert.same(Object.getOwnPropertyDescriptor(Array, 'from').value, fallback);
    assert.same(replace(false, fallback), undefined);
  });
});
