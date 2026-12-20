'use strict';
var $TypeError = TypeError;

// Perform ? RequireInternalSlot(M, [[WeakSetData]])
module.exports = function (it) {
  if (typeof it == 'object' && it !== null && 'has' in it && 'add' in it && 'delete' in it) return it;
  throw new $TypeError('Expected a WeakSet');
};
