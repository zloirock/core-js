'use strict';
var call = require('../internals/function-call');

var $Uint8Array = Uint8Array;
var Uint8ArrayPrototype = $Uint8Array.prototype;

module.exports = function (source, target, length) {
  var bytes = new $Uint8Array(source, 0, length);
  // the `set` polyfill can load after `structuredClone` or `transfer`
  call(Uint8ArrayPrototype.set, new $Uint8Array(target, 0, length), bytes);
};
