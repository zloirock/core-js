// The base is read through `window`, which another function can replace, so its node is rewritten before the class body.
// The build must succeed and supply Map.groupBy for the base captured ahead of the replacement below the class.
const { parse } = JSON,
  C = class extends window.Map {
    static read(x) {
      return C.groupBy(x, y => y);
    }
  };
globalThis.Map = class {};
export function patch(v) {
  globalThis.window = v;
}
export function read(x) {
  return parse(C.read(x).size);
}
