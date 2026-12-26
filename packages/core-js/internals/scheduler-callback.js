'use strict';
var globalThis = require('../internals/global-this');
var apply = require('../internals/function-apply');
var isCallable = require('../internals/is-callable');
var toString = require('../internals/to-string');
var arraySlice = require('../internals/array-slice-simple');
var validateArgumentsLength = require('../internals/validate-arguments-length');
var DESCRIPTORS = require('../internals/descriptors');

// In IE8- even indirect eval runs in the caller's scope.
// eslint-disable-next-line no-eval -- run string handlers as global code
var globalEval = !DESCRIPTORS && globalThis.execScript || globalThis.eval;

module.exports = function (args, firstParamIndex) {
  var hasParams = validateArgumentsLength(args.length, 1) > firstParamIndex;
  var handler = args[0];
  if (!isCallable(handler)) {
    var code = toString(handler);
    return function () {
      globalEval(code);
    };
  }
  if (!hasParams) return handler;
  var params = arraySlice(args, firstParamIndex);
  return function () {
    apply(handler, this, params);
  };
};
