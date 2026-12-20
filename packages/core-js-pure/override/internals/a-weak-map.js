'use strict';
var $TypeError = TypeError;

// Perform ? RequireInternalSlot(M, [[WeakMapData]])
module.exports = function (it) {
  if (typeof it == 'object' && it !== null && 'has' in it && 'get' in it && 'set' in it && 'delete' in it) return it;
  throw new $TypeError('Expected a WeakMap');
};
