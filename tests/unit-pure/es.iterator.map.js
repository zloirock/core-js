import { createIterator } from '../helpers/helpers.js';
import { STRICT, STRICT_THIS } from '../helpers/constants.js';

import Iterator from 'core-js-pure/es/iterator';

QUnit.test('Iterator#map', assert => {
  const { map } = Iterator.prototype;

  assert.isFunction(map);
  assert.arity(map, 1);
  assert.name(map, 'map');
  assert.nonEnumerable(Iterator.prototype, 'map');

  assert.arrayEqual(map.call(createIterator([1, 2, 3]), it => it ** 2).toArray(), [1, 4, 9], 'basic functionality');
  assert.arrayEqual(map.call(createIterator([1, 2, 3]), (it, counter) => counter).toArray(), [0, 1, 2], 'counter incremented');
  map.call(createIterator([1]), function (arg, counter) {
    assert.same(this, STRICT_THIS, 'this');
    assert.same(arguments.length, 2, 'arguments length');
    assert.same(arg, 1, 'argument');
    assert.same(counter, 0, 'counter');
  }).toArray();

  if (STRICT) {
    assert.throws(() => map.call(undefined, () => { /* empty */ }), TypeError);
    assert.throws(() => map.call(null, () => { /* empty */ }), TypeError);
  }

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
    const mapped = map.call({ next: () => mapped.next() }, x => x);
    assert.throws(() => mapped.next(), TypeError, 'throws on re-entering a running helper');
  }

  // https://issues.chromium.org/issues/336839115
  const invalid = map.call({ next: null }, () => { /* empty */ });
  assert.throws(() => invalid.next(), TypeError, '`next` is validated lazily');
});
