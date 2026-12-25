import {
  BUN,
  BUN_VERSION,
  DENO,
  DESCRIPTORS,
  GLOBAL,
  HAS_FALSY_CALLABLE,
  NATIVE,
  NODE,
  PROTO,
  RHINO,
  SAFARI_PROMISE_FALSY_CALLABLE_BUG,
  STRICT,
} from '../helpers/constants.js';
import { nativeSubclass } from '../helpers/helpers.js';

const Symbol = GLOBAL.Symbol || {};
const { setPrototypeOf, create } = Object;

QUnit.test('Promise', assert => {
  assert.isFunction(Promise);
  assert.arity(Promise, 1);
  assert.name(Promise, 'Promise');
  assert.looksNative(Promise);
  assert.throws(() => {
    Promise();
  }, 'throws w/o `new`');
  new Promise(function (resolve, reject) {
    assert.isFunction(resolve, 'resolver is function');
    assert.isFunction(reject, 'rejector is function');
    if (STRICT) assert.same(this, undefined, 'correct executor context');
  });
});

if (DESCRIPTORS) QUnit.test('Promise operations order', assert => {
  let $resolve;
  assert.expect(1);
  const EXPECTED_ORDER = RHINO ? 'HABC' : 'DEHAFGBC';
  const async = assert.async();
  let result = '';
  // eslint-disable-next-line unicorn/prefer-promise-with-resolvers -- testing the Promise constructor
  const promise1 = new Promise(resolve => {
    $resolve = resolve;
  });
  $resolve({
    // eslint-disable-next-line unicorn/no-thenable -- required for testing
    then() {
      result += 'A';
      throw new Error();
    },
  });
  promise1.catch(() => {
    result += 'B';
  });
  promise1.catch(() => {
    result += 'C';
    clearTimeout(timer);
    assert.same(result, EXPECTED_ORDER);
    async();
  });
  // Rhino 1.7.14-1.9.3 throws synchronously instead of rejecting when the `then` getter throws.
  if (!RHINO) {
    let $resolve2;
    // eslint-disable-next-line unicorn/prefer-promise-with-resolvers -- testing the Promise constructor
    const promise2 = new Promise(resolve => {
      $resolve2 = resolve;
    });
    // eslint-disable-next-line unicorn/no-thenable -- required for testing
    $resolve2(Object.defineProperty({}, 'then', {
      get() {
        result += 'D';
        throw new Error();
      },
    }));
    result += 'E';
    promise2.catch(() => {
      result += 'F';
    });
    promise2.catch(() => {
      result += 'G';
    });
  }
  result += 'H';
  // the fallback only exists for an order that never reaches `C`, so disarm it on the order
  // that does: in node an armed timer keeps the process alive for its whole delay
  const timer = setTimeout(() => {
    if (!~result.indexOf('C')) {
      assert.same(result, EXPECTED_ORDER);
      async();
    }
  }, 1e3);
});

QUnit.test('Promise#then', assert => {
  assert.isFunction(Promise.prototype.then);
  if (NATIVE) assert.arity(Promise.prototype.then, 2);
  assert.name(Promise.prototype.then, 'then');
  assert.looksNative(Promise.prototype.then);
  assert.nonEnumerable(Promise.prototype, 'then');
  let promise = new Promise(resolve => {
    resolve(42);
  });
  const FakePromise1 = promise.constructor = function (executor) {
    executor(() => { /* empty */ }, () => { /* empty */ });
  };
  const FakePromise2 = FakePromise1[Symbol.species] = function (executor) {
    executor(() => { /* empty */ }, () => { /* empty */ });
  };
  assert.true(promise.then(() => { /* empty */ }) instanceof FakePromise2, 'subclassing, @@species pattern');
  promise = new Promise(resolve => {
    resolve(42);
  });
  promise.constructor = function (executor) {
    executor(() => { /* empty */ }, () => { /* empty */ });
  };
  assert.true(promise.then(() => { /* empty */ }) instanceof Promise, 'subclassing, incorrect `this` pattern');
  promise = new Promise(resolve => {
    resolve(42);
  });
  const FakePromise3 = promise.constructor = function (executor) {
    executor(() => { /* empty */ }, () => { /* empty */ });
  };
  FakePromise3[Symbol.species] = function () { /* empty */ };
  assert.throws(() => {
    promise.then(() => { /* empty */ });
  }, 'NewPromiseCapability validations, #1');
  FakePromise3[Symbol.species] = function (executor) {
    executor(null, () => { /* empty */ });
  };
  assert.throws(() => {
    promise.then(() => { /* empty */ });
  }, 'NewPromiseCapability validations, #2');
  FakePromise3[Symbol.species] = function (executor) {
    executor(() => { /* empty */ }, null);
  };
  assert.throws(() => {
    promise.then(() => { /* empty */ });
  }, 'NewPromiseCapability validations, #3');
});

