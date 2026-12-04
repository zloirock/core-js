'use strict';
var userAgent = require('../internals/environment-user-agent');
var V8_VERSION = require('../internals/environment-v8-version');

// Safari 10.0 bug, https://github.com/zloirock/core-js/issues/280
var WEBKIT_BUG = /Version\/10(?:\.\d+){1,2}(?: [\w./]+)?(?: Mobile\/\w+)? Safari\//.test(userAgent);

// V8 ~ Chrome 57-63 returns a short string instead of throwing an error if the length is too big
// V8 ~ Chrome 64-69 throws this error even with an empty filler
// detected by the version since a probe of the first bug crashes Rhino with an out of memory error
var V8_BUG = V8_VERSION && V8_VERSION < 70;

module.exports = WEBKIT_BUG || V8_BUG;
