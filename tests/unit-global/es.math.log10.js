import { createConversionChecker } from '../helpers/helpers.js';

QUnit.test('Math.log10', assert => {
  const { log10 } = Math;
  assert.isFunction(log10);
  assert.name(log10, 'log10');
  assert.arity(log10, 1);
  assert.looksNative(log10);
  assert.nonEnumerable(Math, 'log10');
  assert.same(log10(''), log10(0));
  assert.same(log10(NaN), NaN);
  // Known Firefox 4-5 failure for this NaN result.
  assert.same(log10(-1), NaN);
  assert.same(log10(0), -Infinity);
  assert.same(log10(-0), -Infinity);
  assert.same(log10(1), 0);
  assert.same(log10(Infinity), Infinity);
  assert.same(log10(0.1), -1);
  assert.closeTo(log10(0.5), -0.3010299956639812, 1e-11);
  assert.closeTo(log10(1.5), 0.17609125905568124, 1e-11);
  assert.closeTo(log10(5), 0.6989700043360189, 1e-11);
  assert.closeTo(log10(50), 1.6989700043360187, 1e-11);
  assert.same(log10(1000), 3);
  assert.closeTo(log10(0.9999999999999999), -4.821637332766436e-17, 1e-31);
  // exact on powers of ten, unlike `log(x) * LOG10E`
  assert.same(log10(1e15), 15);
  assert.same(log10(1e-61), -61);
  assert.same(log10(1e308), 308);
  assert.same(log10(1e-307), -307);
  // strictly increasing next to a power of ten
  assert.true(log10(1e15 + 1e3) > 15);
  // subnormals are too far from powers of ten for an integer logarithm
  assert.true(log10(1e-312) < -312);

  const checker = createConversionChecker(0.5);
  assert.closeTo(log10(checker), -0.3010299956639812, 1e-11);
  assert.same(checker.$valueOf, 1, 'valueOf calls');
  assert.same(checker.$toString, 0, 'toString calls');
});
