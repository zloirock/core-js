'use strict';
var globalThis = require('../internals/global-this');
var getOwnPropertyDescriptor = require('../internals/object-get-own-property-descriptor').f;
var call = require('../internals/function-call');
var bind = require('../internals/function-bind-context');
var isCallable = require('../internals/is-callable');
var macrotask = require('../internals/task').set;
var Queue = require('../internals/queue');
var DESCRIPTORS = require('../internals/descriptors');
var IS_PURE = require('../internals/is-pure');
var IS_IOS = require('../internals/environment-is-ios');
var IS_IOS_PEBBLE = require('../internals/environment-is-ios-pebble');
var IS_WEBOS_WEBKIT = require('../internals/environment-is-webos-webkit');
var IS_NODE = require('../internals/environment-is-node');

var MutationObserver = globalThis.MutationObserver || globalThis.WebKitMutationObserver;
var document = globalThis.document;
var navigator = globalThis.navigator;
// A context can have `navigator` of NodeJS without its `process`, like a `vm` context
var process = IS_NODE && globalThis.process;
var Promise = globalThis.Promise;
var microtask, notify, toggle, node, promise, then, $setTimeout;

// React Native installs the native queue lazily. Reading its legacy JS shim
// would expose it to older copies of core-js that use it to schedule Promise reactions.
var RN_NATIVE_QUEUE = !IS_NODE && (globalThis.RN$Bridgeless === true || globalThis.RN$enableMicrotasksInReact === true);
var IS_REACT_NATIVE = RN_NATIVE_QUEUE || !IS_NODE && navigator && navigator.product === 'ReactNative';

if (DESCRIPTORS && !RN_NATIVE_QUEUE) {
  // Workers inherit `queueMicrotask`. Stop at accessors to avoid the Node.js 11 warning.
  // eslint-disable-next-line es/no-object-getprototypeof -- safe
  var getPrototypeOf = Object.getPrototypeOf;
  var object = globalThis;
  var descriptor;
  while (object && object !== Object.prototype) {
    descriptor = getOwnPropertyDescriptor(object, 'queueMicrotask');
    if (descriptor || !getPrototypeOf) break;
    object = getPrototypeOf(object);
  }
  microtask = descriptor && descriptor.value;
} else microtask = globalThis.queueMicrotask;

var nativeQueueMicrotask = microtask;

// React Native's JS shim has a prototype and would recurse if we replaced the global Promise.
if (typeof microtask != 'function' || !IS_PURE && IS_REACT_NATIVE && 'prototype' in microtask) {
  var queue = new Queue();

  var flush = function () {
    var parent;
    if (process && (parent = process.domain)) parent.exit();
    while (queue.head) try {
      queue.get()();
    } catch (error) {
      if (queue.head) notify();
      // Throwing from `flush` would reject the promise returned by `then`.
      // In React Native, `setImmediate` can put the throw back on this queue.
      if (typeof $setTimeout != 'function') throw error;
      call($setTimeout, globalThis, function () { throw error; }, 0);
      break;
    }
    if (parent) parent.enter();
  };

  // browsers with MutationObserver, except iOS - https://github.com/zloirock/core-js/issues/339
  // also except WebOS Webkit https://github.com/zloirock/core-js/issues/898
  if (!IS_IOS && !IS_NODE && !IS_WEBOS_WEBKIT && MutationObserver && document) {
    toggle = true;
    node = document.createTextNode('');
    new MutationObserver(flush).observe(node, { characterData: true });
    notify = function () {
      node.data = toggle = !toggle;
    };
  // environments with maybe non-completely correct, but existent Promise
  } else if (!IS_IOS_PEBBLE && Promise && Promise.resolve) {
    $setTimeout = globalThis.setTimeout;
    // Promise.resolve without an argument throws an error in LG WebOS 2
    promise = Promise.resolve(undefined);
    // workaround of WebKit ~ iOS Safari 10.1 bug
    promise.constructor = Promise;
    then = bind(promise.then, promise);
    notify = function () {
      then(flush);
    };
  // Node.js without promises
  } else if (process && isCallable(process.nextTick)) {
    notify = function () {
      process.nextTick(flush);
    };
  // for other environments - macrotask based on:
  // - setImmediate
  // - MessageChannel
  // - window.postMessage
  // - onreadystatechange
  // - setTimeout
  } else {
    // `webpack` dev server bug on IE global methods - use bind(fn, global)
    macrotask = bind(macrotask, globalThis);
    notify = function () {
      macrotask(flush);
    };
  }

  microtask = function (fn) {
    if (!queue.head) notify();
    queue.add(fn);
  };
}

module.exports = {
  enqueue: microtask,
  // Bun ~ 1.0.30 bug
  // https://github.com/oven-sh/bun/issues/9249
  forced: nativeQueueMicrotask !== microtask || nativeQueueMicrotask.length !== 1
};
