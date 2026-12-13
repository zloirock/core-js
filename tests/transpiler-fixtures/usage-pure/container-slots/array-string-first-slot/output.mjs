import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// A canonical string index selects the same array element as its numeric spelling.
const stringSpelling = function () {
  const at = _atMaybeArray([3, [4]]);
  return at;
}();
export { stringSpelling };