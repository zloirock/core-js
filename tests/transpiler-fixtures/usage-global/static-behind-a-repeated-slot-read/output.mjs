import "core-js/modules/es.object.group-by";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.global-this";
import "core-js/modules/es.math.fround";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A call can read the same slot of the same object more than once on the way to one value, each time with
// other keys left to read, so the second read is no repeat of the first. Behind it stand built-in objects:
// `usage-global` loads the static methods called on them, and `usage-pure`, with no proof of the one value
// the reads give, leaves the calls as they are.
function read({
  v
}) {
  return v;
}
class Box {
  static v = {
    a: {
      get b() {
        return Box.next.c;
      }
    },
    c: Math
  };
  static get next() {
    return read(Box);
  }
}
use(Box.next.a.b.fround(x));
for (let i = 0; i < 3; i++) {
  var box = i ? read(box) : {
    v: {
      v: {
        global: globalThis
      }
    }
  };
}
use(box.global.Object.groupBy(items, key));