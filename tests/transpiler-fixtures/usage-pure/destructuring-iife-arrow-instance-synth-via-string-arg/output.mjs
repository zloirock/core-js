import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// The IIFE receives a string and binds its at method to the aliased parameter property.
export const viaStringArg = (_ref => {
  let atStr = _atMaybeString(_ref);
  return atStr;
})("abc");