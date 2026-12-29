'use strict';
var $ = require('../internals/export');
var getBuiltIn = require('../internals/get-built-in');
var fails = require('../internals/fails');
var call = require('../internals/function-call');
var apply = require('../internals/function-apply');
var bind = require('../internals/function-bind-context');
var uncurryThis = require('../internals/function-uncurry-this');
var InternalStateModule = require('../internals/internal-state');
var anInstance = require('../internals/an-instance');
var inheritIfRequired = require('../internals/inherit-if-required');
var copyConstructorProperties = require('../internals/copy-constructor-properties');
var isCallable = require('../internals/is-callable');
var isForced = require('../internals/is-forced');
var isPrototypeOf = require('../internals/object-is-prototype-of');
var ownKeys = require('../internals/own-keys');
var hasOwn = require('../internals/has-own-property');
var getPrototypeOf = require('../internals/object-get-prototype-of');
var getOwnPropertyDescriptor = require('../internals/object-get-own-property-descriptor').f;
var defineProperty = require('../internals/object-define-property').f;
var DESCRIPTORS = require('../internals/descriptors');
var classof = require('../internals/classof');
var isObject = require('../internals/is-object');
var $toString = require('../internals/to-string');
var toUSVString = require('../internals/to-usv-string');
var create = require('../internals/object-create');
var createPropertyDescriptor = require('../internals/create-property-descriptor');
var uncurryThisAccessor = require('../internals/function-uncurry-this-accessor');
var validateArgumentsLength = require('../internals/validate-arguments-length');

var NativeURLSearchParams = getBuiltIn('URLSearchParams');
var nativeParamsToString = isCallable(NativeURLSearchParams) && uncurryThis(NativeURLSearchParams.prototype.toString);

var URL_SEARCH_PARAMS = 'URLSearchParams';
var push = uncurryThis([].push);
var getState = InternalStateModule.get;

var serializeBody = function (body) {
  var state = getState(body);
  if (state.type === URL_SEARCH_PARAMS) return state.serialize();
  if (nativeParamsToString) {
    try { return nativeParamsToString(body); } catch (error) { /* empty */ }
  }
  return $toString(body);
};

var FORM_CONTENT_TYPE = 'application/x-www-form-urlencoded;charset=UTF-8';

var hasFormType = function (body) {
  return body.headers.get('content-type') === FORM_CONTENT_TYPE;
};

