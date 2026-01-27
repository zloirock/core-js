// @no-types: because of a conflict with lib.dom.d.ts
'use strict';
var defineBuiltIn = require('../internals/define-built-in');
var uncurryThis = require('../internals/function-uncurry-this');
var toUSVString = require('../internals/to-usv-string');
var validateArgumentsLength = require('../internals/validate-arguments-length');

// @dependency: web.url-search-params.constructor
// eslint-disable-next-line no-restricted-globals -- the entry point loads the constructor first
var $URLSearchParams = URLSearchParams;
var URLSearchParamsPrototype = $URLSearchParams.prototype;
var getAll = uncurryThis(URLSearchParamsPrototype.getAll);
var $has = uncurryThis(URLSearchParamsPrototype.has);
var params = new $URLSearchParams('a=1');

// `undefined` case is a Chromium 117 bug
// https://issues.chromium.org/issues/40278437
if (params.has('a', 2) || !params.has('a', undefined)) {
  defineBuiltIn(URLSearchParamsPrototype, 'has', function has(name /* , value */) {
    var length = arguments.length;
    var value = length < 2 ? undefined : arguments[1];
    // Check the receiver before converting user arguments.
    if (typeof name != 'string' || (value !== undefined && typeof value != 'string')) $has(this, '');
    validateArgumentsLength(length, 1);
    var key = toUSVString(name);
    if (value === undefined) return $has(this, key);
    value = toUSVString(value);
    var values = getAll(this, key);
    var index = 0;
    while (index < values.length) {
      if (values[index++] === value) return true;
    } return false;
  }, { enumerable: true, unsafe: true });
}
