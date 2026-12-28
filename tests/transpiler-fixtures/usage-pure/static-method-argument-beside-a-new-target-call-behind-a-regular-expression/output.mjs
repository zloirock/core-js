import _Array$from from "@core-js/pure/actual/array/from";
// The constructor calls `read` through `new.target` only in the branch a regular expression never
// lets run, so the visible call stays the only caller of `read`. Its argument is `Array`: the read
// inside takes the `Array.from` helper directly.
class C {
  constructor() {
    if (/a/) this.ready = true;else new.target.read({
      from: () => [7]
    });
  }
  static read(source) {
    return _Array$from([1]);
  }
}
new C();
export const list = C.read(Array);