var patchFetch = function (NATIVE_INSTANCES) {
  var Headers = getBuiltIn('Headers');
  var NativeRequest = getBuiltIn('Request');
  var NativeResponse = getBuiltIn('Response');
  // native instances need no wrappers where the fetch API takes a native `URLSearchParams`
  if (NATIVE_INSTANCES && !fails(function () {
    var params = new NativeURLSearchParams('a=1');
    return !hasFormType(new NativeRequest('http://a', { method: 'POST', body: params })) || !hasFormType(new NativeResponse(params));
  })) return;
  if (isCallable(Headers)) {
    var ArrayBuffer = getBuiltIn('ArrayBuffer');
    var nativeFetch = getBuiltIn('fetch');
    var RequestPrototype = NativeRequest && NativeRequest.prototype;
    var HeadersPrototype = Headers.prototype;
    var headersHas = uncurryThis(HeadersPrototype.has);
    var headersSet = uncurryThis(HeadersPrototype.set);
    var ResponsePrototype = NativeResponse && NativeResponse.prototype;

    var wrapHeaders = function (init) {
      // old Chromium rejects an explicit `undefined`
      var headers = init === undefined ? new Headers() : new Headers(init);
      if (!headersHas(headers, 'content-type')) headersSet(headers, 'content-type', FORM_CONTENT_TYPE);
      return headers;
    };

    var requestHeaders = uncurryThisAccessor(RequestPrototype, 'headers', 'get');
    var requestMode = uncurryThisAccessor(RequestPrototype, 'mode', 'get');

    var getHeaders = function (request) {
      return requestHeaders ? requestHeaders(request) : request.headers;
    };

    var isRequest = function (it) {
      return !!RequestPrototype && isPrototypeOf(RequestPrototype, it)
        // an object that only inherits from the prototype is not a Request
        && !fails(function () { if (requestHeaders) requestHeaders(it); });
    };

    var requestWithOptions = function (input, init, fetch) {
      var options = init;
      var owner = DESCRIPTORS ? init : null;
      var descriptor;
      while (owner !== null && !(descriptor = getOwnPropertyDescriptor(owner, 'body'))) owner = getPrototypeOf(owner);
      var body = init.body;
      if (classof(body) === URL_SEARCH_PARAMS) {
        var headers = init.headers;
        var mode = init.mode;
        // Options without headers or mode keep those of the input Request.
        if (headers === undefined && isRequest(input)) headers = getHeaders(input);
        if (mode === undefined && (requestMode || isRequest(input))) {
          try { mode = requestMode ? requestMode(input) : input.mode; } catch (error) { /* empty */ }
        }
        // Drop an author type that is not allowed in this mode before adding the form type.
        if (mode === 'no-cors' && isCallable(NativeRequest) && isObject(headers)) {
          headers = getHeaders(new NativeRequest('http://a', { mode: mode, headers: headers }));
        }
        options = create(init, {
          body: createPropertyDescriptor(0, serializeBody(body)),
          headers: createPropertyDescriptor(0, wrapHeaders(headers))
        });
        // Early Deno ignores options when fetching a Request and drops its replacement headers.
        if (!fetch || isRequest(input)) {
          input = new NativeRequest(input, options);
          headers = getHeaders(input);
          if (!headersHas(headers, 'content-type')) headersSet(headers, 'content-type', FORM_CONTENT_TYPE);
          if (!fetch) return input;
        }
      } else if (DESCRIPTORS && (descriptor ? hasOwn(descriptor, 'get') : body !== undefined)) {
        // Cache the first body and forward existing options to the original dictionary.
        options = create(init, { body: createPropertyDescriptor(owner === init && descriptor.enumerable ? 0 : 1, body) });
        var forward = function (source, key) {
          if (hasOwn(options, key)) return;
          var property = getOwnPropertyDescriptor(source, key);
          if (property) defineProperty(options, key, {
            configurable: property.configurable,
            enumerable: source === init && property.enumerable,
            get: function () { return init[key]; },
            set: property.writable || property.set ? function (value) { init[key] = value; } : undefined
          });
        };
        for (var source = init; source !== null && source !== Object.prototype; source = getPrototypeOf(source)) {
          var keys = ownKeys(source);
          for (var i = 0; i < keys.length; i++) forward(source, keys[i]);
        }
      }
      return fetch ? fetch(input, options) : new NativeRequest(input, options);
    };

    if (isCallable(nativeFetch)) {
      var Promise = getBuiltIn('Promise');
      var promiseReject = Promise.reject;
      $({ global: true, enumerable: true, dontCallGetSet: true, forced: true }, {
        fetch: function fetch(input /* , init */) {
          try {
            validateArgumentsLength(arguments.length, 1);
            var init = arguments[1];
            if (!isObject(init)) return apply(nativeFetch, this, arguments);
            return requestWithOptions(input, init, bind(nativeFetch, this));
          } catch (error) {
            return call(promiseReject, Promise, error);
          }
        }
      });
    }

    // `useNative` must also keep the constructors of the native prototypes
    if (isCallable(NativeRequest) && isForced('Request', true)) {
      var RequestConstructor = function Request(input /* , init */) {
        anInstance(this, RequestPrototype);
        validateArgumentsLength(arguments.length, 1);
        var init = arguments[1];
        var request = isObject(init) ? requestWithOptions(input, init)
          : init === undefined ? new NativeRequest(input) : new NativeRequest(input, init);
        return inheritIfRequired(request, this, RequestConstructor);
      };

      RequestPrototype.constructor = RequestConstructor;
      RequestConstructor.prototype = RequestPrototype;
      copyConstructorProperties(RequestConstructor, NativeRequest);

      $({ global: true, constructor: true, dontCallGetSet: true, forced: true }, {
        Request: RequestConstructor
      });
    }

    if (isCallable(NativeResponse) && isForced('Response', true)) {
      var responseHeaders = uncurryThisAccessor(ResponsePrototype, 'headers', 'get');
      var responseStatus = uncurryThisAccessor(ResponsePrototype, 'status', 'get');
      var responseStatusText = uncurryThisAccessor(ResponsePrototype, 'statusText', 'get');
      var ResponseConstructor = function Response(/* body, init */) {
        anInstance(this, ResponsePrototype);
        var body = arguments[0];
        var init = arguments[1];
        // Let the native constructor reject invalid dictionaries.
        if (classof(body) === URL_SEARCH_PARAMS && (init === undefined || init === null || isObject(init))) {
          // Let the native constructor convert and validate the dictionary before extracting the body.
          // Old Chromium sets the string type for an `undefined` body.
          var response = new NativeResponse(new ArrayBuffer(0), init);
          init = {
            headers: wrapHeaders(responseHeaders ? responseHeaders(response) : response.headers),
            status: responseStatus ? responseStatus(response) : response.status,
            statusText: responseStatusText ? responseStatusText(response) : response.statusText
          };
          body = serializeBody(body);
        }
        return inheritIfRequired(arguments.length ? new NativeResponse(body, init) : new NativeResponse(), this, ResponseConstructor);
      };

      ResponsePrototype.constructor = ResponseConstructor;
      ResponseConstructor.prototype = ResponsePrototype;
      copyConstructorProperties(ResponseConstructor, NativeResponse);

      $({ global: true, constructor: true, dontCallGetSet: true, forced: true }, {
        Response: ResponseConstructor
      });
    }
  }
};

