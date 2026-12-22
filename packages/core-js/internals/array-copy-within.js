'use strict';
var hasIndex = require('../internals/array-has-index');
var toObject = require('../internals/to-object');
var toAbsoluteIndex = require('../internals/to-absolute-index');
var lengthOfArrayLike = require('../internals/length-of-array-like');
var deletePropertyOrThrow = require('../internals/delete-property-or-throw');
var fails = require('../internals/fails');

var min = Math.min;
// eslint-disable-next-line es/no-array-prototype-copywithin -- safe
var nativeCopyWithin = [].copyWithin;

// Rhino 1.7.11-1.9.3 treats an explicit `undefined` as a hole on array-likes and sparse arrays
// https://github.com/mozilla/rhino/issues/2655
// V8 4.5 - 4.6 loses inherited elements if the conversion of an argument shortens a packed array
var CORRECT_NATIVE = nativeCopyWithin && !hasIndex.NEEDS_STRING && !fails(function () {
  return !(1 in nativeCopyWithin.call({ 0: undefined, length: 2 }, 1, 0));
});

// `Array.prototype.copyWithin` method implementation
// https://tc39.es/ecma262/#sec-array.prototype.copywithin
module.exports = CORRECT_NATIVE ? nativeCopyWithin : function copyWithin(target /* = 0 */, start /* = 0, end = @length */) {
  var O = toObject(this);
  var len = lengthOfArrayLike(O);
  var to = toAbsoluteIndex(target, len);
  var from = toAbsoluteIndex(start, len);
  var end = arguments.length > 2 ? arguments[2] : undefined;
  var count = min((end === undefined ? len : toAbsoluteIndex(end, len)) - from, len - to);
  var inc = 1;
  if (from < to && to < from + count) {
    inc = -1;
    from += count - 1;
    to += count - 1;
  }
  while (count-- > 0) {
    if (hasIndex(O, from)) O[to] = O[from];
    else deletePropertyOrThrow(O, to);
    to += inc;
    from += inc;
  } return O;
};
