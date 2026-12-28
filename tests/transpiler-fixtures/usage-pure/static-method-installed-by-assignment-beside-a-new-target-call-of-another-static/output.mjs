import _Array$from from "@core-js/pure/actual/array/from";
// The constructor calls `helper` through `new.target`, and `read` is installed on the class by an
// assignment. Construction reaches `helper` alone. A function installed this way may have callers the
// file does not show, so the read inside takes the `Array.from` helper only when its argument is
// `Array`.
class C {
  constructor() {
    new.target.helper();
  }
  static helper() {}
}
C.read = function (source) {
  return (source === Array ? _Array$from : source.from.bind(source))([1]);
};
new C();
export const list = C.read(Array);