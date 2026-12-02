'use strict';
// What the artifact page and the browser leg answer the same way - loaded ahead of the program on
// the artifact page, in the driver's page and in every cell's frame, and read through `window`, so a
// missing file is a name error at the call rather than a silent `undefined`. They are one instrument
// and carry the same guards, which is what these four are: a guard written twice drifts once.
(function () {
  // IE compatibility modes serve a different set of natives from IE11, including
  // modes without ES5 reflection. Publish the diagnostic before using those natives.
  window.e2eCompatibilityMode = function () {
    var mode = window.document && document.documentMode;
    return mode === undefined || mode === 11 ? undefined : mode;
  };
  if (window.e2eCompatibilityMode() !== undefined) return;

  var nextTurn = typeof setTimeout === 'function' && setTimeout;
  var isArray = Array.isArray;
  var prototypeOf = Object.getPrototypeOf;
  var ownNames = Object.getOwnPropertyNames;
  // eslint-disable-next-line es/no-reflect -- use one key enumeration when the engine supports Proxy
  var allKeys = typeof Reflect === 'object' && Reflect.ownKeys;
  // eslint-disable-next-line es/no-object-getownpropertysymbols -- optional on engines with native symbol keys
  var ownSymbols = Object.getOwnPropertySymbols;
  var ownDescriptor = Object.getOwnPropertyDescriptor;
  var call = Function.prototype.call.bind(Function.prototype.call);
  var hasOwn = Object.prototype.hasOwnProperty;
  var objectText = Object.prototype.toString;
  // eslint-disable-next-line es/no-symbol -- avoid reading custom tags before falling back to the ES5 brand
  var toStringTag = typeof Symbol === 'function' && Symbol.toStringTag;
  var dateTime = Date.prototype.getTime;
  var dateIso = Date.prototype.toISOString;
  var numberIsNaN = isNaN;
  var functionText = Function.prototype.toString;
  var regexpExec = RegExp.prototype.exec;
  var functionNamePattern = /^\s*function\s+([^\s(]+)/;
  var NativeError = Error;
  var NativeTypeError = TypeError;
  var NativeString = String;
  var errorPrototype = NativeError.prototype;
  // eslint-disable-next-line es/no-error-iserror -- optional native brand check
  var errorBrand = NativeError.isError;
  var nativeErrorSource = call(functionText, NativeError);
  var regexpSource = ownDescriptor(RegExp.prototype, 'source');
  var hasRegexpGetters = !!(regexpSource && regexpSource.get);
  var regexpFlags = [];
  var flagLetters = ['d', 'g', 'i', 'm', 's', 'u', 'v', 'y'];
  var flagNames = ['hasIndices', 'global', 'ignoreCase', 'multiline', 'dotAll', 'unicode', 'unicodeSets', 'sticky'];
  for (var f = 0; f < flagNames.length; f++) regexpFlags[f] = ownDescriptor(RegExp.prototype, flagNames[f]);
  var create = Object.create;
  var define = Object.defineProperty;
  var unreadable = {};
  window.e2eSetTimeout = function (job, delay) {
    return call(nextTurn, window, job, delay);
  };
  function errorField(err, key) {
    try {
      var value = err && err[key];
      if (value) return NativeString(value);
    } catch (error) { /* try the next source of diagnostic text */ }
    return '';
  }

  // A rejection may carry an arbitrary object, including throwing getters.
  window.e2eReason = function (err) {
    var message = errorField(err, 'message');
    if (message) return message;
    try {
      var text = NativeString(err);
      if (text && text !== '[object Object]') return text;
    } catch (error) { /* try the name */ }
    return errorField(err, 'name') || 'failed without a message';
  };

  function arrayIndex(key) {
    return '' + (key >>> 0) === key && key !== '4294967295';
  }

  // Both the standalone page and QUnit show the location recorded by the checker.
  window.e2eCheckResult = function (check) {
    var result = { result: check.pass, actual: check.actual, expected: check.expected, message: check.label };
    var difference = check.difference;
    if (difference && isArray(difference.pair)) {
      result.actual = difference.missing === 'actual' ? '<missing>' : difference.pair[0];
      result.expected = difference.missing === 'expected' ? '<missing>' : difference.pair[1];
      if (difference.path) result.message += ' at ' + difference.path;
      if (difference.missing) result.message += ' (missing on ' + difference.missing + ')';
    }
    return result;
  };

  window.e2eLabelProblem = function (checks, expected) {
    var i = 0;
    while (i < checks.length && i < expected.length && checks[i].label === expected[i]) i++;
    if (i < expected.length) {
      var actual = i < checks.length ? '"' + checks[i].label + '"' : 'no check';
      return 'check #' + (i + 1) + ' expected "' + expected[i] + '" from the raw exercise, got ' + actual;
    }
    if (i < checks.length) return 'unexpected check "' + checks[i].label + '" at #' + (i + 1);
    return null;
  };

  function diagnosticKeys(value) {
    if (allKeys) return allKeys(value);
    var keys = ownNames(value);
    if (ownSymbols) {
      var symbols = ownSymbols(value);
      for (var i = 0; i < symbols.length; i++) keys[keys.length] = symbols[i];
    }
    return keys;
  }

  // QUnit infers DOM and builtin types from property names. Give it data fields
  // in a separate namespace, including array slots, so a field cannot select a formatter.
  function reportKey(copy, key) {
    if (typeof key !== 'symbol') return '.' + key;
    var label = '[' + NativeString(key) + ']';
    while (ownDescriptor(copy, label)) label += '#';
    return label;
  }

  // QUnit normally displays Date and RegExp by value. Read their native slots
  // without consulting an instance's toString, flags, or Symbol.toStringTag.
  function reportBuiltin(copy, value) {
    try {
      var time = call(dateTime, value);
      copy['[[Date]]'] = numberIsNaN(time) ? 'Invalid Date' : call(dateIso, value);
      return;
    } catch (error) { /* not a Date */ }
    if (!hasRegexpGetters) return; // Older engines store the fields on the instance.
    try {
      var source = call(regexpSource.get, value);
      var flags = '';
      for (var i = 0; i < regexpFlags.length; i++) {
        var flag = regexpFlags[i];
        if (flag && flag.get && call(flag.get, value)) flags += flagLetters[i];
      }
      copy['[[RegExp]]'] = '/' + source + '/' + flags;
    } catch (error) { /* not a RegExp */ }
  }

  function diagnosticDescriptor(value, key) {
    try {
      return ownDescriptor(value, key);
    } catch (error) { return undefined; } // A proxy can hide one field and expose another.
  }

  function dataDescriptor(descriptor) {
    return descriptor && call(hasOwn, descriptor, 'value');
  }

  // Error names usually live on an inherited prototype, including across the frame boundary.
  function inheritedErrorName(prototype) {
    var name;
    var seen = [];
    for (var ancestor = prototype; ancestor !== null; ancestor = prototypeOf(ancestor)) {
      for (var i = 0; i < seen.length; i++) if (seen[i] === ancestor) return undefined;
      seen[seen.length] = ancestor;
      if (!name) name = diagnosticDescriptor(ancestor, 'name');
      var ctor = diagnosticDescriptor(ancestor, 'constructor');
      if (ancestor === errorPrototype || dataDescriptor(ctor) && typeof ctor.value === 'function'
        && call(functionText, ctor.value) === nativeErrorSource) return name || { value: 'Error' };
    }
    return undefined;
  }

  function hasErrorFields(value, prototype) {
    if (errorBrand) return errorBrand(value);
    try {
      // A tag lookup can run a Proxy getter. Where toString supports it, keep
      // the known error fields of rootless objects by descriptor alone.
      return toStringTag ? prototype === null : call(objectText, value) === '[object Error]';
    } catch (error) { return false; }
  }

  function snapshotDiagnostic(value, copies, forQUnit) {
    var callable = typeof value === 'function';
    if (!value || typeof value !== 'object' && !(forQUnit && callable)) return value;
    for (var i = 0; i < copies.length; i += 2) if (copies[i] === value) return copies[i + 1];
    var slot = copies.length + 1;
    var fallback = forQUnit ? '<uninspectable>' : value;
    copies[slot - 1] = value;
    copies[slot] = fallback;
    try {
      if (callable) {
        var fn = create(null);
        var fnName = diagnosticDescriptor(value, 'name');
        // IE11 can expose the declaration name only in the native source text.
        var declaration = !fnName && call(regexpExec, functionNamePattern, call(functionText, value));
        fn['[[Function]]'] = dataDescriptor(fnName) && typeof fnName.value === 'string' ? fnName.value : declaration ? declaration[1] : '';
        var fnLength = diagnosticDescriptor(value, 'length');
        if (dataDescriptor(fnLength) && typeof fnLength.value === 'number') fn['.length'] = fnLength.value;
        copies[slot] = fn;
        return fn;
      }
      var array = isArray(value);
      var prototype = prototypeOf(value);
      var instance = !array && prototype && prototypeOf(prototype) !== null;
      if (instance && !forQUnit) return value;
      var keys = diagnosticKeys(value);
      // Complete reflection before making the copy visible to another reference.
      var length = 0;
      var lengthReadable = !array;
      if (array) {
        try {
          length = value.length;
          lengthReadable = true;
        } catch (error) { /* fall back to the own descriptor captured below */ }
      }
      var descriptors = [];
      var ownName;
      var ownLength;
      var hasSymbol = false;
      var maxIndex = -1;
      for (var k = 0; k < keys.length; k++) {
        var name = keys[k];
        var descriptor;
        try {
          descriptor = ownDescriptor(value, name);
        } catch (error) {
          descriptor = unreadable;
        }
        descriptors[k] = descriptor;
        if (name === 'name') ownName = descriptor;
        else if (name === 'length') ownLength = descriptor;
        if (typeof name === 'symbol') {
          if (descriptor === unreadable || descriptor && descriptor.enumerable) hasSymbol = true;
        } else if (descriptor && array && arrayIndex(name) && +name > maxIndex) maxIndex = +name;
      }
      if (!lengthReadable && ownLength && ownLength !== unreadable && dataDescriptor(ownLength)) {
        length = ownLength.value;
        lengthReadable = true;
      }
      var asArray = !forQUnit && array && lengthReadable && (length >>> 0) === length && !hasSymbol && maxIndex < length;
      var copy = asArray ? [] : create(forQUnit || array ? null : prototype);
      copies[slot] = copy;
      var errorType;
      if (forQUnit && !array) {
        reportBuiltin(copy, value);
        errorType = inheritedErrorName(prototype);
        if (errorType && !ownName) {
          copy['.name'] = dataDescriptor(errorType) ? snapshotDiagnostic(errorType.value, copies, true) : '<accessor>';
        }
      }
      if (array) {
        if (forQUnit) {
          copy['[[Array]]'] = true;
          copy['.length'] = lengthReadable ? snapshotDiagnostic(length, copies, true) : '<uninspectable>';
        } else copy.length = lengthReadable ? length : '<uninspectable>';
      }
      var isError = !!(errorType || instance);
      var checkBrand = forQUnit && !array && !isError;
      for (var n = 0; n < keys.length; n++) {
        var key = keys[n];
        var field = descriptors[n];
        if (field === unreadable) {
          if (!(array && key === 'length')) {
            define(copy, forQUnit ? reportKey(copy, key) : key, { enumerable: true, value: '<uninspectable>' });
          }
          continue;
        }
        var index = array && typeof key === 'string' && arrayIndex(key);
        var errorFieldName = key === 'message' || key === 'name' || key === 'cause' || key === 'errors';
        if (checkBrand && errorFieldName && field && !field.enumerable) {
          isError = hasErrorFields(value, prototype);
          checkBrand = false;
        }
        // ES5 puts the pattern and flags on the instance as own data properties.
        var regexpField = forQUnit && !array && !hasRegexpGetters
          && (key === 'source' || key === 'global' || key === 'ignoreCase' || key === 'multiline');
        var builtinField = isError && errorFieldName || regexpField;
        if (field && (field.enumerable || index || builtinField)) {
          var observed = dataDescriptor(field) ? snapshotDiagnostic(field.value, copies, forQUnit) : '<accessor>';
          define(copy, forQUnit ? reportKey(copy, key) : key, { enumerable: forQUnit || field.enumerable, value: observed });
        }
      }
      if (!forQUnit) for (var j = 0; j < keys.length; j++) {
        var symbol = keys[j];
        if (typeof symbol === 'symbol' && (descriptors[j] === unreadable || descriptors[j] && descriptors[j].enumerable)) {
          define(copy, reportKey(copy, symbol), { enumerable: true, value: copy[symbol] });
        }
      }
      return copy;
    } catch (error) {
      copies[slot] = fallback;
      return fallback;
    }
  }

  // `then` is the one replaceable method these programs may call, and the rejection handler goes to
  // that same `then` rather than a later `.catch`, which a substituted implementation could drop.
  window.e2eRun = function (onChecks, onError, options) {
    var forQUnit = options && options.forQUnit;
    var settled = false;
    var reported = false;
    var jobs = 0;

    function cancel() {
      settled = true;
      window.e2eOnUncaughtError = null;
    }

    function fail(err) {
      if (settled) return;
      cancel();
      onError(err);
    }

    // An independent rejection takes precedence over the error reported by the exercise.
    function deferFailure(err) {
      window.e2eAfterRejections(function () {
        if (!settled && !uncaughtError()) fail(err);
      });
    }

    function uncaughtError() {
      var failure = window.e2eUncaughtError;
      if (failure === undefined) return false;
      fail(new NativeError(failure.message || 'unhandled rejection - ' + window.e2eReason(failure.rejection)));
      return true;
    }

    function handOver(res) {
      if (reported || settled || uncaughtError()) return;
      reported = true;
      try {
        var checks = res && res.checks;
        if (!isArray(checks)) throw new NativeTypeError('run() did not return a checks array');
        var rows = [];
        for (var i = 0; i < checks.length; i++) {
          var check = checks[i];
          var label = check && check.label;
          var pass = check && check.pass;
          if (typeof label !== 'string' || typeof pass !== 'boolean') {
            throw new NativeTypeError('run() returned a malformed check at index ' + i);
          }
          rows[i] = { label: label, pass: pass, actual: check.actual, expected: check.expected };
          if (!pass) {
            var difference = check.difference;
            var pair = difference && difference.pair;
            var copies = [];
            if (isArray(pair)) {
              var differenceRecord = { path: difference.path, missing: difference.missing, pair: null };
              differenceRecord.pair = [snapshotDiagnostic(pair[0], copies, forQUnit), snapshotDiagnostic(pair[1], copies, forQUnit)];
              rows[i].difference = differenceRecord;
            } else if (forQUnit) {
              rows[i].actual = snapshotDiagnostic(rows[i].actual, copies, true);
              rows[i].expected = snapshotDiagnostic(rows[i].expected, copies, true);
            }
          }
        }
        window.e2eAfterRejections(function () {
          if (settled || uncaughtError()) return;
          cancel();
          try {
            onChecks(rows);
          } catch (err) { onError(err); }
        });
      } catch (err) { deferFailure(err); }
    }

    // A thenable's first notification wins. Separate uncaught errors can still fail the frame.
    function reject(err) {
      if (reported || settled) return;
      reported = true;
      deferFailure(err);
    }

    // Each thenable can notify once, including while the value it supplied is still pending.
    function resolve(value, nested) {
      if (settled || reported) return;
      var then = value && (typeof value === 'object' || typeof value === 'function') && value.then;
      if (typeof then !== 'function') {
        handOver(value);
        return;
      }
      function subscribe() {
        if (settled || reported) return;
        var called = false;
        try {
          call(then, value, function (next) {
            if (called) return;
            called = true;
            try {
              resolve(next, true);
            } catch (err) { reject(err); }
          }, function (err) {
            if (called) return;
            called = true;
            reject(err);
          });
        } catch (err) {
          if (!called) reject(err);
        }
      }
      if (!nested) subscribe();
      // A chain of fresh thenables can also starve the page and frame timers.
      else if (nextTurn && ++jobs % 128 === 0) window.e2eSetTimeout(function () { window.e2eQueueJob(subscribe); }, 0);
      else window.e2eQueueJob(subscribe);
    }

    window.e2eOnUncaughtError = uncaughtError;
    try {
      if (!uncaughtError()) {
        if (typeof E2E === 'undefined' || !E2E || typeof E2E.run !== 'function') throw new NativeError('the bundle did not expose E2E.run');
        resolve(E2E.run());
      }
    } catch (err) { reject(err); }
    return cancel;
  };
}());
