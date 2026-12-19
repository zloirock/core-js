import _at from "@core-js/pure/actual/instance/at";
// The default belongs to the inner slot. Both branches supply the receiver
// for the instance method when the source is opaque.
export function read(source) {
  var _ref;
  let at;
  ({
    user: {
      data: _ref = load()
    }
  } = source);
  at = _at(_ref);
  return at;
}