'use strict';
// V8 < 4.8, Firefox < 50, IE, Edge < 15, Safari < 9 and Rhino < 1.7.14 truncate array-like lengths to 32 bits.
module.exports = function (METHOD_NAME) {
  var method = [][METHOD_NAME];
  // The element is the first argument of an iteration callback and the second of a reducer with initial value 0.
  var stop = function (first, second) { throw first || second; };
  // Check that the callback stops the method before trying a length that wraps to zero with ToUint32.
  try {
    method.call({ 0: stop, length: 1 }, stop, 0);
    return false;
  } catch (error) {
    if (error !== stop) return false;
  }
  try {
    var object = { 0: stop, length: 4294967296 };
    if (METHOD_NAME === 'reduceRight') {
      // Stop immediately at the usual 32-bit limits. Bound the backward scan even for other clamps.
      object[4294967295] = stop;
      object[4294967294] = object[2147483647] = object[2147483646] = object[1073741822] = 1;
      for (var i = 0; i < object.length; i += 0x400000) object[i] = 1;
    }
    method.call(object, stop, 0);
  } catch (error) {
    return error === stop;
  }
  return false;
};
