'use strict';
var DESCRIPTORS = require('../internals/descriptors');
var V8_NAMES_ORDER_BUG = require('../internals/v8-names-order-bug');
var IE_NULL_PROTOTYPE_BUG = require('../internals/ie-null-prototype-bug');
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
  // accessors on `Object.prototype` hide the Safari bug for targets that inherit from it
  var target = { __proto__: null, b: 0 };
  return $assign({}, A)[symbol] !== 7
    || objectKeys($assign({}, B)).join('') !== alphabet
    // Safari 12-14 ignores failed addition of properties to non-extensible targets
    // https://bugs.webkit.org/show_bug.cgi?id=220712
    // Firefox 36-38 continues copying properties after an error, so `a` should precede `b`
    // https://bugzilla.mozilla.org/show_bug.cgi?id=1103344
    || FREEZING && (!fails(function () {
      // eslint-disable-next-line es/no-object-preventextensions -- safe
      $assign(Object.preventExtensions(target), B);
    }) || target.b);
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
    var symbols = (!DESCRIPTORS || V8_NAMES_ORDER_BUG) && getOwnPropertySymbols ? getOwnPropertySymbols(S) : null;
    var length = keys.length;
    var total = symbols ? length + symbols.length : length;
    var j = 0;
    var key, descriptor;
    for (; j < total; j++) {
      key = j < length ? keys[j] : symbols[j - length];
      descriptor = DESCRIPTORS && getOwnPropertyDescriptor(S, key);
      if (!DESCRIPTORS || (descriptor ? descriptor.enumerable : IE_WORKAROUND && key in S)) T[key] = S[key];
    }
  } return T;
} : $assign;
