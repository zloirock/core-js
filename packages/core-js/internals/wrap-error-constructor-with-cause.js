'use strict';
var $ = require('../internals/export');
var globalThis = require('../internals/global-this');
var getBuiltIn = require('../internals/get-built-in');
var hasOwn = require('../internals/has-own-property');
var createNonEnumerableProperty = require('../internals/create-non-enumerable-property');
var isPrototypeOf = require('../internals/object-is-prototype-of');
var setPrototypeOf = require('../internals/object-set-prototype-of');
var copyConstructorProperties = require('../internals/copy-constructor-properties');
var proxyAccessor = require('../internals/proxy-accessor');
var inheritIfRequired = require('../internals/inherit-if-required');
var normalizeStringArgument = require('../internals/normalize-string-argument');
var installErrorCause = require('../internals/install-error-cause');
var installErrorStack = require('../internals/error-stack-install');
var DESCRIPTORS = require('../internals/descriptors');
var IS_PURE = require('../internals/is-pure');

var WEB_ASSEMBLY = 'WebAssembly';

module.exports = function (ERROR_NAME, wrapper, FORCED, IS_WEB_ASSEMBLY) {
  var arity = ERROR_NAME === 'AggregateError' ? 2 : 1;
  var target = IS_WEB_ASSEMBLY ? globalThis[WEB_ASSEMBLY] : globalThis;
  if (!target || (arity === 1 && !target[ERROR_NAME])) return;
  var OriginalError = IS_WEB_ASSEMBLY ? getBuiltIn(WEB_ASSEMBLY, ERROR_NAME) : getBuiltIn(ERROR_NAME);
  // Avoid wrapping the pure AggregateError twice on engines without cause support.
  if (IS_PURE && FORCED && arity === 2) OriginalError = globalThis.AggregateError || OriginalError;

  var prototype = OriginalError && OriginalError.prototype;

  // V8 9.3- bug https://issues.chromium.org/issues/42201981
  if (!IS_PURE && prototype && hasOwn(prototype, 'cause')) delete prototype.cause;

  var WrappedError = OriginalError;
  if (FORCED && OriginalError) {
    var STACK_TRACE_LIMIT = 'stackTraceLimit';
    var BaseError = getBuiltIn('Error');
    WrappedError = wrapper(function (that, message, args, errors) {
      var stringMessage = normalizeStringArgument(message, undefined);
      var result;
      if (stringMessage === undefined) result = arity === 2 ? new OriginalError(errors) : new OriginalError();
      else {
        // V8 can keep the original message in the stack even after captureStackTrace.
        result = arity === 2 ? new OriginalError(errors, stringMessage) : new OriginalError(stringMessage);
        createNonEnumerableProperty(result, 'message', stringMessage);
      }
      installErrorStack(result, WrappedError, 2);
      if (that && isPrototypeOf(prototype, that)) inheritIfRequired(result, that, WrappedError);
      if (args.length > arity) installErrorCause(result, args[arity]);
      return result;
    });

    WrappedError.prototype = prototype;

    if (ERROR_NAME !== 'Error') {
      if (setPrototypeOf) setPrototypeOf(WrappedError, BaseError);
      else copyConstructorProperties(WrappedError, BaseError, { name: true });
    } else if (DESCRIPTORS && STACK_TRACE_LIMIT in OriginalError) {
      proxyAccessor(WrappedError, OriginalError, STACK_TRACE_LIMIT);
      proxyAccessor(WrappedError, OriginalError, 'prepareStackTrace');
    }

    if (IS_PURE && ERROR_NAME === 'Error') {
      // Preserve an earlier isError export and let the polyfill replace a frozen native method.
      var isError = getBuiltIn('Error', 'isError');
      if (isError || hasOwn(OriginalError, 'isError')) createNonEnumerableProperty(WrappedError, 'isError', isError);
    }

    copyConstructorProperties(WrappedError, OriginalError);
  }

  var O = {};
  // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
  O[ERROR_NAME] = WrappedError;
  if (IS_WEB_ASSEMBLY) $({ target: WEB_ASSEMBLY, stat: true, constructor: true, arity: 1, forced: FORCED }, O);
  else $({ global: true, wrap: ERROR_NAME === 'Error', constructor: true, arity: arity, forced: FORCED }, O);

  // Only update the shared prototype if the export installed the wrapper.
  if (!IS_PURE && FORCED && WrappedError && target[ERROR_NAME] === WrappedError) try {
    // Safari 13- bug: WebAssembly errors have incorrect names.
    if (prototype.name !== ERROR_NAME) createNonEnumerableProperty(prototype, 'name', ERROR_NAME);
    prototype.constructor = WrappedError;
    // Some entries replace Error but keep a native AggregateError without cause support.
    if (ERROR_NAME === 'Error' && setPrototypeOf) {
      var Aggregate = globalThis.AggregateError;
      // eslint-disable-next-line es/no-object-getprototypeof -- safe
      var getPrototypeOf = Object.getPrototypeOf;
      if (getPrototypeOf && typeof Aggregate == 'function' && getPrototypeOf(Aggregate) === OriginalError) {
        setPrototypeOf(Aggregate, WrappedError);
      }
    }
  } catch (error) { /* empty */ }
};
