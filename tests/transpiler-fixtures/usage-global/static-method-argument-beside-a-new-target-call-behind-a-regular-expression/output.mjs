import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// The constructor calls `read` through `new.target` only in the branch a regular expression never
// lets run, so the visible call stays the only caller of `read`. Its argument is `Array`: only the
// modules of `Array.from` are added.
class C {
  constructor() {
    if (/a/) this.ready = true;else new.target.read({
      from: () => [7]
    });
  }
  static read(source) {
    return source.from([1]);
  }
}
new C();
export const list = C.read(Array);