QUnit.test('Promise#then, a handler returns an object', assert => {
  const ready = Promise.resolve();
  const log = [];
  let reads = 0;
  let result;
  ready.then(() => {
    log.push('handler');
    return {
      // eslint-disable-next-line unicorn/no-thenable -- required for testing
      then(resolve) {
        log.push('then');
        resolve('value');
      },
    };
  }).then(value => log.push(value));
  const object = {};
  // eslint-disable-next-line unicorn/no-thenable -- required for testing
  if (DESCRIPTORS) Object.defineProperty(object, 'then', { get() { reads++; } });
  ready.then(() => object).then(value => { result = value; });
  const cycle = ready.then(() => cycle);
  return ready.then(() => log.push(1)).then(() => log.push(2)).then(() => log.push(3)).then(() => {
    assert.deepEqual(log, ['handler', 1, 'then', 2, 'value', 3], 'thenable, operations order');
    assert.same(result, object, 'not a thenable');
    if (DESCRIPTORS) assert.same(reads, 1, 'not a thenable, `then` is read once');
    return cycle;
  }).then(() => assert.avoid(), error => {
    assert.true(error instanceof TypeError, 'own promise');
  });
});

if (HAS_FALSY_CALLABLE && !SAFARI_PROMISE_FALSY_CALLABLE_BUG) QUnit.test('Promise, document.all as a handler and as `then`', assert => {
  const { all } = document;
  const ready = Promise.resolve(0);
  // eslint-disable-next-line unicorn/no-thenable -- required for testing
  const thenable = { then: all };
  function avoid() {
    assert.avoid('document.all as `then` never settles a promise');
  }
  Promise.resolve(thenable).then(avoid, avoid);
  ready.then(() => thenable).then(avoid, avoid);
  const rejected = Promise.reject(0).then(undefined, all);
  return ready.then(all).then(value => {
    assert.same(value, all(0), 'onFulfilled');
    return rejected;
  }).then(value => {
    assert.same(value, all(0), 'onRejected');
  });
});

QUnit.test('Promise#@@toStringTag', assert => {
  assert.same(Promise.prototype[Symbol.toStringTag], 'Promise', 'Promise::@@toStringTag is `Promise`');
  assert.same(String(new Promise(() => { /* empty */ })), '[object Promise]', 'correct stringification');
});

if (nativeSubclass) QUnit.test('Promise subclassing with native classes', assert => {
  const Subclass = nativeSubclass(Promise);
  Subclass.prototype.method = function () { /* empty */ };
  const promise = new Subclass(resolve => resolve(42));
  assert.true(promise instanceof Subclass, 'subclass instance');
  assert.true(promise instanceof Promise, 'Promise instance');
  assert.same(promise.method, Subclass.prototype.method, 'subclass method');
  assert.true(Subclass.resolve(1) instanceof Subclass, 'resolve returns a subclass instance');
  const chained = promise.then(value => {
    assert.same(value, 42, 'fulfilled value');
    return value + 1;
  });
  assert.true(chained instanceof Subclass, 'then returns a subclass instance');
  const async = assert.async();
  chained.then(value => {
    assert.same(value, 43, 'chained value');
    async();
  }, error => {
    assert.avoid(error);
    async();
  });
});

