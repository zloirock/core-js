import { checkIteratorStepErrorsAsync, checkThenableResults, createIterator, createIterable, createReorderedAsyncIterator, observableReturn } from '../helpers/helpers.js';
import { DESCRIPTORS, STRICT, STRICT_THIS } from '../helpers/constants.js';

const { from } = AsyncIterator;

QUnit.test('AsyncIterator#flatMap', assert => {
  const { flatMap } = AsyncIterator.prototype;

  assert.isFunction(flatMap);
  assert.arity(flatMap, 1);
  assert.name(flatMap, 'flatMap');
  assert.looksNative(flatMap);
  assert.nonEnumerable(AsyncIterator.prototype, 'flatMap');

  if (STRICT) {
    assert.throws(() => flatMap.call(undefined, () => { /* empty */ }), TypeError);
    assert.throws(() => flatMap.call(null, () => { /* empty */ }), TypeError);
  }

  assert.throws(() => flatMap.call(createIterator([1]), undefined), TypeError);
  assert.throws(() => flatMap.call(createIterator([1]), null), TypeError);
  assert.throws(() => flatMap.call(createIterator([1]), {}), TypeError);

  return flatMap.call(createIterator([1, [], 2, createIterable([3, 4]), [5, 6]]), it => typeof it == 'number' ? [-it] : it).toArray().then(it => {
    assert.arrayEqual(it, [-1, -2, 3, 4, 5, 6], 'basic functionality');
    return flatMap.call(createIterator([1]), function (arg, counter) {
      assert.same(this, STRICT_THIS, 'this');
      assert.same(arguments.length, 2, 'arguments length');
      assert.same(arg, 1, 'argument');
      assert.same(counter, 0, 'counter');
      return [arg];
    }).toArray();
  }).then(() => {
    return flatMap.call(createIterator([1]), () => { throw 42; }).toArray();
  }).then(() => {
    assert.avoid();
  }, error => {
    assert.same(error, 42, 'rejection on a callback error');
  });
});

QUnit.test('AsyncIterator#flatMap, closing the source', assert => {
  const { flatMap } = AsyncIterator.prototype;
  const error = new Error('mapper');

  function closes(callback, message) {
    const iterator = createIterator([1, 2], observableReturn);
    return flatMap.call(iterator, callback).toArray().then(() => {
      assert.avoid(message);
    }, error_ => {
      assert.same(error_, error, message);
      assert.same(iterator.returnCalls, 1, `${ message }: closed once`);
    });
  }

  return closes(() => { throw error; }, 'mapper exception').then(() => {
    return closes(() => Promise.reject(error), 'mapper rejection');
  }).then(() => {
    const iterator = createIterator([1, 2], observableReturn);
    return flatMap.call(iterator, () => 42).toArray().then(() => {
      assert.avoid('primitive mapper result');
    }, error_ => {
      assert.true(error_ instanceof TypeError, 'primitive mapper result');
      assert.same(iterator.returnCalls, 1, 'primitive mapper result: closed once');
    });
  });
});

QUnit.test('AsyncIterator#flatMap, errors of the source', assert => {
  const { flatMap } = AsyncIterator.prototype;
  return checkIteratorStepErrorsAsync(assert, iterable => flatMap.call(iterable[Symbol.iterator](), () => []).next());
});

QUnit.test('AsyncIterator#flatMap, errors of the inner iterator', assert => {
  const { flatMap } = AsyncIterator.prototype;
  return checkIteratorStepErrorsAsync(assert, iterable => {
    const source = createIterator([iterable[Symbol.iterator]()], observableReturn);
    return flatMap.call(source, it => it).next().catch(error => {
      assert.same(source.returnCalls, 1, 'closes the source once');
      throw error;
    });
  });
});

QUnit.test('AsyncIterator#flatMap, thenable results of the callback', assert => {
  const { flatMap } = AsyncIterator.prototype;
  return checkThenableResults(assert, (iterator, callback) => flatMap.call(iterator, callback).next());
});

