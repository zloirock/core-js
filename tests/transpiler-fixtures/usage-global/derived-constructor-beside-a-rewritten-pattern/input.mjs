// A class captures its base while a neighboring pattern extracts JSON.parse.
// The build must succeed and supply the inherited Array.from with the subclass
// as its receiver even after a later replacement of the global.
const { parse } = JSON,
  C = class extends Array {};
export function read(x) {
  return C.from(x);
}
export function patch(v) {
  globalThis.Array = v;
}
export { parse };
