import { PLAIN_CALL_THIS } from '../helpers/constants.js';
import { createIterator } from '../helpers/helpers.js';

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
    assert.same(this, PLAIN_CALL_THIS, 'this');
    assert.same(arguments.length, 2, 'arguments length');
    assert.same(arg, 1, 'argument');
    assert.same(counter, 0, 'counter');
  });

  assert.throws(() => some.call(undefined, () => { /* empty */ }), TypeError);
  assert.throws(() => some.call(null, () => { /* empty */ }), TypeError);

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

  // .return() called on early exit (predicate returns true)
  {
    let returnCount = 0;
    const it2 = createIterator([1, 2, 3], {
      return() {
        returnCount++;
        return { done: true, value: undefined };
      },
    });
    some.call(it2, value => value === 2);
    assert.same(returnCount, 1, '.return() called when predicate returns true');
  }

  // .return() called when callback throws during iteration
  {
    let returnCount = 0;
    const it3 = createIterator([1, 2, 3], {
      return() {
        returnCount++;
        return { done: true, value: undefined };
      },
    });
    assert.throws(() => some.call(it3, () => { throw new Error('test'); }), Error);
    assert.same(returnCount, 1, '.return() called when callback throws');
  }
});