if (PROTO) QUnit.test('Promise subclassing', assert => {
  function SubPromise(executor) {
    const self = new Promise(executor);
    setPrototypeOf(self, SubPromise.prototype);
    // eslint-disable-next-line es/no-nonstandard-promise-prototype-properties -- safe
    self.mine = 'subclass';
    return self;
  }
  setPrototypeOf(SubPromise, Promise);
  SubPromise.prototype = create(Promise.prototype);
  SubPromise.prototype.constructor = SubPromise;
  let promise1 = SubPromise.resolve(5);
  assert.same(promise1.mine, 'subclass');
  promise1 = promise1.then(it => {
    assert.same(it, 5);
  });
  assert.same(promise1.mine, 'subclass');
  let promise2 = new SubPromise(resolve => {
    resolve(6);
  });
  assert.same(promise2.mine, 'subclass');
  promise2 = promise2.then(it => {
    assert.same(it, 6);
  });
  assert.same(promise2.mine, 'subclass');
  const promise3 = SubPromise.all([promise1, promise2]);
  assert.same(promise3.mine, 'subclass');
  assert.true(promise3 instanceof Promise);
  assert.true(promise3 instanceof SubPromise);
  promise3.then(assert.async(), error => {
    assert.avoid(error);
  });
});

if (
  !NODE && !BUN && !DENO && GLOBAL.window
  && GLOBAL.document?.createEvent && GLOBAL.dispatchEvent && !GLOBAL.PromiseRejectionEvent
) QUnit.test('Promise rejection events', assert => {
  assert.expect(6);
  const resume = assert.async();
  const hadUnhandled = 'onunhandledrejection' in GLOBAL;
  const hadHandled = 'onrejectionhandled' in GLOBAL;
  const { onunhandledrejection, onrejectionhandled } = GLOBAL;
  const { config } = QUnit;
  const { ignoreUnhandledRejections } = config;
  // QUnit 3 reports the intentional rejection as a global failure.
  if ('ignoreUnhandledRejections' in config) config.ignoreUnhandledRejections = true;
  const rejected = Promise.reject(42);
  const timer = setTimeout(finish, 3e3);
  function finish() {
    clearTimeout(timer);
    if (hadUnhandled) GLOBAL.onunhandledrejection = onunhandledrejection;
    else delete GLOBAL.onunhandledrejection;
    if (hadHandled) GLOBAL.onrejectionhandled = onrejectionhandled;
    else delete GLOBAL.onrejectionhandled;
    if ('ignoreUnhandledRejections' in config) config.ignoreUnhandledRejections = ignoreUnhandledRejections;
    resume();
  }
  GLOBAL.onunhandledrejection = function (event) {
    assert.same(event.promise, rejected, 'unhandledrejection, promise');
    assert.same(this, GLOBAL, 'onunhandledrejection, receiver');
    assert.true(event.cancelable, 'unhandledrejection is cancelable');
    // Handling it during dispatch would suppress rejectionhandled.
    setTimeout(() => rejected.catch(() => { /* empty */ }), 0);
  };
  GLOBAL.onrejectionhandled = function (event) {
    assert.same(event.promise, rejected, 'rejectionhandled, promise');
    assert.same(this, GLOBAL, 'onrejectionhandled, receiver');
    assert.false(event.cancelable, 'rejectionhandled is not cancelable');
    finish();
  };
});