var patchXMLHttpRequest = function () {
  var XMLHttpRequest = getBuiltIn('XMLHttpRequest');
  var XHRPrototype = XMLHttpRequest && XMLHttpRequest.prototype;
  var toLowerCase = uncurryThis(''.toLowerCase);

  if (XHRPrototype && isCallable(XHRPrototype.send)) {
    var nativeOpen = XHRPrototype.open;
    var nativeSetRequestHeader = XHRPrototype.setRequestHeader;
    var nativeSend = XHRPrototype.send;
    var enforceState = InternalStateModule.enforce;

    $({ target: 'XMLHttpRequest', proto: true, enumerable: true, forced: true }, {
      open: function open(method, url) {
        if (arguments.length < 2) return apply(nativeOpen, this, arguments);
        var state = enforceState(this);
        var previous;
        var xhr = {};
        var args = [method, url];
        // Keep strings intact for preinstalled wrappers. Only the method, URL and credentials can run user code.
        var index = typeof url == 'string' ? 0 : 1;
        for (var i = 2; i < arguments.length; i++) {
          var arg = arguments[i];
          push(args, arg);
          if ((i === 3 || i === 4) && arg !== undefined && arg !== null && typeof arg != 'string') index = i;
        }
        // Argument conversions can still access the previous request. Switch after the last conversion.
        var startRequest = function () {
          previous = state.xhr;
          state.xhr = xhr;
        };
        var convertMethod = function () {
          var string = $toString(method);
          xhr.method = toLowerCase(string);
          if (!index) startRequest();
          return string;
        };
        if (typeof method == 'string') convertMethod();
        else args[0] = { toString: convertMethod };
        if (index) {
          var value = args[index];
          args[index] = {
            toString: function () {
              var string = toUSVString(value);
              startRequest();
              return string;
            }
          };
        }
        // `open` can synchronously dispatch readystatechange, including author header changes.
        try {
          return apply(nativeOpen, this, args);
        } catch (error) {
          if (state.xhr === xhr) state.xhr = previous;
          throw error;
        }
      },
      setRequestHeader: function setRequestHeader(name, value) {
        if (arguments.length < 2) return apply(nativeSetRequestHeader, this, arguments);
        var header = name;
        // Convert the name once, at the native method's normal Web IDL conversion step.
        var result = call(nativeSetRequestHeader, this, typeof name == 'string' ? name : {
          toString: function () { return header = $toString(name); }
        }, value);
        if (toLowerCase(header) === 'content-type') {
          var state = enforceState(this);
          (state.xhr || (state.xhr = {})).contentType = true;
        }
        return result;
      },
      send: function send(/* body */) {
        var body = arguments[0];
        if (classof(body) === URL_SEARCH_PARAMS) {
          body = serializeBody(body);
          var xhr = enforceState(this).xhr || {};
          if (!xhr.contentType && xhr.method !== 'get' && xhr.method !== 'head') {
            call(nativeSetRequestHeader, this, 'Content-Type', FORM_CONTENT_TYPE);
            xhr.contentType = true;
          }
        }
        return call(nativeSend, this, body);
      }
    });
  }
};

var patchSendBeacon = function () {
  var Navigator = getBuiltIn('Navigator');
  var NavigatorPrototype = Navigator && Navigator.prototype;
  var Blob = getBuiltIn('Blob');
  if (NavigatorPrototype && isCallable(NavigatorPrototype.sendBeacon) && isCallable(Blob)) {
    var nativeSendBeacon = NavigatorPrototype.sendBeacon;
    var getUserAgent = uncurryThisAccessor(NavigatorPrototype, 'userAgent', 'get');
    $({ target: 'Navigator', proto: true, enumerable: true, forced: true }, {
      sendBeacon: function sendBeacon(url /* , data */) {
        // Validate the native receiver before observable argument conversions.
        if (getUserAgent) getUserAgent(this);
        validateArgumentsLength(arguments.length, 1);
        url = toUSVString(url);
        var data = arguments.length > 1 ? arguments[1] : null;
        if (classof(data) === URL_SEARCH_PARAMS) data = new Blob([serializeBody(data)], { type: FORM_CONTENT_TYPE });
        return call(nativeSendBeacon, this, url, data);
      }
    });
  }
};

// Adapt native BodyInit consumers to polyfilled URLSearchParams. The pure build uses an empty override.
// `NATIVE_INSTANCES` - every instance of the polyfill is a native object.
module.exports = function (NATIVE_INSTANCES) {
  patchFetch(NATIVE_INSTANCES);
  patchXMLHttpRequest();
  patchSendBeacon();
};
