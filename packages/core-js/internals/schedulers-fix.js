'use strict';
var globalThis = require('../internals/global-this');
var schedulerCallback = require('../internals/scheduler-callback');
var ENVIRONMENT = require('../internals/environment');
var USER_AGENT = require('../internals/environment-user-agent');

// dirty IE9- and Bun 0.3.0- checks
// The environment can be detected by a user agent in a context without the global of this runtime, like a `vm` context
var Bun = ENVIRONMENT === 'BUN' && globalThis.Bun;
// Bun 0.1.x exposes its version only on process.versions.bun
var process = globalThis.process;
var versions = process && process.versions;
var bunVersion = Bun && Bun.version || versions && versions.bun;
var WRAP = /MSIE .\./.test(USER_AGENT) || typeof bunVersion == 'string' && (function () {
  var version = bunVersion.split('.');
  return version.length < 3 || version[0] === '0' && (version[1] < 3 || version[1] === '3' && version[2] === '0');
})();

// IE9- / Bun 0.3.0- setTimeout / setInterval / setImmediate additional parameters fix
// https://html.spec.whatwg.org/multipage/timers-and-user-prompts.html#timers
// https://github.com/oven-sh/bun/issues/1633
module.exports = function (scheduler, hasTimeArg) {
  var firstParamIndex = hasTimeArg ? 2 : 1;
  return WRAP ? function (handler, timeout /* , ...arguments */) {
    var callback = schedulerCallback(handler, arguments, firstParamIndex);
    return hasTimeArg ? scheduler(callback, timeout) : scheduler(callback);
  } : scheduler;
};
