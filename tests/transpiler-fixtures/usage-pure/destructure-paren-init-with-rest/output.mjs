import _Promise from "@core-js/pure/actual/promise";
// Parenthesized constructor init with a rest element keeps the destructuring against `_Promise`.
const {
  resolve,
  ...rest
} = _Promise;
export { resolve, rest };