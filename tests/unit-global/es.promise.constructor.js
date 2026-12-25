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

// Bun started emitting rejectionHandled in 1.2.17. Deno 2 also exposes a NodeJS process.
const PROCESS_REJECTIONS = NODE || BUN_VERSION >= 1002017;
const BROWSER_REJECTIONS = !NODE && !BUN && !DENO && GLOBAL.window && GLOBAL.document
  // Chromium suppresses rejection events from external scripts on file: pages.
  && !(GLOBAL.PromiseRejectionEvent && GLOBAL.location?.protocol === 'file:' && /Chrom(?:e|ium)\//.test(GLOBAL.navigator?.userAgent));

const rejectionHandlers = PROCESS_REJECTIONS || BROWSER_REJECTIONS ? ['catch', 'then'] : [];
for (const method of rejectionHandlers) QUnit.test(`Unhandled rejection tracking, late ${ method }`, assert => {
  // eslint-disable-next-line qunit/no-async-in-loops -- each iteration registers a separate test
  const resume = assert.async();
  const { config } = QUnit;
  const { ignoreUnhandledRejections } = config;
  let cleanup, catchTimer;
  let timer = setTimeout(finish, 2e3);
  function finish() {
    clearTimeout(timer);
    clearTimeout(catchTimer);
    cleanup();
    if ('ignoreUnhandledRejections' in config) config.ignoreUnhandledRejections = ignoreUnhandledRejections;
    resume();
  }

  function handle() {
    if (method === 'then') rejected.then(() => { /* empty */ }).catch(() => { /* empty */ });
    else rejected.catch(() => { /* empty */ });
  }

  if (PROCESS_REJECTIONS) {
    assert.expect(3);
    function onUnhandledRejection(reason, promise) {
      assert.same(promise, rejected, 'unhandledRejection, promise');
      assert.same(reason, 42, 'unhandledRejection, reason');
      handle();
    }
    function onRejectionHandled(promise, second) {
      // Deno passes the reason before the promise.
      assert.same(DENO && arguments.length > 1 ? second : promise, rejected, 'rejectionHandled, promise');
      finish();
    }
    process.on('unhandledRejection', onUnhandledRejection);
    process.on('rejectionHandled', onRejectionHandled);
    cleanup = () => {
      process.removeListener('unhandledRejection', onUnhandledRejection);
      process.removeListener('rejectionHandled', onRejectionHandled);
    };
  } else {
    const events = GLOBAL.document.createEvent && GLOBAL.dispatchEvent && GLOBAL.addEventListener;
    const hadUnhandled = 'onunhandledrejection' in GLOBAL;
    const hadHandled = 'onrejectionhandled' in GLOBAL;
    const { console, onunhandledrejection, onrejectionhandled } = GLOBAL;
    const cancelInListener = events && method === 'then';
    const error = cancelInListener && console?.error;
    const hadError = error && Object.hasOwn(console, 'error');
    if (events) assert.expect(cancelInListener ? 8 : 12);
    else assert.expect(4);
    function listener(event) {
      assert.same(event.promise, rejected, `addEventListener(${ event.type }), promise`);
      assert.same(event.reason, 42, `addEventListener(${ event.type }), reason`);
      if (cancelInListener && event.type === 'unhandledrejection') {
        event.preventDefault();
        catchTimer = setTimeout(handle, 0);
      }
    }
    if (events) {
      GLOBAL.addEventListener('unhandledrejection', listener, false);
      GLOBAL.addEventListener('rejectionhandled', listener, false);
    }
    if (cancelInListener) {
      if (hadUnhandled) GLOBAL.onunhandledrejection = null;
      if (typeof error == 'function') console.error = () => assert.avoid('Canceled rejection reported');
    } else {
      GLOBAL.onunhandledrejection = function (event) {
        assert.same(event.promise, rejected, 'onunhandledrejection, promise');
        assert.same(event.reason, 42, 'onunhandledrejection, reason');
        if (events) {
          assert.same(this, GLOBAL, 'onunhandledrejection, receiver');
          assert.true(event.cancelable, 'unhandledrejection is cancelable');
          event.preventDefault();
        }
        // Handling it during dispatch would suppress rejectionhandled.
        catchTimer = setTimeout(handle, 0);
      };
    }
    GLOBAL.onrejectionhandled = function (event) {
      assert.same(event.promise, rejected, 'onrejectionhandled, promise');
      assert.same(event.reason, 42, 'onrejectionhandled, reason');
      if (events) {
        assert.same(this, GLOBAL, 'onrejectionhandled, receiver');
        assert.false(event.cancelable, 'rejectionhandled is not cancelable');
      }
      // The listener may run after the property handler.
      clearTimeout(timer);
      timer = setTimeout(finish, 0);
    };
    cleanup = () => {
      if (events) {
        GLOBAL.removeEventListener('unhandledrejection', listener, false);
        GLOBAL.removeEventListener('rejectionhandled', listener, false);
      }
      if (typeof error == 'function') {
        if (hadError) console.error = error;
        else delete console.error;
      }
      if (hadUnhandled || !events) GLOBAL.onunhandledrejection = onunhandledrejection;
      else delete GLOBAL.onunhandledrejection;
      if (hadHandled || !events) GLOBAL.onrejectionhandled = onrejectionhandled;
      else delete GLOBAL.onrejectionhandled;
    };
  }

  // QUnit 3 reports the intentional rejection as a global failure.
  if ('ignoreUnhandledRejections' in config) config.ignoreUnhandledRejections = true;
  Promise.reject(43).catch(() => { /* empty */ });
  const rejected = Promise.reject(42);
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
