'use strict';
// karma-qunit reports results only from testEnd. QUnit emits error for failures outside tests.
(function (QUnit) {
  // eslint-disable-next-line no-underscore-dangle -- Karma's browser API
  var karma = window.__karma__;
  var complete = karma.complete;
  var result = karma.result;
  var failures = [];
  var total;

  // Karma buffers up to 50 results while polling. Send failures before a disconnect
  // can lose the batch. The library runner needs the exact log to match IE11 diagnostics.
  function announce(entry) {
    karma.info(window.E2E_FRAMES ? { coreJsResult: entry } : { log: entry.description + ' FAILED', type: 'error' });
  }

  karma.result = function (entry) {
    if (!entry.success && !entry.skipped) announce(entry);
    return result.apply(this, arguments);
  };

  QUnit.begin(function (details) {
    total = details.totalTests;
  });

  QUnit.on('error', function (reason) {
    var log = [QUnit.dump.parse(reason)];
    try {
      var stack = reason && reason.stack;
      if (typeof stack === 'string' && stack) log.push(stack);
    } catch (error) { /* A rejection reason can throw on property access. */ }
    var entry = { description: 'Global failure', suite: [], success: false, time: 0, log: log };
    failures.push(entry);
    announce(entry);
  });

  // Flush only when the adapter finishes. A fatal load error completes Karma in the parent
  // window directly, and sending a result afterwards would start a new run.
  karma.complete = function () {
    if (failures.length) {
      karma.info({ total: total + failures.length });
      for (var i = 0; i < failures.length; i++) {
        result.call(karma, failures[i]);
      }
      failures.length = 0;
    }
    return complete.apply(this, arguments);
  };
})(window.QUnit);
