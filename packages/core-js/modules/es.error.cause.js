'use strict';
var IS_PURE = require('../internals/is-pure');
var exportError = require('../internals/wrap-error-constructor-with-cause');

// eslint-disable-next-line es/no-error-cause -- feature detection
var FORCED = IS_PURE || new Error('e', { cause: 7 }).cause !== 7;

// https://tc39.es/ecma262/#sec-nativeerror
// Keep the wrapper frame in JavaScriptCore by avoiding tail calls with `|| this`.
exportError('Error', function (init) {
  return function Error(message) { return init(this, message, arguments) || this; };
}, FORCED);
exportError('EvalError', function (init) {
  return function EvalError(message) { return init(this, message, arguments) || this; };
}, FORCED);
exportError('RangeError', function (init) {
  return function RangeError(message) { return init(this, message, arguments) || this; };
}, FORCED);
exportError('ReferenceError', function (init) {
  return function ReferenceError(message) { return init(this, message, arguments) || this; };
}, FORCED);
exportError('SyntaxError', function (init) {
  return function SyntaxError(message) { return init(this, message, arguments) || this; };
}, FORCED);
exportError('TypeError', function (init) {
  return function TypeError(message) { return init(this, message, arguments) || this; };
}, FORCED);
exportError('URIError', function (init) {
  return function URIError(message) { return init(this, message, arguments) || this; };
}, FORCED);
exportError('CompileError', function (init) {
  return function CompileError(message) { return init(this, message, arguments) || this; };
}, FORCED, true);
exportError('LinkError', function (init) {
  return function LinkError(message) { return init(this, message, arguments) || this; };
}, FORCED, true);
exportError('RuntimeError', function (init) {
  return function RuntimeError(message) { return init(this, message, arguments) || this; };
}, FORCED, true);
