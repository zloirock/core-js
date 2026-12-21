'use strict';
var apply = require('../internals/function-apply');
var setPrototypeOf = require('../internals/object-set-prototype-of');
var wellKnownSymbol = require('../internals/well-known-symbol');

var SPECIES = wellKnownSymbol('species');

// Check that the species constructor gets +0 and the result gets a `length` of +0 or more (1 for `concat`).
// The receiver has an element because some V8 versions keep -0 only while elements follow the start.
// Inherit `constructor` when possible: an own one would reset the V8 species protector, while IE <= 10 has no `setPrototypeOf`.
// `splice` also supplies its own array and result to observe the order of writes, ignoring the return value.
module.exports = function (method, args, array, result) {
  var count;
  var Constructor = function () { /* empty */ };
  Constructor[SPECIES] = function (length) {
    count = length;
    return result || {};
  };
  if (!array) array = [1];
  if (setPrototypeOf) setPrototypeOf(array, { constructor: Constructor });
  else array.constructor = Constructor;
  var created = apply(method, array, args);
  return count === 0 && 1 / count > 0 && 1 / created.length > 0;
};
