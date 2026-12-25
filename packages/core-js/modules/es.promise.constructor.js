'use strict';
var $ = require('../internals/export');
var IS_PURE = require('../internals/is-pure');
var IS_NODE = require('../internals/environment-is-node');
var globalThis = require('../internals/global-this');
var path = require('../internals/path');
var call = require('../internals/function-call');
var defineBuiltIn = require('../internals/define-built-in');
var setPrototypeOf = require('../internals/object-set-prototype-of');
var setToStringTag = require('../internals/set-to-string-tag');
var setSpecies = require('../internals/set-species');
var aCallable = require('../internals/a-callable');
var isCallable = require('../internals/is-callable');
var isThenable = require('../internals/is-thenable');
var V8_VERSION = require('../internals/environment-v8-version');
var anInstance = require('../internals/an-instance');
var speciesConstructor = require('../internals/species-constructor');
var task = require('../internals/task').set;
var microtask = require('../internals/microtask').enqueue;
var hostReportErrors = require('../internals/host-report-errors');
var fails = require('../internals/fails');
var perform = require('../internals/perform');
var Queue = require('../internals/queue');
var InternalStateModule = require('../internals/internal-state');
var NativePromiseConstructor = require('../internals/promise-native-constructor');
var PromiseConstructorDetection = require('../internals/promise-constructor-detection');
var newPromiseCapabilityModule = require('../internals/new-promise-capability');

var PROMISE = 'Promise';
var FORCED_PROMISE_CONSTRUCTOR = PromiseConstructorDetection.CONSTRUCTOR;
var NATIVE_PROMISE_REJECTION_EVENT = PromiseConstructorDetection.REJECTION_EVENT;
var NATIVE_PROMISE_SUBCLASSING = PromiseConstructorDetection.SUBCLASSING;
var getInternalPromiseState = InternalStateModule.getterFor(PROMISE);
var setInternalState = InternalStateModule.set;
var NativePromisePrototype = NativePromiseConstructor && NativePromiseConstructor.prototype;
var PromiseConstructor = NativePromiseConstructor;
var PromisePrototype = NativePromisePrototype;
var TypeError = globalThis.TypeError;
var document = globalThis.document;
// A context can have `navigator` of NodeJS without its `process`, like a `vm` context
// or with its copy without the inherited `emit`
var process = IS_NODE && globalThis.process;
var NODE_EVENTS = process && isCallable(process.emit);
var newPromiseCapability = newPromiseCapabilityModule.f;
var newGenericPromiseCapability = newPromiseCapability;

var UNHANDLED_REJECTION = 'unhandledrejection';
var REJECTION_HANDLED = 'rejectionhandled';
var CREATE_EVENT = !!(document && document.createEvent);
var EventConstructor;
// Workers have no document and the Event constructor is not always usable
var DISPATCH_EVENT = FORCED_PROMISE_CONSTRUCTOR && !NODE_EVENTS && isCallable(globalThis.dispatchEvent)
  && (CREATE_EVENT || !fails(function () {
    EventConstructor = globalThis.Event;
    return !new EventConstructor(UNHANDLED_REJECTION, { cancelable: true }).cancelable;
  }));
var PENDING = 0;
var FULFILLED = 1;
var REJECTED = 2;
var HANDLED = 1;
var UNHANDLED = 2;

var Internal, OwnPromiseCapability, PromiseWrapper, nativeConstructor, nativeThen;

// helpers
var enqueueReaction = function (reaction, state) {
  (state.adopted ? call : microtask)(function () {
    var value = state.value;
    var ok = state.state === FULFILLED;
    var handler = ok ? reaction.ok : reaction.fail;
    var settle = reaction.resolve;
    var domain = reaction.domain;
    if (!ok) {
      if (state.rejection === UNHANDLED) onHandleUnhandled(state);
      state.rejection = HANDLED;
    }
    // a callable `handler` can be falsy `document.all`
    if (handler === false) settle = reaction.reject;
    else if (handler !== true) {
      if (domain) domain.enter();
      try {
        value = handler(value);
      } catch (error) {
        value = error;
        settle = reaction.reject;
      }
      if (domain) domain.exit();
    }
    settle(value);
  });
};

var notify = function (state, isReject) {
  var reactions = state.reactions;
  var reaction;
  while (reaction = reactions.get()) enqueueReaction(reaction, state);
  if (isReject && !state.parent) microtask(function () {
    onUnhandled(state);
  });
};

var dispatchEvent = function (name, promise, reason) {
  var cancelable = name === UNHANDLED_REJECTION;
  var event, handler, canceled;
  if (DISPATCH_EVENT) {
    if (CREATE_EVENT) {
      event = document.createEvent('Event');
      event.initEvent(name, false, cancelable);
    } else event = new EventConstructor(name, { cancelable: cancelable });
    event.promise = promise;
    event.reason = reason;
    canceled = globalThis.dispatchEvent(event) === false;
  } else event = { promise: promise, reason: reason };
  if (!NATIVE_PROMISE_REJECTION_EVENT && (handler = globalThis['on' + name])) call(handler, globalThis, event);
  else if (cancelable && !canceled) hostReportErrors('Unhandled promise rejection', reason);
};

var onUnhandled = function (state) {
  call(task, globalThis, function () {
    var promise = state.facade;
    var value = state.value;
    var IS_UNHANDLED = isUnhandled(state);
    var result;
    if (IS_UNHANDLED) {
      result = perform(function () {
        if (NODE_EVENTS) {
          if (process.emit('unhandledRejection', value, promise) === false) {
            hostReportErrors('Unhandled promise rejection', value);
          }
        } else dispatchEvent(UNHANDLED_REJECTION, promise, value);
      });
      // Browsers should not trigger `rejectionHandled` event if it was handled here, NodeJS - should
      state.rejection = NODE_EVENTS || isUnhandled(state) ? UNHANDLED : HANDLED;
      if (result.error) throw result.value;
    }
  });
};

