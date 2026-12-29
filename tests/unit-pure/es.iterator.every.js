import { PLAIN_CALL_THIS } from '../helpers/constants.js';
import { createIterator } from '../helpers/helpers.js';

import Iterator from '@core-js/pure/es/iterator';

QUnit.test('Iterator#every', assert => {
  const { every } = Iterator.prototype;

  assert.isFunction(every);
  assert.arity(every, 1);
  assert.name(every, 'every');
  assert.nonEnumerableIn(Iterator.prototype, 'every');

  assert.true(every.call(createIterator([1, 2, 3]), it => typeof it == 'number'), 'basic functionality #1');
  assert.false(every.call(createIterator([1, 2, 3]), it => it % 2), 'basic functionality #2');
  assert.true(every.call(createIterator([1, 2, 3]), (it, counter) => counter === it - 1), 'counter incremented');
  every.call(createIterator([1]), function (arg, counter) {
    assert.same(this, PLAIN_CALL_THIS, 'this');
    assert.same(arguments.length, 2, 'arguments length');
    assert.same(arg, 1, 'argument');
    assert.same(counter, 0, 'counter');
  });

  assert.throws(() => every.call(undefined, () => { /* empty */ }), TypeError);
  assert.throws(() => every.call(null, () => { /* empty */ }), TypeError);

  assert.throws(() => every.call({}, () => { /* empty */ }), TypeError);
  assert.throws(() => every.call([], () => { /* empty */ }), TypeError);
  assert.throws(() => every.call(createIterator([1]), undefined), TypeError);
  assert.throws(() => every.call(createIterator([1]), null), TypeError);
  const it = createIterator([1], { return() { this.closed = true; } });
  assert.throws(() => every.call(it, {}), TypeError);
  assert.true(it.closed, 'every closes iterator on validation error');
  const closable = createIterator([1], { return() { this.closed = true; } });
  assert.throws(() => every.call(closable, () => { throw 42; }), error => error === 42, 'callback error propagates');
  assert.true(closable.closed, 'every closes iterator on callback error');
  const stopped = createIterator([1, 2], {
    return() {
      this.closed = true;
      return {};
    },
  });
  assert.false(every.call(stopped, value => value !== 1), 'early exit');
  assert.true(stopped.closed, 'every closes iterator on early exit');

  // .return() called on early exit (predicate returns false)
  {
    let returnCount = 0;
    const it2 = createIterator([1, 2, 3], {
      return() {
        returnCount++;
        return { done: true, value: undefined };
      },
    });
    every.call(it2, value => value < 2);
    assert.same(returnCount, 1, '.return() called when predicate returns false');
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
    assert.throws(() => every.call(it3, () => { throw new Error('test'); }), Error);
    assert.same(returnCount, 1, '.return() called when callback throws');
  }
});
