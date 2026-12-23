import { STRICT } from '../helpers/constants.js';
import { checkIteratorStepErrorsAsync, createIterator, createReorderedAsyncIterator, observableReturn } from '../helpers/helpers.js';

import AsyncIterator from 'core-js-pure/actual/async-iterator';
import Promise from 'core-js-pure/es/promise';
import Symbol from 'core-js-pure/es/symbol';

QUnit.test('AsyncIterator#take', assert => {
  const { take } = AsyncIterator.prototype;

  assert.isFunction(take);
  assert.arity(take, 1);
  assert.name(take, 'take');
  assert.nonEnumerable(AsyncIterator.prototype, 'take');

  if (STRICT) {
    assert.throws(() => take.call(undefined, 1), TypeError);
    assert.throws(() => take.call(null, 1), TypeError);
  }

  assert.throws(() => take.call(createIterator([1, 2, 3]), -1), RangeError, 'negative');
  assert.throws(() => take.call(createIterator([1, 2, 3]), NaN), RangeError, 'NaN');

  return take.call(createIterator([1, 2, 3]), 2).toArray().then(it => {
    assert.arrayEqual(it, [1, 2], 'basic functionality');
    return take.call(createIterator([1, 2, 3]), 1.5).toArray();
  }).then(it => {
    assert.arrayEqual(it, [1], 'float');
    return take.call(createIterator([1, 2, 3]), 4).toArray();
  }).then(it => {
    assert.arrayEqual(it, [1, 2, 3], 'big');
    return take.call(createIterator([1, 2, 3]), 0).toArray();
  }).then(it => {
    assert.arrayEqual(it, [], 'zero');
  });
});

QUnit.test('AsyncIterator#take, return() does not pass extra argument', assert => {
  assert.expect(2);
  const async = assert.async();

  let returnArgs;
  const iter = {
    i: 0,
    next() { return { value: ++this.i, done: false }; },
    return(...args) { returnArgs = args; return { value: undefined, done: true }; },
    [Symbol.iterator]() { return this; },
  };

  AsyncIterator.from(iter).take(1).toArray().then(() => {
    assert.same(returnArgs.length, 0, 'return() called with no arguments');
    assert.true(true, 'take completes successfully');
    async();
  }).catch(() => {
    assert.avoid();
    async();
  });
});

QUnit.test('AsyncIterator#take, return() result validated as object', assert => {
  const { take } = AsyncIterator.prototype;
  // `AsyncIterator.from` is not used here since its wrapper for sync iterators validates this result itself
  const iterator = createIterator([1, 2], { return() { return 42; } });

  return take.call(iterator, 1).toArray().then(() => {
    assert.avoid();
  }, error => {
    assert.true(error instanceof TypeError, 'rejects with TypeError when return() gives non-object');
  });
});

QUnit.test('AsyncIterator#take, errors of the source', assert => {
  const { take } = AsyncIterator.prototype;
  return checkIteratorStepErrorsAsync(assert, iterable => take.call(iterable[Symbol.iterator](), 1).next());
});

QUnit.test('AsyncIterator#take, overlapping next() calls', assert => {
  const { filter, take } = AsyncIterator.prototype;
  const done = { value: undefined, done: true };

  function check(source, iterator, expected, closed, message) {
    const helper = take.call(source, 2);
    return Promise.all([helper.next(), helper.next(), helper.next(), helper.next()]).then(results => {
      assert.deepEqual(results, expected, `${ message }: results`);
      assert.same(iterator.returnCalls, closed, `${ message }: closing`);
    });
  }

  const long = createReorderedAsyncIterator([1, 2, 3], 0, 2, observableReturn);
  const short = createIterator([1], observableReturn);
  const filtered = createIterator([1, 2, 3, 4, 5], observableReturn);

  return Promise.all([
    check(long, long, [{ value: 1, done: false }, { value: 2, done: false }, done, done], 1, 'reads settle out of order'),
    check(short, short, [{ value: 1, done: false }, done, done, done], 0, 'the source ends before the limit'),
    // closing of the source should not lose values that are not found yet
    check(filter.call(filtered, it => it % 2), filtered, [{ value: 1, done: false }, { value: 3, done: false }, done, done], 1, 'filtered source'),
  ]);
});

QUnit.test('AsyncIterator#take, the source is closed after pending requests', assert => {
  const { take } = AsyncIterator.prototype;
  const log = [];

  function check(explicit) {
    let settle;
    const helper = take.call({
      next() {
        return new Promise(resolve => {
          settle = () => {
            log.push('read');
            resolve({ value: 1, done: false });
          };
        });
      },
      return() {
        log.push('return');
        return { done: true };
      },
    }, 1);
    const requests = [helper.next(), helper.next()];
    if (explicit) requests.push(helper.return());
    settle();
    return Promise.all(requests).then(([first, ...others]) => {
      assert.deepEqual(first, { value: 1, done: false }, 'value');
      for (const result of others) assert.deepEqual(result, { value: undefined, done: true }, 'end');
    });
  }

  return check(false).then(() => {
    assert.arrayEqual(log, ['read', 'return'], 'by the limit');
    log.length = 0;
    return check(true);
  }).then(() => {
    assert.arrayEqual(log, ['return', 'read'], '`return()` does not wait');
  });
});

QUnit.test('AsyncIterator#take, a request over the limit does not wait after the end of the source', assert => {
  const { take } = AsyncIterator.prototype;
  const error = new Error('source');

  function check(finish, second, message) {
    const outcomes = {};
    const first = Promise.withResolvers();
    let reads = 0;
    let closed = 0;
    const helper = take.call({
      next() {
        return reads++ ? finish() : first.promise;
      },
      return() {
        closed++;
        return { done: true };
      },
    }, 2);

    function request(name) {
      return helper.next().then(({ value, done }) => {
        outcomes[name] = done ? 'done' : value;
      }, error_ => {
        outcomes[name] = error_;
      });
    }

    const pending = request('first');
    const others = Promise.all([request('second'), request('third')]);
    // Keep the regression bounded if other results wait for the first one.
    const timer = setTimeout(() => first.resolve({ value: 1, done: false }), 1e3);
    return others.then(() => {
      clearTimeout(timer);
      assert.false('first' in outcomes, `${ message }: does not wait for the pending read`);
      first.resolve({ value: 1, done: false });
      return pending;
    }).then(() => {
      assert.same(outcomes.first, 1, `${ message }: the pending read`);
      assert.same(outcomes.second, second, `${ message }: the last read`);
      assert.same(outcomes.third, 'done', `${ message }: the request over the limit`);
      assert.same(closed, 0, `${ message }: the source is not closed`);
    });
  }

  return check(() => ({ value: undefined, done: true }), 'done', 'end').then(() => {
    return check(() => Promise.reject(error), error, 'error');
  });
});
