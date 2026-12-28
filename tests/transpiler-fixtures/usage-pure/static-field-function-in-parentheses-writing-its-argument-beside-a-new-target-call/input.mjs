// The constructor calls `helper` through `new.target`, which cannot reach the static field
// `patch`. Its function stands in parentheses and writes `from` on its argument, and the only call
// hands it `Array`. The read below runs after that write and keeps the replaced method.
class C {
  constructor() {
    new.target.helper();
  }
  static helper() {}
  static patch = (target => {
    target.from = () => [9];
  });
}
new C();
C.patch(Array);
export const list = Array.from([1]);
