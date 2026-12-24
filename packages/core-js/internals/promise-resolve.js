'use strict';
var anObject = require('../internals/an-object');
var newPromiseCapability = require('../internals/new-promise-capability');
var path = require('../internals/path');
var IS_PURE = require('../internals/is-pure');
var NativePromiseConstructor = require('../internals/promise-native-constructor');

var NativePromisePrototype = NativePromiseConstructor && NativePromiseConstructor.prototype;

module.exports = function (C, x) {
  anObject(C);
  // `.constructor` of native promises is the native constructor, not the wrapper from the pure version
  if (IS_PURE && C === path.Promise && C.prototype === NativePromisePrototype) {
    C = NativePromiseConstructor;
  }
  if (x instanceof C && x.constructor === C) return x;
  var promiseCapability = newPromiseCapability.f(C);
  var resolve = promiseCapability.resolve;
  resolve(x);
  return promiseCapability.promise;
};
