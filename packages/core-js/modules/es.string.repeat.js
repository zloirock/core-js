'use strict';
var $ = require('../internals/export');
var repeat = require('../internals/string-repeat');
var V8_VERSION = require('../internals/environment-v8-version');

// V8 ~ Chrome 41-48 throws an error on an empty string with a huge count
// detected by the version since such a call can hang in third-party polyfills
var FORCED = V8_VERSION && V8_VERSION < 49;

// `String.prototype.repeat` method
// https://tc39.es/ecma262/#sec-string.prototype.repeat
$({ target: 'String', proto: true, forced: FORCED }, {
  repeat: repeat,
});
