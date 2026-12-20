'use strict';
// `IsCallable` abstract operation
// https://tc39.es/ecma262/#sec-iscallable
// Check for `all` without creating the HTMLAllCollection on page load.
module.exports = typeof document == 'object' && document !== null && 'all' in document ? function (argument) {
  // `document.all` from any document loosely equals null. Keep the strict checks
  // apart so minifiers do not fold them into `argument != null`.
  // https://tc39.es/ecma262/#sec-IsHTMLDDA-internal-slot
  // eslint-disable-next-line no-eq-null -- required for [[IsHTMLDDA]]
  return typeof argument == 'function' || argument !== undefined && argument == null && argument !== null;
} : function (argument) {
  return typeof argument == 'function';
};
