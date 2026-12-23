'use strict';
var classof = require('../internals/classof-raw');
var getMethod = require('../internals/get-method');
var hasRegExpMatcher = require('../internals/regexp-has-matcher');

var RegExpPrototype = RegExp.prototype;

// A RegExp from another realm can lack a symbol method, use the current realm's one.
// An explicit `null` or `undefined` disables it.
module.exports = function (it, SYMBOL) {
  var method = getMethod(it, SYMBOL);
  return method === undefined && (hasRegExpMatcher ? hasRegExpMatcher(it) : classof(it) === 'RegExp') && !(SYMBOL in it)
    ? RegExpPrototype[SYMBOL] : method;
};
