'use strict';
var DESCRIPTORS = require('../internals/descriptors');
var fails = require('../internals/fails');

// eslint-disable-next-line es/no-object-defineproperty -- required for testing
var defineProperty = Object.defineProperty;

// Rhino skips keys that become enumerable, and Edge can copy keys that become non-enumerable.
module.exports = function (METHOD_NAME) {
  var method = Object[METHOD_NAME];
  return !method || DESCRIPTORS && fails(function () {
    var read = '';
    // `a` is an accessor from the start since Safari 13- moves redefined data properties to the end
    var source = {};
    defineProperty(source, 'a', { enumerable: true, get: function () {
      defineProperty(source, 'b', { enumerable: true, get: function () { read += 'b'; } });
      defineProperty(source, 'c', { enumerable: false, get: function () { read += 'c'; } });
    } });
    defineProperty(source, 'b', { configurable: true, value: 2 });
    source.c = 3;
    if (METHOD_NAME === 'assign') method({}, source);
    else method(source);
    return read !== 'b';
  });
};