QUnit.test('AsyncIterator#flatMap, objects from the callback are not awaited', assert => {
  const { flatMap } = AsyncIterator.prototype;
  const log = [];
  return flatMap.call(createIterator([1]), () => {
    // eslint-disable-next-line unicorn/prefer-promise-try -- should run in a microtask
    Promise.resolve().then(() => log.push('microtask'));
    return {
      next() {
        log.push('inner.next');
        return { value: undefined, done: true };
      },
    };
  }).next().then(() => {
    assert.deepEqual(log, ['inner.next', 'microtask']);
  });
});

QUnit.test('AsyncIterator#flatMap, overlapping next() calls', assert => {
  const { flatMap } = AsyncIterator.prototype;

  // values correspond to the order of requests, and there are no values after the end
  function check(elements, argument, expected, message) {
    const helper = flatMap.call(createIterator(elements), argument);
    const requests = [];
    const results = [];
    for (let i = 0; i < expected.length + 2; i++) {
      requests.push(helper.next());
      results.push(i < expected.length ? { value: expected[i], done: false } : { value: undefined, done: true });
    }
    return Promise.all(requests).then(it => assert.deepEqual(it, results, message));
  }

  return Promise.all([
    check([1, 2], it => [it, it * 10], [1, 10, 2, 20], 'iterables'),
    check([1, 2, 3], it => Promise.resolve(createIterator(it === 2 ? [] : [it, it * 10])), [1, 10, 3, 30], 'async mapper'),
  ]);
});

QUnit.test('AsyncIterator#flatMap, overlapping next() calls, inner reads settle out of order', assert => {
  const { flatMap } = AsyncIterator.prototype;
  const counters = [];
  const helper = flatMap.call(createIterator([1, 2]), (it, counter) => {
    counters.push(counter);
    return createReorderedAsyncIterator([it, it * 10], 0, it === 1 ? 4 : 2);
  });
  const requests = [helper.next(), helper.next(), helper.next(), helper.next()];
  return Promise.all(requests).then(results => {
    assert.deepEqual(results, [
      { value: 1, done: false },
      { value: 10, done: false },
      { value: 2, done: false },
      { value: 20, done: false },
    ], 'order of values');
    assert.arrayEqual(counters, [0, 1], 'counters');
  });
});

QUnit.test('AsyncIterator#flatMap, overlapping next() calls, results do not wait for previous ones', assert => {
  const { flatMap } = AsyncIterator.prototype;
  const settled = [];
  const gate = Promise.withResolvers();
  const first = createIterator([1, 2]);
  const { next } = first;
  first.next = () => {
    const result = next();
    // a later value of this iterator is enough to know that the first request gets this value
    return result.value === 1 ? gate.promise.then(() => result) : result;
  };
  const helper = flatMap.call(createIterator([first, [3, 4]]), it => it);

  function request() {
    return helper.next().then(({ value }) => settled.push(value));
  }

  const firstRequest = request();
  const others = Promise.all([request(), request(), request()]);
  // Keep the regression bounded if other results wait for the first one.
  const timer = setTimeout(gate.resolve, 1e3);
  return others.then(() => {
    clearTimeout(timer);
    gate.resolve();
    return firstRequest;
  }).then(() => {
    assert.arrayEqual(settled, [2, 3, 4, 1]);
  });
});

QUnit.test('AsyncIterator#flatMap, overlapping next() calls, a late end of a previous inner iterator', assert => {
  const { flatMap } = AsyncIterator.prototype;
  const done = { value: undefined, done: true };
  const pending = Promise.withResolvers();
  const steps = [{ value: 1, done: false }, pending.promise, done, done];
  const first = { next: () => steps.shift() };
  const second = createIterator([2, 3]);
  const { next } = second;
  second.next = () => {
    pending.resolve(done);
    return next();
  };
  const helper = flatMap.call(createIterator([first, second]), it => it);
  return Promise.all([helper.next(), helper.next(), helper.next(), helper.next()]).then(results => {
    assert.deepEqual(results, [
      { value: 1, done: false },
      { value: 2, done: false },
      { value: 3, done: false },
      done,
    ]);
  });
});

