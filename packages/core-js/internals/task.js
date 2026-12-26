'use strict';
var globalThis = require('../internals/global-this');
var apply = require('../internals/function-apply');
var bind = require('../internals/function-bind-context');
var uncurryThis = require('../internals/function-uncurry-this');
var isCallable = require('../internals/is-callable');
var hasOwn = require('../internals/has-own-property');
var fails = require('../internals/fails');
var html = require('../internals/html');
var arraySlice = require('../internals/array-slice-simple');
var createElement = require('../internals/document-create-element');
var uid = require('../internals/uid');
var validateArgumentsLength = require('../internals/validate-arguments-length');
var ENVIRONMENT = require('../internals/environment');
var IS_IOS = require('../internals/environment-is-ios');
var IS_NODE = require('../internals/environment-is-node');

var set = globalThis.setImmediate;
var clear = globalThis.clearImmediate;
// A context can have `navigator` of NodeJS without its `process`, like a `vm` context
var process = IS_NODE && globalThis.process;
var Dispatch = globalThis.Dispatch;
var Function = globalThis.Function;
var MessageChannel = globalThis.MessageChannel;
var counter = 0;
var queue = {};
var ONREADYSTATECHANGE = 'onreadystatechange';
var $location, defer, channel, port;

fails(function () {
  // Deno throws a ReferenceError on `location` access without `--location` flag
  $location = globalThis.location;
});

var run = function (id) {
  if (hasOwn(queue, id)) {
    var fn = queue[id];
    delete queue[id];
    fn();
  }
};

var runner = function (id) {
  return function () {
    run(id);
  };
};

// Old engines lack `location.origin`
var getLocationOrigin = function () {
  return $location.protocol + '//' + $location.host;
};

// Node.js 0.9+ & IE10+ has setImmediate, otherwise:
if (!set || !clear) {
  set = function setImmediate(handler) {
    validateArgumentsLength(arguments.length, 1);
    var fn = isCallable(handler) ? handler : Function(handler);
    var args = arraySlice(arguments, 1);
    queue[++counter] = function () {
      apply(fn, undefined, args);
    };
    defer(counter);
    return counter;
  };
  clear = function clearImmediate(id) {
    delete queue[id];
  };
  // Node.js 0.8-
  if (process && isCallable(process.nextTick)) {
    defer = function (id) {
      process.nextTick(runner(id));
    };
  // Sphere (JS game engine) Dispatch API
  } else if (Dispatch && Dispatch.now) {
    defer = function (id) {
      Dispatch.now(runner(id));
    };
  // Browsers with MessageChannel, includes WebWorkers
  // except iOS - https://github.com/zloirock/core-js/issues/624
  // An active port keeps NodeJS and the Deno main thread alive.
  // Keep it in Deno workers (identified by `postMessage`) since older `node:worker_threads` can exit before timers run.
  } else if (MessageChannel && !IS_IOS && !IS_NODE && (ENVIRONMENT !== 'DENO' || 'postMessage' in globalThis)) {
    channel = new MessageChannel();
    port = channel.port2;
    channel.port1.onmessage = function (event) {
      run(event.data);
    };
    defer = bind(port.postMessage, port);
  // Browsers with postMessage, skip WebWorkers
  // IE8 has postMessage, but it's sync & typeof its postMessage is 'object'
  } else if (
    globalThis.addEventListener &&
    isCallable(globalThis.postMessage) &&
    !globalThis.importScripts &&
    $location && $location.protocol !== 'file:' &&
    // Sandboxed documents can silently drop messages addressed to the URL origin.
    // Use a fallback when `window.origin` differs or is missing.
    globalThis.origin === getLocationOrigin()
  ) {
    var stringSlice = uncurryThis(''.slice);
    // Each copy of core-js starts numbering tasks at 1.
    var prefix = uid() + ':';
    globalThis.addEventListener('message', function (event) {
      var data = event.data;
      if (typeof data == 'string' && stringSlice(data, 0, prefix.length) === prefix) {
        run(stringSlice(data, prefix.length));
      }
    }, false);
    defer = function (id) {
      globalThis.postMessage(prefix + id, getLocationOrigin());
    };
  // IE9-
  } else if (ONREADYSTATECHANGE in createElement('script')) {
    defer = function (id) {
      html.appendChild(createElement('script'))[ONREADYSTATECHANGE] = function () {
        html.removeChild(this);
        run(id);
      };
    };
  // Rest old browsers
  } else {
    defer = function (id) {
      // eslint-disable-next-line no-restricted-globals -- use the host timer as a last resort
      setTimeout(runner(id), 0);
    };
  }
}

module.exports = {
  set: set,
  clear: clear
};
