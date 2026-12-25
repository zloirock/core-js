'use strict';
var getBuiltIn = require('../internals/get-built-in');
var fails = require('../internals/fails');
var exportError = require('../internals/wrap-error-constructor-with-cause');

var AGGREGATE_ERROR = 'AggregateError';
var $AggregateError = getBuiltIn(AGGREGATE_ERROR);

var FORCED = !fails(function () {
  return $AggregateError([1]).errors[0] !== 1;
}) && fails(function () {
  return $AggregateError([1], AGGREGATE_ERROR, { cause: 7 }).cause !== 7;
});

// https://tc39.es/ecma262/#sec-aggregate-error
exportError(AGGREGATE_ERROR, function (init) {
  // Keep the wrapper frame in JavaScriptCore as in `es.error.cause`.
  return function AggregateError(errors, message) { return init(this, message, arguments, errors) || this; };
}, FORCED);
