'use strict';
// Installed before the bundle in the frame and the standalone page. An uncaught error from either
// bundle evaluation or the exercise must reach the cell's verdict.
(function () {
  if (window.document && document.documentMode && document.documentMode < 11) return;
  var call = Function.prototype.call.bind(Function.prototype.call);
  var delay = setTimeout;
  // Capture the native constructor before the bundle can replace it. Its rejection event is
  // delivered by the same tracker as an unhandled rejection from the exercise.
  // eslint-disable-next-line es/no-promise -- optional native rejection tracker, absent in IE11
  var NativePromise = window.Promise;
  var tracksRejections = NativePromise && typeof window.PromiseRejectionEvent === 'function';
  var immediate = typeof window.setImmediate === 'function' && window.setImmediate;
  // Schedule nested thenable calls with the host facilities captured before the bundle.
  var queue = window.queueMicrotask || immediate || delay;
  var nativeThen = NativePromise && NativePromise.prototype.then;
  var ready = !window.queueMicrotask && nativeThen && new NativePromise(function (resolve) { resolve(); });
  // eslint-disable-next-line es/no-symbol -- isolate SpeciesConstructor from a bundle-replaced Promise
  var species = typeof Symbol === 'function' && Symbol.species;
  if (ready) {
    var readyConstructor = species && species in NativePromise ? Object.create(null) : NativePromise;
    Object.defineProperty(ready, 'constructor', { value: readyConstructor });
  }
  window.e2eQueueJob = function (job) {
    if (ready) call(nativeThen, ready, job);
    else call(queue, window, job);
  };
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

  window.e2eAfterRejections = function (callback) {
    // The exercise's microtasks must finish before creating the marker.
    call(delay, window, function () {
      if (tracksRejections) {
        notify = callback;
        marker = new NativePromise(function (resolve, reject) { reject(); });
        return;
      }
      // The Promise polyfill can share its task queue with an installed setImmediate.
      // Prefer the native scheduler where the browser already provided one.
      var task = immediate || window.setImmediate;
      if (typeof task === 'function') call(task, window, callback);
      else call(delay, window, callback, 0);
    }, 0);
  };
}());
