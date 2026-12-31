import { PLAIN_CALL_THIS } from '../helpers/constants.js';
import { createIterator } from '../helpers/helpers.js';

import Iterator from '@core-js/pure/es/iterator';

QUnit.test('Iterator#reduce', assert => {
  const { reduce } = Iterator.prototype;

  assert.isFunction(reduce);
  assert.arity(reduce, 1);
  assert.name(reduce, 'reduce');
  assert.nonEnumerableIn(Iterator.prototype, 'reduce');

  assert.same(reduce.call(createIterator([1, 2, 3]), (a, b) => a + b, 1), 7, 'basic functionality');
  assert.same(reduce.call(createIterator([1, 2, 3]), (a, b) => a + b), 6, 'basic functionality, no init');
  assert.same(reduce.call(createIterator([1, 2, 3]), (a, b, counter) => `${ a }${ counter }`, ''), '012', 'counter incremented');
  assert.same(reduce.call(createIterator([1, 2, 3]), (a, b, counter) => `${ a }${ counter }`), '112', 'counter incremented, no init');
  reduce.call(createIterator([2]), function (a, b, counter) {
    assert.same(this, PLAIN_CALL_THIS, 'this');
    assert.same(arguments.length, 3, 'arguments length');
    assert.same(a, 1, 'argument 1');
    assert.same(b, 2, 'argument 2');
    assert.same(counter, 0, 'counter');
  }, 1);

  assert.throws(() => reduce.call(undefined, (a, b) => a + b, 0), TypeError);
  assert.throws(() => reduce.call(null, (a, b) => a + b, 0), TypeError);

  assert.throws(() => reduce.call({}, (a, b) => a + b, 0), TypeError);
  assert.throws(() => reduce.call([], (a, b) => a + b, 0), TypeError);
  assert.throws(() => reduce.call(createIterator([1]), undefined, 1), TypeError);
  assert.throws(() => reduce.call(createIterator([1]), null, 1), TypeError);
  const it = createIterator([1], { return() { this.closed = true; } });
  assert.throws(() => reduce.call(it, {}, 1), TypeError);
  assert.true(it.closed, 'reduce closes iterator on validation error');
  const closable = createIterator([1], { return() { this.closed = true; } });
  assert.throws(() => reduce.call(closable, () => { throw 42; }, 1), error => error === 42, 'callback error propagates');
  assert.true(closable.closed, 'reduce closes iterator on callback error');
  assert.returns(() => reduce.call(createIterator([]), () => false, undefined), undefined, 'correct result on undefined initial parameter');

  // .return() called when callback throws during iteration
  {
    let returnCount = 0;
    const it2 = createIterator([1, 2, 3], {
      return() {
        returnCount++;
        return { done: true, value: undefined };
      },
    });
    assert.throws(() => reduce.call(it2, () => { throw new Error('test'); }, 0), Error);
    assert.same(returnCount, 1, '.return() called when callback throws');
  }
});
