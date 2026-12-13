'use strict';
var $ = require('../internals/export');
var createProperty = require('../internals/create-property');
var DESCRIPTORS = require('../internals/descriptors');
var getBuiltIn = require('../internals/get-built-in');
var uncurryThis = require('../internals/function-uncurry-this');
var aCallable = require('../internals/a-callable');
var requireObjectCoercible = require('../internals/require-object-coercible');
var toPropertyKey = require('../internals/to-property-key');
var iterate = require('../internals/iterate');
var doesNotExceedSafeInteger = require('../internals/does-not-exceed-safe-integer');
var fails = require('../internals/fails');

// eslint-disable-next-line es/no-object-groupby -- testing
var nativeGroupBy = Object.groupBy;
var create = getBuiltIn('Object', 'create');
var push = uncurryThis([].push);
// Without descriptors, assigning `__proto__` sets the prototype in Safari 3.2.3. IE8 treats it as an ordinary key.
var DEFER_PROTO = !DESCRIPTORS && '__proto__' in {};

// https://bugs.webkit.org/show_bug.cgi?id=271524
var DOES_NOT_WORK_WITH_PRIMITIVES = !nativeGroupBy || fails(function () {
  return nativeGroupBy('ab', function (it) {
    return it;
  }).a.length !== 1;
});

// `Object.groupBy` method
// https://tc39.es/ecma262/#sec-object.groupby
$({ target: 'Object', stat: true, forced: DOES_NOT_WORK_WITH_PRIMITIVES }, {
  groupBy: function groupBy(items, callbackfn) {
    requireObjectCoercible(items);
    aCallable(callbackfn);
    var obj = create(null);
    var protoGroup;
    var k = 0;
    iterate(items, function (value) {
      var key = toPropertyKey(callbackfn(value, k++));
      // Safari <= 5.1 has an own `__proto__` even on `create(null)`.
      // Chrome < 25 and NodeJS 0.10 read the prototype instead of the stored group.
      // Chrome 25-27 still throws when defining `__proto__`.
      if (key === '__proto__') {
        if (!protoGroup) {
          protoGroup = [];
          if (!DEFER_PROTO) createProperty(obj, key, protoGroup);
        }
        push(protoGroup, value);
      } else if (key in obj) push(obj[key], value); // `hasOwnProperty` misses integer keys in some IE versions (e.g. IE10).
      else createProperty(obj, key, [value]);
      // the index of the next value should be checked before requesting it
      doesNotExceedSafeInteger(k + 1);
    });
    // In Safari 3.2.3 an earlier assignment would make `in` find the group's indices, `length` and array methods.
    if (DEFER_PROTO && protoGroup) createProperty(obj, '__proto__', protoGroup);
    return obj;
  }
});
