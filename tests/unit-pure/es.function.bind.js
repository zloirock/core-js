import { checkNoArraySpecies, withNonSpreadableArrays } from '../helpers/helpers.js';

import bind from 'core-js-pure/es/function/bind';

QUnit.test('Function#bind', assert => {
  assert.isFunction(bind);
  const object = { a: 42 };
  assert.same(bind(function () {
    return this.a;
  }, object)(), 42);
  // eslint-disable-next-line prefer-arrow-callback -- required for `new`
  assert.same(new (bind(function () { /* empty */ }, object))().a, undefined);
  function C(a, b) {
    this.a = a;
    this.b = b;
  }
  const instance = new (bind(C, null, 1))(2);
  assert.true(instance instanceof C);
  assert.same(instance.a, 1);
  assert.same(instance.b, 2);
  assert.same(bind(it => it, null, 42)(), 42);
  const regExpTest = bind(RegExp.prototype.test, /a/);
  assert.true(regExpTest('a'));
  const Date2017 = bind(Date, null, 2017);
  const date = new Date2017(11);
  assert.true(date instanceof Date);
  assert.same(date.getFullYear(), 2017);
  assert.same(date.getMonth(), 11);
  const collect = bind((...args) => args, null, 1, 2);
  assert.deepEqual(collect(), [1, 2], 'only bound arguments');
  assert.deepEqual(withNonSpreadableArrays(() => collect(3, undefined)), [1, 2, 3, undefined], 'bound and passed arguments');
  assert.deepEqual(collect(4), [1, 2, 4], 'calls do not affect each other');
  checkNoArraySpecies(assert, () => collect(3));
});
