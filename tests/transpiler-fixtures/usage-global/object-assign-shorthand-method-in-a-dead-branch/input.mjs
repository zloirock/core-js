// The build must complete: `Object.assign` installs a shorthand method over an array method. In a
// branch the build never takes the write changes nothing: `slice` and `at` stay the array ones. A live
// write of the same shape replaces `concat` and leaves the type of its result open, so `includes`
// adds the array, string and iterator modules.
class C {
  list = [1, 2];
  first() { return this.list.slice(0).at(0); }
}
const c = new C();
if (false) Object.assign(c.list, { slice() { return 'x'; } });
class D {
  list = [1, 2];
  has() { return this.list.concat([]).includes(1); }
}
const d = new D();
Object.assign(d.list, { concat() { return 'x'; } });
[c.first(), d.has()];
