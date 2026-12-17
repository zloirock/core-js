/* eslint-disable sonarjs/inconsistent-function-call -- detection */
'use strict';
var $ = require('../internals/export');
var uncurryThis = require('../internals/function-uncurry-this');
var anInstance = require('../internals/an-instance');
var inheritIfRequired = require('../internals/inherit-if-required');
var toIndex = require('../internals/to-index');
var fails = require('../internals/fails');

var NativeArrayBuffer = ArrayBuffer;
var NativeDataView = DataView;
var DataViewPrototype = NativeDataView.prototype;

var PROPER_UNDEFINED_HANDLING = !fails(function () {
  return new NativeDataView(new NativeArrayBuffer(1), undefined, undefined).byteLength !== 1;
});

var NEW_REQUIRED = fails(function () {
  NativeDataView(new NativeArrayBuffer(1));
});

// V8 ~ Chrome 50-53 follows ES2015: accepts a negative `byteLength` and rejects a non-integer `byteOffset`
var PROPER_ARGUMENTS_CONVERSION = fails(function () {
  // eslint-disable-next-line no-new -- required for testing
  new NativeDataView(new NativeArrayBuffer(1), 0, -1);
});

var INCORRECT_VIEW_ARGUMENTS = !PROPER_UNDEFINED_HANDLING || !NEW_REQUIRED || !PROPER_ARGUMENTS_CONVERSION;

// V8 < 5.4, IE, EdgeHTML, FF < 50 and Safari < 10.1 require arguments of getters and setters
var INCORRECT_METHODS = fails(function () {
  var testView = new NativeDataView(new NativeArrayBuffer(4));
  testView.setInt32();
  testView.getInt32();
});

var WRAP = INCORRECT_VIEW_ARGUMENTS || NativeDataView.length !== 1;

var $DataView = function DataView(buffer /* , byteOffset, byteLength */) {
  anInstance(this, DataViewPrototype);
  var argumentsLength = arguments.length;
  var byteOffset = argumentsLength > 1 ? arguments[1] : undefined;
  var byteLength = argumentsLength > 2 ? arguments[2] : undefined;
  if (INCORRECT_VIEW_ARGUMENTS) {
    // the buffer is validated before the conversion of arguments
    // eslint-disable-next-line no-new -- thrower
    new NativeDataView(buffer);
    byteOffset = toIndex(byteOffset);
    if (byteLength !== undefined) byteLength = toIndex(byteLength);
  }
  return inheritIfRequired(byteLength === undefined
    ? new NativeDataView(buffer, byteOffset)
    : new NativeDataView(buffer, byteOffset, byteLength), this, DataViewPrototype);
};

$DataView.prototype = DataViewPrototype;

if (WRAP) DataViewPrototype.constructor = $DataView;

$({ global: true, constructor: true, forced: WRAP }, {
  DataView: $DataView,
});

if (INCORRECT_METHODS) {
  var nativeMethods = {};
  var methods = {
    getInt8: function getInt8(index) { return nativeMethods.getInt8(this, index); },
    setInt8: function setInt8(index, value) { nativeMethods.setInt8(this, index, value); },
    getUint8: function getUint8(index) { return nativeMethods.getUint8(this, index); },
    setUint8: function setUint8(index, value) { nativeMethods.setUint8(this, index, value); },
    getInt16: function getInt16(index) { return nativeMethods.getInt16(this, index, arguments.length > 1 && arguments[1]); },
    setInt16: function setInt16(index, value) { nativeMethods.setInt16(this, index, value, arguments.length > 2 && arguments[2]); },
    getUint16: function getUint16(index) { return nativeMethods.getUint16(this, index, arguments.length > 1 && arguments[1]); },
    setUint16: function setUint16(index, value) { nativeMethods.setUint16(this, index, value, arguments.length > 2 && arguments[2]); },
    getInt32: function getInt32(index) { return nativeMethods.getInt32(this, index, arguments.length > 1 && arguments[1]); },
    setInt32: function setInt32(index, value) { nativeMethods.setInt32(this, index, value, arguments.length > 2 && arguments[2]); },
    getUint32: function getUint32(index) { return nativeMethods.getUint32(this, index, arguments.length > 1 && arguments[1]); },
    setUint32: function setUint32(index, value) { nativeMethods.setUint32(this, index, value, arguments.length > 2 && arguments[2]); },
    getFloat32: function getFloat32(index) { return nativeMethods.getFloat32(this, index, arguments.length > 1 && arguments[1]); },
    setFloat32: function setFloat32(index, value) { nativeMethods.setFloat32(this, index, value, arguments.length > 2 && arguments[2]); },
    getFloat64: function getFloat64(index) { return nativeMethods.getFloat64(this, index, arguments.length > 1 && arguments[1]); },
    setFloat64: function setFloat64(index, value) { nativeMethods.setFloat64(this, index, value, arguments.length > 2 && arguments[2]); },
  };
  Object.keys(methods).forEach(function (name) {
    nativeMethods[name] = uncurryThis(DataViewPrototype[name]);
  });

  // `DataView.prototype` getters and setters
  // https://tc39.es/ecma262/#sec-properties-of-the-dataview-prototype-object
  $({ target: 'DataView', proto: true, unsafe: true, forced: true }, methods);
}
