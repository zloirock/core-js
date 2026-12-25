'use strict';
var uncurryThis = require('../internals/function-uncurry-this');
var getOwnPropertyDescriptor = require('../internals/object-get-own-property-descriptor').f;

var $Error = Error;
var indexOf = uncurryThis(''.indexOf);
var replace = uncurryThis(''.replace);
var stringSlice = uncurryThis(''.slice);

var HAS_LOCATION;
var TEST = (function (arg) {
  var error = new $Error(arg);
  var stack = String(error.stack);
  // Safari 9 exposes read-only source locations.
  var line = getOwnPropertyDescriptor(error, 'line');
  HAS_LOCATION = line && line.writable && 'column' in error;
  return stack;
})('zxcasd');
// eslint-disable-next-line redos/no-vulnerable -- safe
var V8_OR_CHAKRA_STACK_ENTRY = /\n\s*at [^:]*:[^\n]*/;
var IS_V8_OR_CHAKRA_STACK = V8_OR_CHAKRA_STACK_ENTRY.test(TEST);
// Rhino has similar stack frames but no header.
var HAS_STACK_HEADER = indexOf(TEST, 'zxcasd') !== -1;

module.exports = function (stack, dropEntries, header) {
  if (IS_V8_OR_CHAKRA_STACK && typeof stack == 'string' && !$Error.prepareStackTrace) {
    // Lines in the exception name or message can look like stack frames.
    var index = -1;
    var start = 0;
    if (header && HAS_STACK_HEADER) while ((index = indexOf(header, '\n', index + 1)) !== -1) {
      start = indexOf(stack, '\n', start) + 1;
      if (!start) return stack;
    }
    var frames = start ? stringSlice(stack, start) : stack;
    while (dropEntries--) frames = replace(frames, V8_OR_CHAKRA_STACK_ENTRY, '');
    return start ? stringSlice(stack, 0, start) + frames : frames;
  } return stack;
};

// Bun has the same location properties but uses V8-style stacks.
module.exports.IS_JSC_STACK = HAS_LOCATION && !IS_V8_OR_CHAKRA_STACK && !HAS_STACK_HEADER;

// Without captureStackTrace the cause wrapper formats the stack before DOMException can set the name.
module.exports.UnwrappedError = $Error.captureStackTrace ? undefined : $Error;