// qunit@2.5 strange bug
QUnit.skip('Unhandled rejection tracking', assert => {
  let done = false;
  const resume = assert.async();
  if (GLOBAL.process) {
    assert.expect(3);
    function onunhandledrejection(reason, promise) {
      process.removeListener('unhandledRejection', onunhandledrejection);
      assert.same(promise, $promise, 'unhandledRejection, promise');
      assert.same(reason, 42, 'unhandledRejection, reason');
      $promise.catch(() => {
        // empty
      });
    }
    function onrejectionhandled(promise) {
      process.removeListener('rejectionHandled', onrejectionhandled);
      assert.same(promise, $promise, 'rejectionHandled, promise');
      done || resume();
      done = true;
    }
    process.on('unhandledRejection', onunhandledrejection);
    process.on('rejectionHandled', onrejectionhandled);
  } else {
    if (GLOBAL.addEventListener) {
      assert.expect(8);
      function onunhandledrejection(it) {
        assert.same(it.promise, $promise, 'addEventListener(unhandledrejection), promise');
        assert.same(it.reason, 42, 'addEventListener(unhandledrejection), reason');
        GLOBAL.removeEventListener('unhandledrejection', onunhandledrejection);
      }
      GLOBAL.addEventListener('unhandledrejection', onunhandledrejection);
      function onrejectionhandled(it) {
        assert.same(it.promise, $promise, 'addEventListener(rejectionhandled), promise');
        assert.same(it.reason, 42, 'addEventListener(rejectionhandled), reason');
        GLOBAL.removeEventListener('rejectionhandled', onrejectionhandled);
      }
      GLOBAL.addEventListener('rejectionhandled', onrejectionhandled);
    } else assert.expect(4);
    GLOBAL.onunhandledrejection = function (it) {
      assert.same(it.promise, $promise, 'onunhandledrejection, promise');
      assert.same(it.reason, 42, 'onunhandledrejection, reason');
      setTimeout(() => {
        $promise.catch(() => {
          // empty
        });
      }, 1);
      GLOBAL.onunhandledrejection = null;
    };
    GLOBAL.onrejectionhandled = function (it) {
      assert.same(it.promise, $promise, 'onrejectionhandled, promise');
      assert.same(it.reason, 42, 'onrejectionhandled, reason');
      GLOBAL.onrejectionhandled = null;
      done || resume();
      done = true;
    };
  }
  Promise.reject(43).catch(() => {
    // empty
  });
  const $promise = Promise.reject(42);
  setTimeout(() => {
    done || resume();
    done = true;
  }, 3e3);
});

const promise = (() => {
  try {
    return Function('return (async function () { /* empty */ })()')();
  } catch { /* empty */ }
})();

if (promise) QUnit.test('Native Promise, maybe patched', assert => {
  assert.isFunction(promise.then);
  assert.arity(promise.then, 2);
  assert.looksNative(promise.then);
  const pending = Function('return (async function () { await { then: function () { /* empty */ } }; })()')();
  function empty() { /* empty */ }
  assert.true(promise.then(empty) instanceof Promise, '`.then` returns `Promise` instance #1');
  assert.true(pending.then(empty) instanceof Promise, '`.then` returns `Promise` instance #2');
  assert.true(promise.catch(empty) instanceof Promise, '`.catch` returns `Promise` instance #1');
  assert.true(pending.catch(empty) instanceof Promise, '`.catch` returns `Promise` instance #2');
  assert.true(promise.finally(empty) instanceof Promise, '`.finally` returns `Promise` instance #1');
  assert.true(pending.finally(empty) instanceof Promise, '`.finally` returns `Promise` instance #2');
  const prototype = Object.getPrototypeOf(promise);
  const { then } = prototype;
  let calls = 0;
  // eslint-disable-next-line unicorn/no-thenable -- required for testing
  prototype.then = function (onFulfilled, onRejected) {
    calls++;
    return then.call(this, onFulfilled, onRejected);
  };
  try {
    promise.then(empty);
  } finally {
    // eslint-disable-next-line unicorn/no-thenable -- required for testing
    prototype.then = then;
  }
  assert.same(calls, 1, '`.then` does not call itself');
  assert.same(promise.constructor, Promise, 'proper `.constructor` after `.then` calls');
});

if (typeof ReadableStream == 'function' && typeof WritableStream == 'function' && typeof TransformStream == 'function') {
  // Bun < 0.5.0 has a broken native `ReadableStream#pipeTo`.
  // https://github.com/oven-sh/bun/commit/3d60b870ee0d206d79eb4dda22dec7da55d91184
  QUnit[BUN_VERSION > 0 && BUN_VERSION < 5000 ? 'skip' : 'test']('Promise, native stream interoperability', assert => {
    const values = [];
    const readable = new ReadableStream({
      start(controller) {
        controller.enqueue(1);
        controller.close();
      },
    });
    const transform = new TransformStream({
      transform(value, controller) {
        controller.enqueue(value + 1);
      },
    });
    const writable = new WritableStream({
      write(value) {
        values.push(value);
      },
    });
    return Promise.resolve(readable.pipeThrough(transform).pipeTo(writable)).then(() => {
      assert.arrayEqual(values, [2], 'native stream pipeline completes after loading Promise');
    });
  });
}
