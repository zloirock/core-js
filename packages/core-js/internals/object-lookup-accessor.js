'use strict';
var $ = require('../internals/export');
var DESCRIPTORS = require('../internals/descriptors');
var USE_SYMBOL_AS_UID = require('../internals/use-symbol-as-uid');
var FORCED = require('../internals/object-prototype-accessors-forced');
var toObject = require('../internals/to-object');
var toPropertyKey = require('../internals/to-property-key');
var getPrototypeOf = require('../internals/object-get-prototype-of');
var getOwnPropertyDescriptorModule = require('../internals/object-get-own-property-descriptor');
var hasOwn = require('../internals/has-own-property');

// `Object.prototype.{ __lookupGetter__, __lookupSetter__ }` methods
module.exports = function (IS_SETTER) {
  if (!DESCRIPTORS) return;
  var field = IS_SETTER ? 'set' : 'get';

  var lookup = function (that, P) {
    var O = toObject(that);
    var key = toPropertyKey(P);
    var desc;
    // A prototype such as `document.all` can be falsy.
    do {
      // A late Symbol polyfill replaces .f to hide its setters on Object.prototype.
      if (desc = getOwnPropertyDescriptorModule.f(O, key)) {
        // A data property ends the search even if the descriptor inherits `get` or `set`.
        return hasOwn(desc, field) ? desc[field] : undefined;
      }
    } while ((O = getPrototypeOf(O)) !== null);
  };

  // Native lookup exposes the setters installed by the Symbol polyfill in Safari 7.1-8.
  $({ target: 'Object', proto: true, forced: FORCED || IS_SETTER && !USE_SYMBOL_AS_UID }, IS_SETTER ? {
    __lookupSetter__: function __lookupSetter__(P) {
      return lookup(this, P);
    }
  } : {
    __lookupGetter__: function __lookupGetter__(P) {
      return lookup(this, P);
    }
  });
};
