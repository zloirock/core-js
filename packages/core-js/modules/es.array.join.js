'use strict';
var $ = require('../internals/export');
var uncurryThis = require('../internals/function-uncurry-this');
var toObject = require('../internals/to-object');
var fails = require('../internals/fails');

var nativeJoin = uncurryThis([].join);

// IE and Edge < 13 accept nullish `this`
var STRICT_METHOD = fails(function () {
  nativeJoin(null, ',');
});

// `Array.prototype.join` method
// https://tc39.es/ecma262/#sec-array.prototype.join
$({ target: 'Array', proto: true, forced: !STRICT_METHOD }, {
  join: function join(separator) {
    return nativeJoin(toObject(this), separator);
  },
});
