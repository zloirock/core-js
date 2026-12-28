import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.concat";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.array.slice";
import "core-js/modules/es.array.species";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.includes";
// The build must complete: `Object.assign` installs a shorthand method over an array method. In a
// branch the build never takes the write changes nothing: `slice` and `at` stay the array ones. A live
// write of the same shape replaces `concat` and leaves the type of its result open, so `includes`
// adds the array, string and iterator modules.
class C {
  list = [1, 2];
  first() {
    return this.list.slice(0).at(0);
  }
}
const c = new C();
if (false) Object.assign(c.list, {
  slice() {
    return 'x';
  }
});
class D {
  list = [1, 2];
  has() {
    return this.list.concat([]).includes(1);
  }
}
const d = new D();
Object.assign(d.list, {
  concat() {
    return 'x';
  }
});
[c.first(), d.has()];