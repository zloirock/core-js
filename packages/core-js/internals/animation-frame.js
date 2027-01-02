'use strict';
var globalThis = require('../internals/global-this');
var call = require('../internals/function-call');
var bind = require('../internals/function-bind-context');
var uncurryThis = require('../internals/function-uncurry-this');
var aCallable = require('../internals/a-callable');
var hasOwn = require('../internals/has-own-property');
var isCallable = require('../internals/is-callable');
var validateArgumentsLength = require('../internals/validate-arguments-length');

var FRAME_DURATION = 1000 / 60;

var $Date = Date;
var max = Math.max;
var min = Math.min;
var getTime = uncurryThis($Date.prototype.getTime);
var setTimeout = globalThis.setTimeout;
var performance = globalThis.performance;
// Chrome 10-23 and Safari 6, Firefox 4-22
// Firefox 4-10 has no way to cancel a request, so only the scheduling of frames is taken from the prefixed version
var prefixedRequest = globalThis.webkitRequestAnimationFrame || globalThis.mozRequestAnimationFrame;
var callbacks = {};
var lastHandle = 0;
var lastProcessedHandle = 0;
var nextFrameTime = 0;
var scheduled = false;
var now, startTime;

if (performance && isCallable(performance.now)) {
  now = bind(performance.now, performance);
} else {
  startTime = getTime(new $Date());
  now = function () {
    return getTime(new $Date()) - startTime;
  };
}

var runCallback = function (handle, time) {
  var callback = callbacks[handle];
  delete callbacks[handle];
  try {
    call(callback, undefined, time);
  } catch (error) {
    // an error should not prevent the remaining callbacks of this frame
    setTimeout(function () { throw error; }, 0);
  }
};

var runFrame = function () {
  var handle = lastProcessedHandle;
  // callbacks requested from now on belong to the next frame
  var lastFrameHandle = lastProcessedHandle = lastHandle;
  var time = now();
  scheduled = false;
  while (handle++ < lastFrameHandle) if (hasOwn(callbacks, handle)) runCallback(handle, time);
};

var schedule = function () {
  if (prefixedRequest) call(prefixedRequest, globalThis, runFrame);
  else {
    var time = now();
    // Count from the planned time, since timers can be late: for example, they tick once in 15.6 ms on Windows.
    // Stay within one frame from now after a pause or if the system time was moved back.
    nextFrameTime = min(max(nextFrameTime + FRAME_DURATION, time), time + FRAME_DURATION);
    setTimeout(runFrame, nextFrameTime - time);
  }
};

module.exports = {
  request: function requestAnimationFrame(callback) {
    validateArgumentsLength(arguments.length, 1);
    callbacks[++lastHandle] = aCallable(callback);
    if (!scheduled) {
      scheduled = true;
      schedule();
    }
    return lastHandle;
  },
  cancel: function cancelAnimationFrame(handle) {
    validateArgumentsLength(arguments.length, 1);
    delete callbacks[handle >>> 0];
  },
  // handles of one implementation make no sense for another one
  forced: !isCallable(globalThis.requestAnimationFrame) || !isCallable(globalThis.cancelAnimationFrame)
};
