import { createIterator } from '../helpers/helpers.js';
import { STRICT, STRICT_THIS } from '../helpers/constants.js';

import Iterator from '@core-js/pure/es/iterator';

QUnit.test('Iterator#some', assert => {
  const { some } = Iterator.prototype;

  assert.isFunction(some);
  assert.arity(some, 1);
  assert.name(some, 'some');
  assert.nonEnumerableIn(Iterator.prototype, 'some');

  assert.true(some.call(createIterator([1, 2, 3]), it => it % 2), 'basic functionality #1');
  assert.false(some.call(createIterator([1, 2, 3]), it => typeof it == 'string'), 'basic functionality #2');
  assert.true(some.call(createIterator([1, 2, 3]), (it, counter) => counter === 2), 'counter incremented');
  some.call(createIterator([1]), function (arg, counter) {
    assert.same(this, STRICT_THIS, 'this');
    assert.same(arguments.length, 2, 'arguments length');
    assert.same(arg, 1, 'argument');
    assert.same(counter, 0, 'counter');
  });

  if (STRICT) {
    assert.throws(() => some.call(undefined, () => { /* empty */ }), TypeError);
    assert.throws(() => some.call(null, () => { /* empty */ }), TypeError);
  }

  assert.throws(() => some.call({}, () => { /* empty */ }), TypeError);
  assert.throws(() => some.call([], () => { /* empty */ }), TypeError);
  assert.throws(() => some.call(createIterator([1]), undefined), TypeError);
  assert.throws(() => some.call(createIterator([1]), null), TypeError);
  const it = createIterator([1], { return() { this.closed = true; } });
  assert.throws(() => some.call(it, {}), TypeError);
  assert.true(it.closed, 'some closes iterator on validation error');
  const closable = createIterator([1], { return() { this.closed = true; } });
  assert.throws(() => some.call(closable, () => { throw 42; }), error => error === 42, 'callback error propagates');
  assert.true(closable.closed, 'some closes iterator on callback error');
  const stopped = createIterator([1, 2], {
    return() {
      this.closed = true;
      return {};
    },
  });
  assert.true(some.call(stopped, value => value === 1), 'early exit');
  assert.true(stopped.closed, 'some closes iterator on early exit');
});
