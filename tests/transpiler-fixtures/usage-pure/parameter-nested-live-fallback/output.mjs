import _at from "@core-js/pure/actual/instance/at";
// Select the supplied or default receiver before reading the method.
// An undefined slot calls the fallback, while null still throws.
export function read(box) {
  function use(_ref = {
    y: box.list
  }) {
    var _ref2;
    let at = _at((_ref2 = _ref.y) === void 0 ? fallback() : _ref2);
    return at;
  }
  return use();
}