var isUnhandled = function (state) {
  return state.rejection !== HANDLED && !state.parent;
};

var onHandleUnhandled = function (state) {
  call(task, globalThis, function () {
    var promise = state.facade;
    if (NODE_EVENTS) {
      process.emit('rejectionHandled', promise);
    } else dispatchEvent(REJECTION_HANDLED, promise, state.value);
  });
};

var setNativeConstructor = function (constructor) {
  // the prototype can be frozen, for example, by `harden` from SES
  try {
    NativePromisePrototype.constructor = constructor;
  } catch (error) { /* empty */ }
};

var bind = function (fn, state, unwrap) {
  return function (value) {
    fn(state, value, unwrap);
  };
};

var internalReject = function (state, value, unwrap) {
  if (state.done) return;
  state.done = true;
  if (unwrap) state = unwrap;
  state.value = value;
  state.state = REJECTED;
  notify(state, true);
};

var internalResolve = function (state, value, unwrap) {
  if (state.done) return;
  state.done = true;
  if (unwrap) state = unwrap;
  try {
    if (state.facade === value) throw new TypeError("Promise can't be resolved itself");
    var then = !state.adopted && isThenable(value);
    if (then !== false) {
      microtask(function () {
        var wrapper = { done: false };
        try {
          call(
            then,
            value,
            bind(internalResolve, wrapper, state),
            bind(internalReject, wrapper, state)
          );
        } catch (error) {
          internalReject(wrapper, error, state);
        }
      });
    } else {
      state.value = value;
      state.state = FULFILLED;
      notify(state, false);
    }
  } catch (error) {
    internalReject({ done: false }, error, state);
  }
};

// constructor polyfill
if (FORCED_PROMISE_CONSTRUCTOR) {
  // 25.4.3.1 Promise(executor)
  PromiseConstructor = function Promise(executor) {
    anInstance(this, PromisePrototype);
    aCallable(executor);
    call(Internal, this);
    var state = getInternalPromiseState(this);
    try {
      executor(bind(internalResolve, state), bind(internalReject, state));
    } catch (error) {
      internalReject(state, error);
    }
  };

  PromisePrototype = PromiseConstructor.prototype;

  // eslint-disable-next-line no-unused-vars -- required for `.length`
  Internal = function Promise(executor) {
    setInternalState(this, {
      type: PROMISE,
      adopted: false,
      done: false,
      parent: false,
      reactions: new Queue(),
      rejection: false,
      state: PENDING,
      value: null
    });
  };

  // `Promise.prototype.then` method
  // https://tc39.es/ecma262/#sec-promise.prototype.then
  Internal.prototype = defineBuiltIn(PromisePrototype, 'then', function then(onFulfilled, onRejected) {
    var state = getInternalPromiseState(this);
    var reaction = newPromiseCapability(speciesConstructor(this, PromiseConstructor));
    state.parent = true;
    reaction.ok = isCallable(onFulfilled) ? onFulfilled : true;
    reaction.fail = isCallable(onRejected) && onRejected;
    reaction.domain = process ? process.domain : undefined;
    if (state.state === PENDING) state.reactions.add(reaction);
    else enqueueReaction(reaction, state);
    return reaction.promise;
  });

  OwnPromiseCapability = function () {
    var promise = new Internal();
    var state = getInternalPromiseState(promise);
    this.promise = promise;
    this.resolve = bind(internalResolve, state);
    this.reject = bind(internalReject, state);
  };

  newPromiseCapabilityModule.f = newPromiseCapability = function (C) {
    return C === PromiseConstructor || C === PromiseWrapper
      ? new OwnPromiseCapability()
      : newGenericPromiseCapability(C);
  };

  if (!IS_PURE && isCallable(NativePromiseConstructor) && NativePromisePrototype !== Object.prototype) {
    nativeConstructor = NativePromisePrototype.constructor;
    nativeThen = NativePromisePrototype.then;

    if (!NATIVE_PROMISE_SUBCLASSING) {
      // make `Promise#then` return a polyfilled `Promise` for native promise-based APIs
      defineBuiltIn(NativePromisePrototype, 'then', function then(onFulfilled, onRejected) {
        var that = this;
        // Hermes and some third-party polyfills recurse or throw in `then` without their own `constructor`
        setNativeConstructor(nativeConstructor);
        var promise = new PromiseConstructor(function (resolve, reject) {
          call(nativeThen, that, resolve, reject);
        });
        setNativeConstructor(PromiseConstructor);
        var result = promise.then(onFulfilled, onRejected);
        // It is settled in a microtask of the native promise, one more would delay callbacks.
        // V8 < 4.9 can pass it a promise instead of a value, such a promise should be resolved as usual
        getInternalPromiseState(promise).adopted = !(V8_VERSION && V8_VERSION < 49);
        return result;
      // https://github.com/zloirock/core-js/issues/640
      }, { unsafe: true });
    }

    // make `.constructor === Promise` work for native promise-based APIs
    setNativeConstructor(PromiseConstructor);

    // make `instanceof Promise` work for native promise-based APIs
    if (setPrototypeOf) {
      setPrototypeOf(NativePromisePrototype, PromisePrototype);
    }
  }
}

// `Promise` constructor
// https://tc39.es/ecma262/#sec-promise-executor
$({ global: true, constructor: true, wrap: true, forced: FORCED_PROMISE_CONSTRUCTOR }, {
  Promise: PromiseConstructor
});

PromiseWrapper = path.Promise;

setToStringTag(PromiseConstructor, PROMISE, false, true);
setSpecies(PROMISE);
