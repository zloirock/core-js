'use strict';
var apply = require('../internals/function-apply');
var setPrototypeOf = require('../internals/object-set-prototype-of');
var wellKnownSymbol = require('../internals/well-known-symbol');

var SPECIES = wellKnownSymbol('species');

// whether a native array method gives the species constructor a count and its result a `length` that are +0 or
// positive, not -0 and not skipped. Some V8 versions keep -0 only while elements follow the start.
// Inherit `constructor` when possible: an own one would reset the V8 species protector, while IE <= 10 has no `setPrototypeOf`.
// `splice` supplies its own array and species result to observe when the method assigns `length`.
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
  return 1 / count > 0 && 1 / created.length > 0;
};
