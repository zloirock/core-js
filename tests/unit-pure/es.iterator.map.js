import { PLAIN_CALL_THIS, RHINO_UNDEFINED_RECEIVER_BUG, STRICT_CALL } from '../helpers/constants.js';
import { createIterator, observableReturn } from '../helpers/helpers.js';

import Iterator from '@core-js/pure/es/iterator';

QUnit.test('Iterator#map', assert => {
  const { map } = Iterator.prototype;

  assert.isFunction(map);
  assert.arity(map, 1);
  assert.name(map, 'map');
  assert.nonEnumerable(Iterator.prototype, 'map');

  assert.arrayEqual(map.call(createIterator([1, 2, 3]), it => it ** 2).toArray(), [1, 4, 9], 'basic functionality');
  assert.arrayEqual(map.call(createIterator([1, 2, 3]), (it, counter) => counter).toArray(), [0, 1, 2], 'counter incremented');
  map.call(createIterator([1]), function (arg, counter) {
    assert.same(this, PLAIN_CALL_THIS, 'this');
    assert.same(arguments.length, 2, 'arguments length');
    assert.same(arg, 1, 'argument');
    assert.same(counter, 0, 'counter');
  }).toArray();

  if (!RHINO_UNDEFINED_RECEIVER_BUG) assert.throws(() => map.call(undefined, () => { /* empty */ }), TypeError);
  if (STRICT_CALL) assert.throws(() => map.call(null, () => { /* empty */ }), TypeError);

  assert.throws(() => map.call({}, () => { /* empty */ }).next(), TypeError);
  assert.throws(() => map.call([], () => { /* empty */ }).next(), TypeError);
  assert.throws(() => map.call(createIterator([1]), undefined), TypeError);
  assert.throws(() => map.call(createIterator([1]), null), TypeError);
  const it = createIterator([1], { return() { this.closed = true; } });
  assert.throws(() => map.call(it, {}), TypeError);
  assert.true(it.closed, 'map closes iterator on validation error');
  const closable = createIterator([1], { return() { this.closed = true; } });
  assert.throws(() => map.call(closable, () => { throw 42; }).next(), error => error === 42, 'callback error propagates');
  assert.true(closable.closed, 'map closes iterator on callback error');

  {
    let returnCount = 0;
    const it2 = createIterator([1], {
      return() {
        returnCount++;
        return { done: true, value: undefined };
      },
    });
    const mapped = map.call(it2, x => x);
    mapped.next();
    mapped.next(); // exhaust
    mapped.return();
    assert.same(returnCount, 0, '.return() on exhausted iterator does not call underlying return');
  }

  {
    const source = createIterator([1], observableReturn);
    assert.deepEqual(map.call(source, x => x).return(), { value: undefined, done: true }, '.return() on not started helper');
    assert.same(source.returnCalls, 1, '.return() on not started helper closes source');
    const invalidReturn = map.call(createIterator([1], { return: () => 1 }), x => x);
    assert.throws(() => invalidReturn.return(), TypeError, '.return() validates result of underlying return');
    const throwingReturn = map.call(createIterator([1], { return() { throw 42; } }), x => x);
    assert.throws(() => throwingReturn.return(), error => error === 42, '.return() propagates error of underlying return');
  }

  {
    const mapped = map.call({ next: () => mapped.next() }, x => x);
    assert.throws(() => mapped.next(), TypeError, 'throws on re-entering a running helper');
  }

  {
    const mapped = map.call({ next: () => mapped.return() }, x => x);
    assert.throws(() => mapped.next(), TypeError, '.return() throws on a running helper');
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
    assert.throws(() => map.call(it3, () => { throw new Error('test'); }).next(), Error);
    assert.same(returnCount, 1, '.return() called when callback throws');
  }

  // https://issues.chromium.org/issues/336839115
  const invalid = map.call({ next: null }, () => { /* empty */ });
  assert.throws(() => invalid.next(), TypeError, '`next` is validated lazily');
});