QUnit.test('AsyncIterator#flatMap, overlapping next() calls, an error of a previous inner iterator', assert => {
  const { flatMap } = AsyncIterator.prototype;
  const error = new Error('inner');
  const log = [];

  function closable(name, methods) {
    return createIterator([1], {
      return() {
        log.push(name);
        return Promise.resolve({ done: true });
      },
      ...methods,
    });
  }

  const pending = Promise.withResolvers();
  let reads = 0;
  const failing = closable('failing', {
    next() {
      return reads++ ? { value: undefined, done: true } : pending.promise;
    },
  });
  const open = closable('open', {
    next() {
      pending.reject(error);
      return { value: 2, done: false };
    },
  });
  const helper = flatMap.call(closable('source', createIterator([failing, open])), it => it);
  const requests = [helper.next(), helper.next()];
  return requests[0].then(() => {
    assert.avoid();
  }, error_ => {
    assert.same(error_, error, 'the request of this value is rejected');
    assert.deepEqual(log, ['open', 'source'], 'the open inner iterator and the source are closed');
    return Promise.all([requests[1], helper.next()]);
  }).then(results => {
    assert.deepEqual(results, [{ value: 2, done: false }, { value: undefined, done: true }], 'other requests');
  });
});

QUnit.test('AsyncIterator#flatMap, overlapping next() calls, several errors of the inner iterator', assert => {
  const { flatMap } = AsyncIterator.prototype;
  const source = createIterator([1], observableReturn);
  const helper = flatMap.call(source, () => ({ next: () => Promise.reject(new TypeError()) }));

  function rejects(promise) {
    return promise.then(() => assert.avoid(), error => assert.true(error instanceof TypeError));
  }

  return Promise.all([rejects(helper.next()), rejects(helper.next())]).then(() => {
    assert.same(source.returnCalls, 1, 'the source is closed once');
  });
});

QUnit.test('AsyncIterator#flatMap, return() during a pending next() call', assert => {
  const { flatMap } = AsyncIterator.prototype;
  const mapperError = new Error('mapper');
  const innerError = new Error('inner');
  const done = { value: undefined, done: true };

  function check(phase, expected, error) {
    const log = [];
    const outcomes = {};
    let closing;

    function step(name) {
      log.push(name);
      if (name === phase) closing = helper.return();
    }

    function settle(name, promise) {
      return promise.then(result => {
        outcomes[name] = { result };
      }, error_ => {
        outcomes[name] = { error: error_ };
      });
    }

    const source = createIterator([1, 2], {
      return() {
        log.push('source.return');
        return { done: true };
      },
    });

    const inner = {
      next() {
        step('inner.next');
        return Promise.resolve({ value: undefined, done: true });
      },
      return() {
        log.push('inner.return');
        // eslint-disable-next-line unicorn/prefer-promise-try -- finish the closing in a microtask
        return Promise.resolve().then(() => {
          log.push('inner closed');
          if (error === innerError) throw error;
          return { done: true };
        });
      },
    };

    const helper = flatMap.call(source, () => {
      step('mapper');
      // eslint-disable-next-line unicorn/prefer-promise-try -- return the result in a microtask
      return Promise.resolve().then(() => {
        step('mapper result');
        if (error === mapperError) throw error;
        return inner;
      });
    });

    return Promise.all([
      settle('first', helper.next()),
      settle('second', helper.next()),
    ]).then(() => settle('return', closing)).then(() => {
      assert.deepEqual(log, expected, `${ phase }: closing order`);
      if (error) assert.same(outcomes.first.error, error, `${ phase }: next() rejection`);
      else assert.deepEqual(outcomes.first.result, done, `${ phase }: next() result`);
      assert.deepEqual(outcomes.second.result, done, `${ phase }: overlapping next() result`);
      assert.deepEqual(outcomes.return.result, done, `${ phase }: return() result`);
    });
  }

  return Promise.all([
    // the source is closed at once: the mapper can wait for that
    check('mapper', ['mapper', 'source.return', 'mapper result', 'inner.return', 'inner closed']),
    check('mapper result', ['mapper', 'mapper result', 'source.return', 'inner.return', 'inner closed']),
    check('mapper result', ['mapper', 'mapper result', 'source.return', 'inner.return', 'inner closed'], innerError),
    check('mapper result', ['mapper', 'mapper result', 'source.return'], mapperError),
    // the open inner iterator is closed first
    check('inner.next', ['mapper', 'mapper result', 'inner.next', 'inner.return', 'inner closed', 'source.return']),
  ]);
});

