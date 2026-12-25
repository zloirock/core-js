'use strict';
var uncurryThis = require('../internals/function-uncurry-this');
var createNonEnumerableProperty = require('../internals/create-non-enumerable-property');
var clearErrorStack = require('../internals/error-stack-clear');
var ERROR_STACK_INSTALLABLE = require('../internals/error-stack-installable');

var indexOf = uncurryThis(''.indexOf);
var lastIndexOf = uncurryThis(''.lastIndexOf);
var stringSlice = uncurryThis(''.slice);

// non-standard V8
// eslint-disable-next-line es/no-nonstandard-error-properties -- safe
var captureStackTrace = Error.captureStackTrace;
var capturing = false;

module.exports = function (error, C, dropEntries) {
  if (ERROR_STACK_INSTALLABLE) {
    if (clearErrorStack.IS_JSC_STACK) {
      // JavaScriptCore can retain the original location even with captureStackTrace.
      var stack = error.stack;
      if (typeof stack != 'string') return;
      var start = indexOf(stack, '\n') + 1;
      // Safari 13 also includes the native WebAssembly error constructor.
      if (start && indexOf(stringSlice(stack, 0, start), '@[native code]') >= 0) start = indexOf(stack, '\n', start) + 1;
      if (start && dropEntries > 1) start = indexOf(stack, '\n', start) + 1;
      if (start) createNonEnumerableProperty(error, 'stack', stringSlice(stack, start));
      else delete error.stack;
      // Keep native frames in the stack, but take the location from the first script.
      while (start) {
        var next = indexOf(stack, '\n', start);
        var frame = stringSlice(stack, start, next < 0 ? stack.length : next);
        if (indexOf(frame, '@[native code]') < 0) {
          var end = lastIndexOf(frame, ':');
          var pos = lastIndexOf(frame, ':', end - 1);
          if (pos < 0 || end + 1 === frame.length) break;
          var at = indexOf(frame, '@');
          var slash = indexOf(frame, '/');
          error.sourceURL = stringSlice(frame, slash < 0 || at < slash ? at + 1 : 0, pos);
          error.line = +stringSlice(frame, pos + 1, end);
          error.column = +stringSlice(frame, end + 1);
          return;
        }
        start = next + 1;
      }
      // Truncated and eval stacks may have no source location.
      delete error.sourceURL;
      delete error.line;
      delete error.column;
    } else if (captureStackTrace) {
      // Rhino 1.7.14-1.7.15.1 creates another global Error while capturing the stack.
      if (capturing) return;
      capturing = true;
      try {
        captureStackTrace(error, C);
      } finally {
        capturing = false;
      }
    } else createNonEnumerableProperty(error, 'stack', clearErrorStack(error.stack, dropEntries));
  }
};
