import "core-js/modules/es.object.assign";
import "core-js/modules/es.array.includes";
// `Object.assign` installs a shorthand method on a prototype. It is a write of that slot like
// a function-valued property: the unrelated array field keeps its array `includes`.
class Base {}
Object.assign(Base.prototype, {
  includes(x) {
    return false;
  }
});
class C {
  list = [1, 2, 3];
  has() {
    return this.list.includes(1);
  }
}
new C().has();