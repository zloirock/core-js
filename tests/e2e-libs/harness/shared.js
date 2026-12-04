'use strict';
// What the artifact page and the browser leg answer the same way - loaded ahead of the program on
// the artifact page, in the driver's page and in every cell's frame, and read through `window`, so a
// missing file is a name error at the call rather than a silent `undefined`.
(function () {
  // IE compatibility modes serve a different set of natives from IE11, some without ES5
  // reflection. Publish the diagnostic before using any of those natives.
  window.e2eCompatibilityMode = function () {
    var mode = window.document && document.documentMode;
    return mode === undefined || mode === 11 ? undefined : mode;
  };
  if (window.e2eCompatibilityMode() !== undefined) return;

  // Captured before the bundle loads: a verdict may not be computed with what the bundle can replace.
  var later = Function.prototype.bind.call(setTimeout, window);
  var isArray = Array.isArray;
  var stringify = JSON.stringify;
  var NativeError = Error;
  var NativeString = String;

  window.e2eSetTimeout = later;

  // A rejection may carry anything, a throwing getter included.
  window.e2eReason = function (err) {
    try {
      return NativeString(err && err.message || err) || 'failed without a message';
    } catch (error) {
      return 'failed without a message';
    }
  };

  // text rather than the value itself: the frame that owns the value is gone once its verdict is in
  function render(value) {
    try {
      // JSON spells NaN, the infinities and null alike, and has no spelling for undefined
      if (typeof value === 'number' || value === undefined) return NativeString(value);
      var text = stringify(value);
      return text === undefined ? NativeString(value) : text;
    } catch (error) {
      return '<unrenderable>';
    }
  }

  // Both the standalone page and QUnit show where the checker's comparison stopped.
  window.e2eCheckResult = function (check) {
    return { result: check.pass, actual: check.actual, expected: check.expected, message: check.label + (check.path ? ' at ' + check.path : '') };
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

  function rowsOf(result) {
    var checks = result && result.checks;
    if (!isArray(checks)) throw new NativeError('run() did not return a checks array');
    var rows = [];
    for (var i = 0; i < checks.length; i++) {
      var check = checks[i];
      if (!check || typeof check.label !== 'string' || typeof check.pass !== 'boolean') {
        throw new NativeError('run() returned a malformed check at index ' + i);
      }
      rows[i] = { label: check.label, pass: check.pass };
      if (!check.pass) {
        // a row made by hand has only the two sides
        var difference = check.difference || check;
        rows[i].path = difference.path || '';
        rows[i].actual = difference.missing === 'actual' ? '<missing>' : render(difference.actual);
        rows[i].expected = difference.missing === 'expected' ? '<missing>' : render(difference.expected);
      }
    }
    return rows;
  }

  // Runs the exercise and reports once: the rows, or what stopped it. Either waits for the
  // rejections the exercise left behind, and an error nothing awaited outranks both. `then` is the
  // one replaceable method called here, and the rejection handler goes to that same call rather than
  // to a later `.catch`, which a substituted implementation could drop.
  window.e2eRun = function (onChecks, onError) {
    var settled = false;

    function cancel() {
      settled = true;
      window.e2eOnUncaughtError = null;
    }

    function uncaught() {
      var failure = window.e2eUncaughtError;
      if (settled || failure === undefined) return false;
      cancel();
      onError(new NativeError(failure.message || 'unhandled rejection - ' + window.e2eReason(failure.rejection)));
      return true;
    }

    function report(deliver, value) {
      window.e2eAfterRejections(function () {
        if (settled || uncaught()) return;
        cancel();
        deliver(value);
      });
    }

    function fail(err) {
      report(onError, err);
    }

    function handOver(result) {
      var rows;
      try {
        rows = rowsOf(result);
      } catch (err) {
        fail(err);
        return;
      }
      report(onChecks, rows);
    }

    window.e2eOnUncaughtError = uncaught;
    try {
      if (!uncaught()) {
        if (typeof E2E === 'undefined' || !E2E || typeof E2E.run !== 'function') throw new NativeError('the bundle did not expose E2E.run');
        var result = E2E.run();
        if (result && typeof result.then === 'function') result.then(handOver, fail);
        else handOver(result);
      }
    } catch (err) {
      fail(err);
    }
    return cancel;
  };
}());
