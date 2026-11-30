'use strict';
// A cell's frame: its bundle alone in a realm of its own, run there and the result handed to the
// driver in the parent page (`qunit.js`). The run is bounded here, the way the artifact page bounds it,
// so a run that never settles is reported as one rather than as a frame that went silent.
(function () {
  var CELL = window.E2E_CELL;
  var sent = false;

  function send(checks, reason) {
    if (sent) return;
    sent = true;
    window.parent.e2eFrameDone(CELL.label, CELL.expected, window.e2eCompatibilityMode(), checks, reason);
  }

  if (window.e2eCompatibilityMode() !== undefined) {
    send(null, 'IE compatibility mode');
    return;
  }
  window.e2eSetTimeout(function () {
    if (sent) return;
    cancel();
    send(null, 'run() did not settle within ' + CELL.timeout + 'ms');
  }, CELL.timeout);
  var cancel = window.e2eRun(function (checks) {
    send(checks, null);
  }, function (err) {
    send(null, 'run() threw - ' + window.e2eReason(err));
  }, { forQUnit: true });
}());
