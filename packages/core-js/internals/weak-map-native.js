'use strict';
var uncurryThis = require('../internals/function-uncurry-this');

var WeakMapPrototype = WeakMap.prototype;

module.exports = {
  WeakMap: WeakMap,
  // Capture these before the Object polyfills can mask Chakra's loss of integrity on set.
  // eslint-disable-next-line es/no-object-isfrozen -- safe
  isFrozen: Object.isFrozen,
  // eslint-disable-next-line es/no-object-issealed -- safe
  isSealed: Object.isSealed,
  set: uncurryThis(WeakMapPrototype.set),
  get: uncurryThis(WeakMapPrototype.get),
  has: uncurryThis(WeakMapPrototype.has),
  remove: uncurryThis(WeakMapPrototype.delete),
};
