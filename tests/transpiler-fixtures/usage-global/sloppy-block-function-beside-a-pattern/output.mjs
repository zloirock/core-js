require("core-js/modules/es.object.to-string");
require("core-js/modules/es.promise.constructor");
require("core-js/modules/es.promise.catch");
require("core-js/modules/es.promise.finally");
require("core-js/modules/es.promise.resolve");
require("core-js/modules/es.array.iterator");
require("core-js/modules/es.array.from-async");
require("core-js/modules/es.array.from");
require("core-js/modules/es.array.of");
require("core-js/modules/es.json.parse");
require("core-js/modules/es.string.iterator");
// In this CommonJS file the block function shadows Array throughout remove.
// After extracting JSON.parse the deletion must still track the global Array,
// so a later call sees the missing method even with the polyfill available.
function remove(C) {
  if (true) {
    function Array() {}
  }
  const {
      parse
    } = JSON,
    run = function () {
      return delete C.from;
    };
  return [run, parse];
}
function read(items) {
  remove(Array)[0]();
  return Array.from(items);
}
module.exports = {
  remove,
  read
};