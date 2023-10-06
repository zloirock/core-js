'use strict';
var $ = require('../internals/export');
var globalThis = require('../internals/global-this');
var ArrayBufferModule = require('../internals/array-buffer');

var $DataView = ArrayBufferModule.DataView;
var FORCED = globalThis.DataView !== $DataView;

// `DataView` constructor
// https://tc39.es/ecma262/#sec-dataview-constructor
$({ global: true, constructor: true, forced: FORCED }, {
  DataView: $DataView,
});

// The wrapper shares the native prototype. Set its constructor only when the export installed the wrapper.
if (FORCED && globalThis.DataView === $DataView) $DataView.prototype.constructor = $DataView;
