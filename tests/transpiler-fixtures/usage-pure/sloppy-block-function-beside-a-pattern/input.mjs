// In this CommonJS file the block function shadows Array throughout remove.
// After extracting JSON.parse the deletion must still track the global Array,
// so a later call sees the missing method even with the polyfill available.
function remove(C) {
  if (true) { function Array() {} }
  const { parse } = JSON,
        run = function () { return delete C.from; };
  return [run, parse];
}
function read(items) {
  remove(Array)[0]();
  return Array.from(items);
}
module.exports = { remove, read };
