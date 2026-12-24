'use strict';
var isCallable = require('../internals/is-callable');
var isObject = require('../internals/is-object');

// returns `then` method of thenables, which can be falsy `document.all`, and `false` for other values
module.exports = function (it) {
  var then;
  return isObject(it) && isCallable(then = it.then) ? then : false;
};
