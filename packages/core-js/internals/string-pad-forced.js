'use strict';
var V8_VERSION = require('../internals/environment-v8-version');
var WEBKIT = require('../internals/environment-webkit-version');

// Safari 10.0 and all browsers on iOS 10.0-10.2 can return a wrong result
// https://github.com/zloirock/core-js/issues/280
// https://bugs.webkit.org/show_bug.cgi?id=161944
var WEBKIT_BUG = WEBKIT === 602;

// V8 ~ Chrome 57-63 returns a short string instead of throwing an error if the length is too big
// V8 ~ Chrome 64-69 throws this error even with an empty filler
// detected by the version since a probe of the first bug crashes Rhino with an out of memory error
var V8_BUG = V8_VERSION && V8_VERSION < 70;

module.exports = WEBKIT_BUG || V8_BUG;
