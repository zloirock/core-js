'use strict';
// Installed before the bundle in the frame and the standalone page. An uncaught error or an
// unhandled rejection, from the bundle loading or from the exercise, must reach the cell's verdict.
(function () {
  if (window.document && document.documentMode && document.documentMode < 11) return;
  // Captured before the bundle can replace them.
  var later = Function.prototype.bind.call(setTimeout, window);
  var immediate = typeof window.setImmediate === 'function' && Function.prototype.bind.call(window.setImmediate, window);
  // eslint-disable-next-line es/no-promise -- optional native rejection tracker, absent in IE11
  var NativePromise = window.Promise;
  var tracksRejections = NativePromise && typeof window.PromiseRejectionEvent === 'function';
  var marker;
  var notify;

  function record(failure) {
    if (window.e2eUncaughtError !== undefined) return;
    window.e2eUncaughtError = failure;
    if (window.e2eOnUncaughtError) window.e2eOnUncaughtError();
  }

  window.addEventListener('error', function (event) {
    record({ message: event.message + ' (' + event.filename + ':' + event.lineno + ')' });
  });

  window.addEventListener('unhandledrejection', function (event) {
    if (notify && event.promise === marker) {
      var done = notify;
      notify = null;
      marker = null;
      event.preventDefault();
      event.stopImmediatePropagation();
      done();
      return;
    }
    record({ rejection: event.reason });
  });

  // Calls back once the rejections the exercise left behind have been reported. WebKit can deliver
  // `unhandledrejection` after the timers of the same task, so a timer alone is no signal: with a
  // native tracker a rejected marker promise goes through that same tracker, behind the exercise's
  // own, and its event is what releases the verdict.
  window.e2eAfterRejections = function (callback) {
    // the exercise's microtasks must finish before the marker is created
    later(function () {
      if (tracksRejections) {
        notify = callback;
        marker = new NativePromise(function (resolve, reject) { reject(); });
        return;
      }
      // The Promise polyfill reports a rejection from a task of the engine's `setImmediate`, or of
      // the one it installed where there is none, so the callback queues behind it.
      var task = immediate || window.setImmediate;
      if (typeof task === 'function') task(callback);
      else later(callback, 0);
    }, 0);
  };
}());
