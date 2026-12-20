'use strict';
// karma-qunit reports results only from testEnd. QUnit emits error for failures outside tests.
// https://github.com/karma-runner/karma-qunit/issues/203
(function (QUnit) {
  // eslint-disable-next-line no-underscore-dangle -- Karma's browser API
  var karma = window.__karma__;
  var complete = karma.complete;
  var failures = [];
  var total;

  QUnit.begin(function (details) {
    total = details.totalTests;
  });

  QUnit.on('error', function (reason) {
    var log = [QUnit.dump.parse(reason)];
    try {
      var stack = reason && reason.stack;
      if (typeof stack === 'string' && stack) log.push(stack);
    } catch (error) { /* A rejection reason can throw on property access. */ }
    failures.push(log);
  });

  // Flush only when the adapter finishes. A fatal load error completes Karma in the parent
  // window directly, and sending a result afterwards would start a new run.
  karma.complete = function () {
    if (failures.length) {
      karma.info({ total: total + failures.length });
      for (var i = 0; i < failures.length; i++) {
        karma.result({ description: 'Global failure', suite: [], success: false, time: 0, log: failures[i] });
      }
      failures.length = 0;
    }
    return complete.apply(this, arguments);
  };
})(window.QUnit);
