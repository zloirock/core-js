'use strict';
var toIndex = require('../internals/to-index');

var $RangeError = RangeError;

module.exports = function (it, BYTES) {
  var offset = toIndex(it);
  if (offset % BYTES) throw new $RangeError('Wrong offset');
  return offset;
};
