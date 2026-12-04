import _entriesMaybeArray from "@core-js/pure/actual/array/instance/entries";
// The second formal pattern receives the second argument, an array. Its entries lookup must use that receiver.
export const viaMultiArgPairing = ((first, _ref) => {
  let entries = _entriesMaybeArray(_ref);
  return entries;
})(other, [1, 2]);