QUnit.test('AsyncIterator#flatMap, return() while the source is read', assert => {
  const { flatMap } = AsyncIterator.prototype;
  const iterator = createIterator([1], observableReturn);
  const helper = flatMap.call(iterator, () => assert.avoid('the mapper is not called'));
  const requests = [helper.next(), helper.next(), helper.return(), helper.next()];
  assert.same(iterator.returnCalls, 1, 'does not wait for the pending request');
  return Promise.all(requests).then(results => {
    for (const result of results) assert.deepEqual(result, { value: undefined, done: true });
    assert.same(iterator.returnCalls, 1, 'closed once');
  });
});

if (DESCRIPTORS) QUnit.test('AsyncIterator#flatMap, return() in a getter of the source result', assert => {
  const { flatMap } = AsyncIterator.prototype;

  function check(key) {
    const step = Object.defineProperty({ value: 1, done: false }, key, { get() {
      helper.return();
      return key === 'value' && 1;
    } });
    if (key === 'done') Object.defineProperty(step, 'value', { get: () => assert.avoid('`value` is not read after closing') });
    const helper = flatMap.call(createIterator([], { next: () => step }), () => assert.avoid(`${ key }: the mapper is not called`));
    return helper.next().then(result => {
      assert.deepEqual(result, { value: undefined, done: true }, key);
    });
  }

  return Promise.all([check('done'), check('value')]);
});

QUnit.test('AsyncIterator#flatMap, the source is closed only once', assert => {
  const { flatMap } = AsyncIterator.prototype;
  const error = new Error('callback');

  function check(returnInCallback, message) {
    let closed = 0;
    const helper = flatMap.call(createIterator([1, 2], {
      return() {
        if (closed++ === 0 && !returnInCallback) helper.return();
        return { done: true };
      },
    }), () => {
      if (returnInCallback) helper.return();
      throw error;
    });
    return helper.next().then(() => {
      assert.avoid(message);
    }, error_ => {
      assert.same(error_, error, message);
      assert.same(closed, 1, `${ message }: closed once`);
      return helper.next();
    }).then(result => {
      assert.deepEqual(result, { value: undefined, done: true }, `${ message }: done after the error`);
    });
  }

  return check(true, 'an error after return()').then(() => check(false, 'return() during the closing'));
});

QUnit.test('AsyncIterator#flatMap, inner iterator async close on return', assert => {
  assert.expect(3);
  const async = assert.async();

  let innerReturnAwaited = false;

  const outer = from({
    next() {
      return Promise.resolve({ value: [1, 2, 3], done: false });
    },
    return() {
      assert.true(innerReturnAwaited, 'inner return() fully awaited before outer return()');
      return Promise.resolve({ value: undefined, done: true });
    },
    [Symbol.asyncIterator]() { return this; },
  });

  const helper = outer.flatMap(arr => {
    let i = 0;
    return {
      next() {
        return Promise.resolve(i < arr.length
          ? { value: arr[i++], done: false }
          : { value: undefined, done: true });
      },
      return() {
        assert.required('inner return() called');
        return new Promise(resolve => {
          setTimeout(() => {
            innerReturnAwaited = true;
            resolve({ value: undefined, done: true });
          }, 50);
        });
      },
      [Symbol.asyncIterator]() { return this; },
    };
  });

  helper.next().then(first => {
    assert.same(first.value, 1, 'got first value');
    return helper.return();
  }).then(() => {
    async();
  }, () => {
    assert.avoid();
    async();
  });
});

QUnit.test('AsyncIterator#flatMap, return() validates inner return result', assert => {
  assert.expect(1);
  const async = assert.async();

  const outer = from({
    next() {
      return Promise.resolve({ value: [1, 2], done: false });
    },
    return() {
      return Promise.resolve({ value: undefined, done: true });
    },
    [Symbol.asyncIterator]() { return this; },
  });

  const helper = outer.flatMap(arr => {
    let i = 0;
    return {
      next() {
        return Promise.resolve(i < arr.length
          ? { value: arr[i++], done: false }
          : { value: undefined, done: true });
      },
      return() {
        return null;
      },
      [Symbol.asyncIterator]() { return this; },
    };
  });

  helper.next().then(() => {
    return helper.return();
  }).then(() => {
    assert.avoid();
    async();
  }, error => {
    assert.true(error instanceof TypeError, 'TypeError when inner return() returns non-object');
    async();
  });
});
