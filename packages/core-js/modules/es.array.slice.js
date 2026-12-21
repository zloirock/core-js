'use strict';
var $ = require('../internals/export');
var globalThis = require('../internals/global-this');
var fails = require('../internals/fails');
var hasIndex = require('../internals/array-has-index');
var hasOwn = require('../internals/has-own-property');
var isArray = require('../internals/is-array');
var toAbsoluteIndex = require('../internals/to-absolute-index');
var lengthOfArrayLike = require('../internals/length-of-array-like');
var toIndexedObject = require('../internals/to-indexed-object');
var createProperty = require('../internals/create-property');
var getOwnPropertyNames = require('../internals/object-get-own-property-names').f;
var getPrototypeOf = require('../internals/object-get-prototype-of');
var setPrototypeOf = require('../internals/object-set-prototype-of');
var setArrayLength = require('../internals/array-set-length');
var arraySpeciesConstructor = require('../internals/array-species-constructor');
var arrayMethodHasSpeciesSupport = require('../internals/array-method-has-species-support');
var arrayMethodSetsPositiveLength = require('../internals/array-method-sets-positive-length');
var mayTruncateToNegativeZero = require('../internals/may-truncate-to-negative-zero');
var nativeSlice = require('../internals/array-slice');
var V8_VERSION = require('../internals/environment-v8-version');
var wellKnownSymbol = require('../internals/well-known-symbol');

// V8 3.15 - 3.29 can assign elements through inherited setters. Earlier versions can invoke
// accessors just by listing the names on Object.prototype. In NodeJS, environment-v8-version returns 1 for V8 3.x.
// https://github.com/v8/v8/commit/af824eab8f7910e75bb38ce915deb514e62a0be7
var versions = V8_VERSION === 1 && globalThis.process && globalThis.process.versions;
var CHECK_PROTOTYPES = V8_VERSION >= 25 && V8_VERSION < 40 || versions && /^3\.(?:1[5-9]|2\d)\./.test(versions.v8);
var ObjectPrototype = Object.prototype;
var $Array = Array;
var ArrayPrototype = $Array.prototype;
var SPECIES = wellKnownSymbol('species');
var max = Math.max;
var NO_PROXY = typeof globalThis.Proxy != 'function';

var isSimpleBound = function (value) {
  var type = typeof value;
  return value === undefined || value === null || type === 'number' || type === 'string' || type === 'boolean';
};

var HAS_SPECIES_SUPPORT = !CHECK_PROTOTYPES && arrayMethodHasSpeciesSupport('slice');

// An end that truncates to -0 is kept as -0: V8 5.1 - 6.3 set it as the `length` of the result,
// V8 6.4 - 8.1 pass it to the species constructor while elements follow the start.
// https://github.com/v8/v8/commit/b590679496e829fd2f88ba4494072f0196c979de
// https://issues.chromium.org/issues/42200281
var NEGATIVE_ZERO_END = HAS_SPECIES_SUPPORT && !arrayMethodSetsPositiveLength([].slice, [0, -0]);

// V8 5.1 - 6.3 skip writing the `length` of a species result when the end falls before the start, ChakraCore - of any
// empty one, so it fails the probe above too.
// https://github.com/v8/v8/commit/b590679496e829fd2f88ba4494072f0196c979de
// https://github.com/chakra-core/ChakraCore/blob/a75335bb5ab3905236902b2aede192ab64eed9df/lib/Runtime/Library/JavascriptArray.cpp#L6451-L6455
// Safari 10 passes the unsigned difference to the species constructor when the end precedes the start.
// https://github.com/WebKit/WebKit/commit/d53b2415a1a7dfbe9e4d46b9d12593c499d1c890
var BROKEN_EMPTY_SLICE = HAS_SPECIES_SUPPORT && !arrayMethodSetsPositiveLength([].slice, [1, 0]);

// ChakraCore copies only up to the current length, so when the bounds conversion or the species lookup shrinks an array
// with indices on its own prototype, the inherited elements of the dropped range are lost
// https://github.com/chakra-core/ChakraCore/blob/a75335bb5ab3905236902b2aede192ab64eed9df/lib/Runtime/Library/JavascriptArray.cpp#L11318
var LOSES_INHERITED_ELEMENTS = HAS_SPECIES_SUPPORT && !!setPrototypeOf && fails(function () {
  var array = setPrototypeOf([0, 0], setPrototypeOf({ 1: 1 }, ArrayPrototype));
  var start = { valueOf: function () {
    array.length = 1;
    return 0;
  } };
  return nativeSlice(array, start)[1] !== 1;
});

