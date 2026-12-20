/* eslint-disable es/no-bigint -- testing */
QUnit.test('Object.is', assert => {
  const { is } = Object;
  assert.isFunction(is);
  assert.arity(is, 2);
  assert.name(is, 'is');
  assert.looksNative(is);
  assert.nonEnumerable(Object, 'is');
  assert.true(is(1, 1), '1 is 1');
  assert.true(is(NaN, NaN), 'NaN is NaN');
  assert.false(is(0, -0), '0 is not -0');
  assert.false(is({}, {}), '{} is not {}');
  // Rhino 1.7.13-1.9.3 keeps some numbers as integers and others as doubles
  assert.true(is(0, Number('0')), 'zero from a literal and a conversion');
  assert.true(is('a'.length, 1), 'one from a length and a literal');
  assert.true(is('a'.length, Number('1')), 'one from a length and a conversion');
  assert.true(is(-0, -0), '-0 is -0');
  // Hermes < 0.13 compares NaN bits
  // eslint-disable-next-line math/no-static-nan-calculations -- testing
  assert.true(is(NaN, -NaN), 'NaN is NaN with any sign');
  assert.false(is(Number('0'), -0), 'converted 0 is not -0');
  assert.false(is(''.length, -0), 'zero length is not -0');
  if (typeof BigInt == 'function') {
    assert.true(is(BigInt(0), BigInt(0)), '0n is 0n');
    assert.false(is(BigInt(0), 0), '0n is not 0');
  }
});
