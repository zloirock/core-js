// @types: proposals/promise-any
// @types: proposals/error-cause
'use strict';
var $ = require('../internals/export');
var globalThis = require('../internals/global-this');
var getBuiltIn = require('../internals/get-built-in');
var IS_PURE = require('../internals/is-pure');
var isPrototypeOf = require('../internals/object-is-prototype-of');
var inheritIfRequired = require('../internals/inherit-if-required');
var setPrototypeOf = require('../internals/object-set-prototype-of-simple');
var createNonEnumerableProperty = require('../internals/create-non-enumerable-property');
var createPropertyDescriptor = require('../internals/create-property-descriptor');
var installErrorCause = require('../internals/install-error-cause');
var installErrorStack = require('../internals/error-stack-install');
var clearErrorStack = require('../internals/error-stack-clear');
var iterate = require('../internals/iterate');
var normalizeStringArgument = require('../internals/normalize-string-argument');

var $Error = clearErrorStack.UnwrappedError || Error;
var NativeAggregateError = globalThis.AggregateError;
var WRAP_NATIVE = IS_PURE && typeof NativeAggregateError == 'function';
var getPrototypeOf = Object.getPrototypeOf;
var push = [].push;

var $AggregateError = function AggregateError(errors, message /* , options */) {
  var isInstance = isPrototypeOf(AggregateErrorPrototype, this);
  if (WRAP_NATIVE) {
    var result = new NativeAggregateError(errors, message, arguments[2]);
    if (isInstance) inheritIfRequired(result, this, AggregateErrorPrototype);
    installErrorStack(result, $AggregateError, 1);
    return result;
  }
  var that = setPrototypeOf(new $Error(), isInstance ? getPrototypeOf(this) : AggregateErrorPrototype);
  if (message !== undefined) createNonEnumerableProperty(that, 'message', normalizeStringArgument(message));
  installErrorStack(that, $AggregateError, 1);
  if (arguments.length > 2) installErrorCause(that, arguments[2]);
  var errorsArray = [];
  // @dependency: es.array.iterator
  // @dependency: es.string.iterator
  // @dependency: web.dom-collections.iterator
  iterate(errors, push, { that: errorsArray });
  createNonEnumerableProperty(that, 'errors', errorsArray);
  return that;
};

// @dependency: es.error.cause
setPrototypeOf($AggregateError, getBuiltIn('Error'));

var AggregateErrorPrototype = $AggregateError.prototype = WRAP_NATIVE ? NativeAggregateError.prototype : Object.create($Error.prototype, {
  constructor: createPropertyDescriptor(1, $AggregateError),
  message: createPropertyDescriptor(1, ''),
  name: createPropertyDescriptor(1, 'AggregateError'),
});

// `AggregateError` constructor
// https://tc39.es/ecma262/#sec-aggregate-error-constructor
$({ global: true, constructor: true, arity: 2, forced: WRAP_NATIVE }, {
  AggregateError: $AggregateError,
});
