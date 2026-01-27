'use strict';
var $ = require('../internals/export');
var createProperty = require('../internals/create-property');
var getOwnPropertyDescriptorModule = require('../internals/object-get-own-property-descriptor');
var getBuiltIn = require('../internals/get-built-in');
var hasOwn = require('../internals/has-own-property');
var isNullOrUndefined = require('../internals/is-null-or-undefined');
var toString = require('../internals/to-string');
var shared = require('../internals/shared');
var NATIVE_SYMBOL_REGISTRY = require('../internals/symbol-registry-detection');

var StringToSymbolRegistry = NATIVE_SYMBOL_REGISTRY || shared('string-to-symbol-registry');
var SymbolToStringRegistry = NATIVE_SYMBOL_REGISTRY || shared('symbol-to-string-registry');
// @dependency: es.symbol.constructor
// @dependency: es.symbol.description
var Symbol = getBuiltIn('Symbol');

// `Symbol.for` method
// https://tc39.es/ecma262/#sec-symbol.for
$({ target: 'Symbol', stat: true, forced: !NATIVE_SYMBOL_REGISTRY }, {
  for: function (key) {
    var string = toString(key);
    var descriptor;
    // Safari <= 5.1 has an own `__proto__` even before registration.
    // In Chrome < 25 and NodeJS 0.10, only the descriptor exposes the stored symbol.
    if (string === '__proto__') {
      descriptor = getOwnPropertyDescriptorModule.f(StringToSymbolRegistry, string);
      // Before registration the descriptor exposes Object.prototype in Safari 3.2.3 and null in Chrome 25-27.
      if (descriptor && !isNullOrUndefined(descriptor.value) && descriptor.value !== Object.prototype) return descriptor.value;
    } else if (hasOwn(StringToSymbolRegistry, string)) return StringToSymbolRegistry[string];
    var symbol = Symbol(string);
    // In Chrome 25-27, `__proto__` is non-configurable and its descriptor exposes the prototype.
    if (descriptor && !descriptor.configurable) StringToSymbolRegistry[string] = symbol;
    else createProperty(StringToSymbolRegistry, string, symbol);
    SymbolToStringRegistry[symbol] = string;
    return symbol;
  },
});