// ChakraCore truncates the start of an array-like to 32 bits and does not read index 2 ** 32 - 1, which is not an
// array index; Firefox < 55 clamps array-like `length` to 32 bits and Safari < 14 converts it to a 32-bit unsigned integer
// https://github.com/chakra-core/ChakraCore/blob/a75335bb5ab3905236902b2aede192ab64eed9df/lib/Runtime/Library/JavascriptArray.cpp#L6445-L6446
// https://bugzilla.mozilla.org/show_bug.cgi?id=924058
// https://bugs.webkit.org/show_bug.cgi?id=211205
var LOSES_LARGE_INDICES = HAS_SPECIES_SUPPORT && fails(function () {
  var result = nativeSlice({ length: 4294967298, 4294967295: 1, 4294967296: 2 }, 4294967295);
  return result[0] !== 1 || result[1] !== 2;
});

var FORCED = !HAS_SPECIES_SUPPORT || NEGATIVE_ZERO_END || BROKEN_EMPTY_SLICE || LOSES_INHERITED_ELEMENTS || LOSES_LARGE_INDICES;

// `Array.prototype.slice` method
// https://tc39.es/ecma262/#sec-array.prototype.slice
// fallback for not array-like ES3 strings and DOM objects
$({ target: 'Array', proto: true, forced: FORCED }, {
  slice: function slice(start, end) {
    var Species;
    // only an array with another prototype or an own `constructor` gets another species (unless `Array.prototype` or
    // `Array` is changed), so only there the native may pass a wrong count or set `length` incorrectly. The check calls no
    // `constructor` getter, a proxy sees its traps; ChakraCore loses inherited elements only of an array with another
    // prototype, large indices - of a non-array
    if (HAS_SPECIES_SUPPORT
      && !((BROKEN_EMPTY_SLICE || NEGATIVE_ZERO_END && mayTruncateToNegativeZero(end)) && isArray(this)
        && (hasOwn(this, 'constructor') || getPrototypeOf(this) !== ArrayPrototype))
      && (!LOSES_INHERITED_ELEMENTS || !isArray(this) || getPrototypeOf(this) === ArrayPrototype)
      && (!LOSES_LARGE_INDICES || isArray(this))) {
      return nativeSlice(this, start, end);
    }
    // fast path for plain arrays on engines without proper `@@species` support (e.g. Hermes, Rhino, legacy engines);
    // primitive bounds cannot shrink the array, and branching on `end === undefined` avoids IE <= 8 treating it as 0
    // Rhino 1.7.13 throws a Java exception in Array.isArray on an undefined receiver
    if (!CHECK_PROTOTYPES && !HAS_SPECIES_SUPPORT && this !== undefined && isArray(this)
      && isSimpleBound(start) && isSimpleBound(end)
      && ArrayPrototype.constructor === $Array
      && !hasOwn(this, 'constructor') && getPrototypeOf(this) === ArrayPrototype
      && ((Species = $Array[SPECIES]) === $Array || Species === undefined || Species === null)) {
      return end === undefined ? nativeSlice(this, start) : nativeSlice(this, start, end);
    }
    var O = toIndexedObject(this);
    var length = lengthOfArrayLike(O);
    var k = toAbsoluteIndex(start, length);
    var fin = end === undefined ? length : toAbsoluteIndex(end, length);
    var Constructor = Species !== undefined ? Species : arraySpeciesConstructor(O);
    // Bound or species conversion may have shortened the source.
    // Keep sparse arrays fast. Old V8 lists indices first. Check after both conversions, which may add setters.
    if ((NO_PROXY || CHECK_PROTOTYPES) && Constructor === $Array && isArray(O) && fin <= O.length
      && (!CHECK_PROTOTYPES || !ArrayPrototype.length && getPrototypeOf(ArrayPrototype) === ObjectPrototype
        && !(getOwnPropertyNames(ObjectPrototype)[0] >= 0))) {
      return nativeSlice(O, k, fin);
    }
    var count = max(fin - k, 0);
    // V8 3.19.13 can skip a constructor after repeated calls to Array at the same `new` site
    // https://github.com/v8/v8/commit/5b2c1a50d9d04167c8c83855365e86720ee4f3b6
    var result = Constructor === $Array ? $Array(count) : new Constructor(count);
    var n;
    for (n = 0; k < fin; k++, n++) if (hasIndex(O, k)) createProperty(result, n, O[k]);
    setArrayLength(result, n);
    return result;
  }
});
