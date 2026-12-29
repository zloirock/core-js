var _Array$from = require("@core-js/pure/actual/array/from");
var _globalThis = require("@core-js/pure/actual/global-this");
var _JSON$parse = require("@core-js/pure/actual/json/parse");
var _Array$fromWritten;
// In this CommonJS file the block function shadows Array throughout remove.
// After extracting JSON.parse the deletion must still track the global Array,
// so a later call sees the missing method even with the polyfill available.
function remove(C) {
  if (true) {
    function Array() {}
  }
  const parse = _JSON$parse;
  const run = function () {
    return delete C.from && (C !== _globalThis.Array || (_Array$fromWritten = true));
  };
  return [run, parse];
}
function read(items) {
  remove(Array)[0]();
  return (!_Array$fromWritten ? {
    from: _Array$from.bind(Array)
  } : Array).from(items);
}
module.exports = {
  remove,
  read
};