'use strict';
var DESCRIPTORS = require('../internals/descriptors');
var V8_NAMES_ORDER_BUG = require('../internals/v8-names-order-bug');
var IE_NULL_PROTOTYPE_BUG = require('../internals/ie-null-prototype-bug');
var uncurryThis = require('../internals/function-uncurry-this');
var fails = require('../internals/fails');
var FREEZING = require('../internals/freezing');
var objectEnumerationBug = require('../internals/object-enumeration-bug');
var objectKeys = require('../internals/object-keys');
var objectGetPrototypeOf = require('../internals/object-get-prototype-of');
var ownKeys = require('../internals/own-keys');
var getOwnPropertyDescriptorModule = require('../internals/object-get-own-property-descriptor');
var getOwnPropertySymbolsModule = require('../internals/object-get-own-property-symbols');
var toObject = require('../internals/to-object');
var IndexedObject = require('../internals/indexed-object');

// eslint-disable-next-line es/no-object-assign -- safe
var $assign = Object.assign;
var concat = uncurryThis([].concat);

// `Object.assign` method
// https://tc39.es/ecma262/#sec-object.assign
module.exports = objectEnumerationBug('assign') || fails(function () {
  // should work with symbols and should have deterministic property order (V8 bug)
  var A = {};
  var B = {};
  // eslint-disable-next-line es/no-symbol -- safe
  var symbol = Symbol('assign detection');
  var alphabet = 'abcdefghijklmnopqrst';
  A[symbol] = 7;
  // eslint-disable-next-line es/no-array-prototype-foreach -- safe
  alphabet.split('').forEach(function (chr) { B[chr] = chr; });
  return $assign({}, A)[symbol] !== 7 || objectKeys($assign({}, B)).join('') !== alphabet;
}) || FREEZING && !fails(function () {
  // Safari 12-14 ignores failed addition of properties to non-extensible targets
  // accessors on `Object.prototype` hide it for targets that inherit from it
  // https://bugs.webkit.org/show_bug.cgi?id=220712
  // eslint-disable-next-line es/no-object-create, es/no-object-preventextensions -- safe
  $assign(Object.preventExtensions(Object.create(null)), { a: 1 });
}) ? function assign(target, source) { // eslint-disable-line no-unused-vars -- required for `.length`
  var T = toObject(target);
  var argumentsLength = arguments.length;
  var index = 1;
  var getOwnPropertySymbols = getOwnPropertySymbolsModule.f;
  var getOwnPropertyDescriptor = getOwnPropertyDescriptorModule.f;
  while (argumentsLength > index) {
    var S = IndexedObject(arguments[index++]);
    var IE_WORKAROUND = IE_NULL_PROTOTYPE_BUG && objectGetPrototypeOf(S) === null;
    var keys = DESCRIPTORS && !V8_NAMES_ORDER_BUG ? ownKeys(S) : objectKeys(S);
    if ((!DESCRIPTORS || V8_NAMES_ORDER_BUG) && getOwnPropertySymbols) keys = concat(keys, getOwnPropertySymbols(S));
    var length = keys.length;
    var j = 0;
    var key, descriptor;
    while (length > j) {
      key = keys[j++];
      descriptor = DESCRIPTORS && getOwnPropertyDescriptor(S, key);
      if (!DESCRIPTORS || (descriptor ? descriptor.enumerable : IE_WORKAROUND && key in S)) T[key] = S[key];
    }
  } return T;
} : $assign;
