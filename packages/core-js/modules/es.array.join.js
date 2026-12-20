'use strict';
var $ = require('../internals/export');
var fails = require('../internals/fails');
var DESCRIPTORS = require('../internals/descriptors');
var isArray = require('../internals/is-array');
var isNullOrUndefined = require('../internals/is-null-or-undefined');
var lengthOfArrayLike = require('../internals/length-of-array-like');
var toString = require('../internals/to-string');
var uncurryThis = require('../internals/function-uncurry-this');
var IndexedObject = require('../internals/indexed-object');
var toIndexedObject = require('../internals/to-indexed-object');
var arrayMethodIsStrict = require('../internals/array-method-is-strict');

var nativeJoin = uncurryThis([].join);
var active;

// V8 < 5.1 reads index 0 twice for a non-empty separator.
// https://github.com/v8/v8/commit/c4f39389ea2dad857a2415a783bc7fbc4bdf0f6b
var READS_FIRST_TWICE = DESCRIPTORS && fails(function () {
  var reads = 0;
  // eslint-disable-next-line es/no-object-defineproperty -- guarded by DESCRIPTORS
  var object = Object.defineProperty({ length: 2 }, 0, { get: function () { return ++reads; } });
  return nativeJoin(object, ',') !== '1,';
});

var ES3_STRINGS = IndexedObject !== Object;
var FORCED = READS_FIRST_TWICE || ES3_STRINGS || !arrayMethodIsStrict('join', ',');

// `Array.prototype.join` method
// https://tc39.es/ecma262/#sec-array.prototype.join
$({ target: 'Array', proto: true, forced: FORCED }, {
  join: function join(separator) {
    var O = toIndexedObject(this);
    var sep = separator === undefined ? ',' : separator;
    if (!READS_FIRST_TWICE) return nativeJoin(O, sep);
    var length = lengthOfArrayLike(O);
    var previous = active;
    var result = '';
    var entry, element, index;
    sep = toString(sep);
    if (!length) return '';
    // like V8, skip arrays that are already being joined
    if (isArray(O)) {
      for (entry = previous; entry; entry = entry.parent) if (entry.array === O) return '';
      active = { array: O, parent: previous };
    }
    try {
      for (index = 0; index < length; index++) {
        if (index) result += sep;
        element = O[index];
        if (!isNullOrUndefined(element)) result += toString(element);
      }
    } finally {
      active = previous;
    }
    return result;
  }
});
