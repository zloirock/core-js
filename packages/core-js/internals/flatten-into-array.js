'use strict';
var hasIndex = require('../internals/array-has-index');
var uncurryThis = require('../internals/function-uncurry-this');
var lengthOfArrayLike = require('../internals/length-of-array-like');
var doesNotExceedSafeInteger = require('../internals/does-not-exceed-safe-integer');
var bind = require('../internals/function-bind-context');
var createProperty = require('../internals/create-property');

var isArray = Array.isArray;
var $Set = Set;
var setPrototype = $Set.prototype;
var setHas = uncurryThis(setPrototype.has);
var setAdd = uncurryThis(setPrototype.add);
var setDelete = uncurryThis(setPrototype.delete);

// `FlattenIntoArray` abstract operation
// https://tc39.es/ecma262/#sec-flattenintoarray
module.exports = function (target, source, sourceLen, start, depth, mapper, thisArg) {
  var mapFn = mapper && bind(mapper, thisArg);
  var frame = { source: source, length: sourceLen, index: 0, level: 0, parent: null };
  var active = depth === Infinity && new $Set();
  if (active) setAdd(active, source);

  var walk = function (stop) {
    while (frame !== stop) {
      var parent = frame;
      if (parent.index === parent.length) {
        frame = parent.parent;
        // A repeated array shares its ancestor's Set entry.
        if (active && frame !== stop) setDelete(active, parent.source);
        continue;
      }
      var index = parent.index++;
      if (!hasIndex(parent.source, index)) continue;
      var element = parent.source[index];
      if (mapFn && !parent.level) element = mapFn(element, index, source);
      if (parent.level < depth && isArray(element)) {
        frame = { source: element, length: lengthOfArrayLike(element), index: 0, level: parent.level + 1, parent: parent };
        if (active) {
          // Re-enter on the call stack so a getter can still end the cycle.
          if (setHas(active, element)) walk(parent);
          else setAdd(active, element);
        } else if (parent.index === parent.length) frame.parent = parent.parent;
      } else {
        doesNotExceedSafeInteger(start + 1);
        createProperty(target, start++, element);
      }
    }
  };

  walk(null);
  return start;
};
