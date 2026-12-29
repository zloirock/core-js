import { PLAIN_CALL_THIS } from '../helpers/constants.js';
import { createIterator } from '../helpers/helpers.js';

import Iterator from '@core-js/pure/es/iterator';

QUnit.test('Iterator#forEach', assert => {
  const { forEach } = Iterator.prototype;

  assert.isFunction(forEach);
  assert.arity(forEach, 1);
  assert.name(forEach, 'forEach');
  assert.nonEnumerableIn(Iterator.prototype, 'forEach');

  const array = [];

  forEach.call(createIterator([1, 2, 3]), it => array.push(it));

  assert.arrayEqual(array, [1, 2, 3], 'basic functionality');

  const counters = [];

  forEach.call(createIterator([1, 2, 3]), (it, counter) => counters.push(counter));

  assert.arrayEqual(counters, [0, 1, 2], 'counter incremented');

  forEach.call(createIterator([1]), function (arg, counter) {
    assert.same(this, PLAIN_CALL_THIS, 'this');
    assert.same(arguments.length, 2, 'arguments length');
    assert.same(arg, 1, 'argument');
    assert.same(counter, 0, 'counter');
  });

  assert.throws(() => forEach.call(undefined, () => { /* empty */ }), TypeError);
  assert.throws(() => forEach.call(null, () => { /* empty */ }), TypeError);

  assert.throws(() => forEach.call({}, () => { /* empty */ }), TypeError);
  assert.throws(() => forEach.call([], () => { /* empty */ }), TypeError);
  assert.throws(() => forEach.call(createIterator([1]), undefined), TypeError);
  assert.throws(() => forEach.call(createIterator([1]), null), TypeError);
  const it = createIterator([1], { return() { this.closed = true; } });
  assert.throws(() => forEach.call(it, {}), TypeError);
  assert.true(it.closed, 'forEach closes iterator on validation error');
  const closable = createIterator([1], { return() { this.closed = true; } });
  assert.throws(() => forEach.call(closable, () => { throw 42; }), error => error === 42, 'callback error propagates');
  assert.true(closable.closed, 'forEach closes iterator on callback error');

  // .return() called when callback throws during iteration
  {
    let returnCount = 0;
    const it2 = createIterator([1, 2, 3], {
      return() {
        returnCount++;
        return { done: true, value: undefined };
      },
    });
    assert.throws(() => forEach.call(it2, () => { throw new Error('test'); }), Error);
    assert.same(returnCount, 1, '.return() called when callback throws');
  }
});
