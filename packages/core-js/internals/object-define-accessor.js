'use strict';
var $ = require('../internals/export');
var DESCRIPTORS = require('../internals/descriptors');
var FORCED_ACCESSORS = require('../internals/object-prototype-accessors-forced');
var fails = require('../internals/fails');
var aCallable = require('../internals/a-callable');
var toObject = require('../internals/to-object');
var toPropertyKey = require('../internals/to-property-key');
var definePropertyModule = require('../internals/object-define-property');

// `Object.prototype.{ __defineGetter__, __defineSetter__ }` methods
module.exports = function (IS_SETTER) {
  if (!DESCRIPTORS) return;
  var name = IS_SETTER ? '__defineSetter__' : '__defineGetter__';
  // Rhino 1.7.13-1.9.3 duplicates dense array indices when defining accessors
  var FORCED = FORCED_ACCESSORS || fails(function () {
    var array = [1];
    array[name]('0', aCallable);
    // eslint-disable-next-line es/no-object-keys -- required for testing
    return Object.keys(array).length !== 1;
  });

  var define = function (that, P, accessor) {
    var O = toObject(that);
    aCallable(accessor);
    var descriptor = IS_SETTER
      ? { set: accessor, enumerable: true, configurable: true }
      : { get: accessor, enumerable: true, configurable: true };
    definePropertyModule.f(O, toPropertyKey(P), descriptor);
  };

  $({ target: 'Object', proto: true, forced: FORCED }, IS_SETTER ? {
    __defineSetter__: function __defineSetter__(P, setter) {
      define(this, P, setter);
    }
  } : {
    __defineGetter__: function __defineGetter__(P, getter) {
      define(this, P, getter);
    }
  });
};
