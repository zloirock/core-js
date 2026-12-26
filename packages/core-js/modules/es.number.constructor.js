'use strict';
var $ = require('../internals/export');
var IS_PURE = require('../internals/is-pure');
var DESCRIPTORS = require('../internals/descriptors');
var TO_STRING_TAG_SUPPORT = require('../internals/to-string-tag-support');
var globalThis = require('../internals/global-this');
var path = require('../internals/path');
var uncurryThis = require('../internals/function-uncurry-this');
var isForced = require('../internals/is-forced');
var hasOwn = require('../internals/has-own-property');
var inheritIfRequired = require('../internals/inherit-if-required');
var isPrototypeOf = require('../internals/object-is-prototype-of');
var classof = require('../internals/classof-raw');
var isObject = require('../internals/is-object');
var isSymbol = require('../internals/is-symbol');
var toPrimitive = require('../internals/to-primitive');
var fails = require('../internals/fails');
var getOwnPropertyNames = require('../internals/object-get-own-property-names').f;
var getOwnPropertyDescriptor = require('../internals/object-get-own-property-descriptor').f;
var defineProperty = require('../internals/object-define-property').f;
var thisNumberValue = require('../internals/this-number-value');
var trim = require('../internals/string-trim').trim;

// Rhino 1.7.x exposes Java wrappers through their internal class names
var CHECK_JAVA = !TO_STRING_TAG_SUPPORT && 'Continuation' in globalThis;
var NUMBER = 'Number';
var NativeNumber = globalThis[NUMBER];
var PureNumberNamespace = path[NUMBER];
var NumberPrototype = NativeNumber.prototype;
var Object = globalThis.Object;
var parseInt = globalThis.parseInt;
var TypeError = globalThis.TypeError;
var stringSlice = uncurryThis(''.slice);
var charCodeAt = uncurryThis(''.charCodeAt);

// a number can't start or end with anything except visible ASCII characters
var isPadded = function (string) {
  var first = charCodeAt(string, 0);
  var last = charCodeAt(string, string.length - 1);
  return first < 33 || first > 126 || last < 33 || last > 126;
};

// `ToNumeric` abstract operation
// https://tc39.es/ecma262/#sec-tonumeric
var toNumeric = function (value) {
  // Calling a Java object's valueOf without arguments can invoke a static Java method
  if (CHECK_JAVA && isObject(value) && stringSlice(classof(value), 0, 4) === 'Java') return +value;
  var it = toPrimitive(value, 'number');
  if (typeof it == 'bigint') return it;
  var first, third, radix, maxCode, digits, length, index, code;
  if (isSymbol(it)) throw new TypeError('Cannot convert a Symbol value to a number');
  if (typeof it == 'string' && isPadded(it)) {
    it = trim(it);
    // native conversion can skip U+0085 and U+180E as whitespaces
    if (isPadded(it)) return NaN;
  }
  if (typeof it == 'string' && it.length > 2) {
    first = charCodeAt(it, 0);
    if (first === 43 || first === 45) {
      third = charCodeAt(it, 2);
      if (third === 88 || third === 120) return NaN; // Number('+0x1') should be NaN, old V8 fix
    } else if (first === 48) {
      switch (charCodeAt(it, 1)) {
        // fast equal of /^0b[01]+$/i
        case 66:
        case 98:
          radix = 2;
          maxCode = 49;
          break;
        // fast equal of /^0o[0-7]+$/i
        case 79:
        case 111:
          radix = 8;
          maxCode = 55;
          break;
        default:
          return +it;
      }
      digits = stringSlice(it, 2);
      length = digits.length;
      for (index = 0; index < length; index++) {
        code = charCodeAt(digits, index);
        // parseInt parses a string to a first unavailable symbol
        // but ToNumber should return NaN if a string contains unavailable symbols
        if (code < 48 || code > maxCode) return NaN;
      } return parseInt(digits, radix);
    }
  } return +it;
};

var FORCED = isForced(NUMBER, !NativeNumber(' 0o1') || !NativeNumber('0b1') || NativeNumber('+0x1')
  // Chrome 58-, Edge 14-, FF51-, IE, Safari 7.1-12.0 and Rhino 1.7 on Java 8 skip U+180E as a whitespace
  || NativeNumber('\u180E1'));

var calledWithNew = function (dummy) {
  // includes check on 1..constructor(foo) case
  return isPrototypeOf(NumberPrototype, dummy) && fails(function () { thisNumberValue(dummy); });
};

// `Number` constructor
// https://tc39.es/ecma262/#sec-number-constructor
var NumberWrapper = function Number(value) {
  var n = arguments.length < 1 ? 0 : NativeNumber(toNumeric(value));
  return calledWithNew(this) ? inheritIfRequired(Object(n), this, NumberWrapper) : n;
};

// in the global version, only for the used wrapper:
// V8 switches an object assigned as a `.prototype` of one more function to the slow dictionary mode
if (FORCED || IS_PURE) NumberWrapper.prototype = NumberPrototype;
if (FORCED && !IS_PURE) NumberPrototype.constructor = NumberWrapper;

$({ global: true, constructor: true, wrap: true, forced: FORCED }, {
  Number: NumberWrapper
});

// where a wrapper is used, an enumeration of keys of the prototype returns it to the fast mode in V8,
// the call in the body protects the loop from removal by minifiers
for (var enumerableKey in NumberPrototype) if (hasOwn(NumberPrototype, enumerableKey)) break;

// Use `internal/copy-constructor-properties` helper in `core-js@4`
var copyConstructorProperties = function (target, source) {
  for (var keys = DESCRIPTORS ? getOwnPropertyNames(source) : (
    // ES3:
    'MAX_VALUE,MIN_VALUE,NaN,NEGATIVE_INFINITY,POSITIVE_INFINITY,' +
    // ES2015 (in case, if modules with ES2015 Number statics required before):
    'EPSILON,MAX_SAFE_INTEGER,MIN_SAFE_INTEGER,isFinite,isInteger,isNaN,isSafeInteger,parseFloat,parseInt,' +
    // ESNext
    'fromString,range'
  ).split(','), j = 0, key; keys.length > j; j++) {
    if (hasOwn(source, key = keys[j]) && !hasOwn(target, key)) {
      defineProperty(target, key, getOwnPropertyDescriptor(source, key));
    }
  }
};

// Native pure wrappers already preserve these properties in `export`.
// Forced replacements and ES3 engines still need the Number-specific fallback.
if (FORCED || (IS_PURE && !DESCRIPTORS)) {
  if (IS_PURE && PureNumberNamespace) copyConstructorProperties(path[NUMBER], PureNumberNamespace);
  copyConstructorProperties(path[NUMBER], NativeNumber);
}
