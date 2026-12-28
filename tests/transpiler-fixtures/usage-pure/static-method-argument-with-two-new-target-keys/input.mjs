// The constructor reads `name` and calls another static method through `new.target`; neither
// reaches `last`, so its one caller stays the visible call. It passes `true`: the key is `at`,
// and the array `at` helper is taken. The read of `name` takes the function `name` helper.
class C {
  constructor() {
    this.label = new.target.name;
    new.target.count();
  }
  static count() {}
  static last(c) {
    return [1][c ? 'at' : 'slice'](-1);
  }
}
export const r = [new C().label, C.last(true)];
