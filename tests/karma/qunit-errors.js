'use strict';
(function (QUnit) {
  // eslint-disable-next-line no-underscore-dangle -- Karma's browser API
  var karma = window.__karma__;
  var fatal = karma.error;
  var result = karma.result;
  var total = 0;

  QUnit.begin(function (details) {
    total = details.totalTests;
  });

  // karma-qunit passes errors outside tests here, and that ends the run. Start the run before the
  // error: a later start would replace the failed result with a clean one.
  // https://github.com/karma-runner/karma-qunit/issues/217
  karma.error = function () {
    karma.info({ total: total });
    return fatal.apply(this, arguments);
  };

  // Karma buffers up to 50 results while polling. Send failures before a disconnect
  // can lose the batch. The library runner needs the exact log to match IE11 diagnostics.
  karma.result = function (entry) {
    if (!entry.success && !entry.skipped) {
      karma.info(window.E2E_FRAMES ? { coreJsResult: entry } : { log: entry.description + ' FAILED', type: 'error' });
    }
    return result.apply(this, arguments);
  };
})(window.QUnit);
