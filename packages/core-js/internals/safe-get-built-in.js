'use strict';
var globalThis = require('../internals/global-this');
var DESCRIPTORS = require('../internals/descriptors');

// eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
var getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
// eslint-disable-next-line es/no-object-getprototypeof -- safe
var getPrototypeOf = Object.getPrototypeOf;
var ObjectPrototype = Object.prototype;

// Avoid NodeJS experimental warning
module.exports = function (name) {
  var value, descriptor, proto;
  if (DESCRIPTORS) {
    descriptor = getOwnPropertyDescriptor(globalThis, name);
    // Cloudflare Workers expose `queueMicrotask` on the global object's prototype
    if (!descriptor && getPrototypeOf) {
      proto = getPrototypeOf(globalThis);
      if (proto && proto !== ObjectPrototype) descriptor = getOwnPropertyDescriptor(proto, name);
    }
    value = descriptor && descriptor.value;
  } else value = globalThis[name];
  return typeof value == 'function' ? value : undefined;
};
