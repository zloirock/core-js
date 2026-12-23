'use strict';
var call = require('../internals/function-call');
var classof = require('../internals/classof-raw');
var hasOwn = require('../internals/has-own-property');
var isPrototypeOf = require('../internals/object-is-prototype-of');
var regExpFlagsDetection = require('../internals/regexp-flags-detection');
var regExpFlagsGetterImplementation = require('../internals/regexp-flags');

var RegExpPrototype = RegExp.prototype;

module.exports = regExpFlagsDetection.correctNative ? function (it) {
  return it.flags;
} : function (it) {
  // the getter can be incorrect in this realm or missing in another one
  return (isPrototypeOf(RegExpPrototype, it)
    ? !regExpFlagsDetection.correct && !hasOwn(it, 'flags')
    : classof(it) === 'RegExp' && !('flags' in it)
  ) ? call(regExpFlagsGetterImplementation, it) : it.flags;
};
