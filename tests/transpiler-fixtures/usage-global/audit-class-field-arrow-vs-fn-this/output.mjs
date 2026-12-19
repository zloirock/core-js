import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.function.name";
import "core-js/modules/es.string.at";
import "core-js/modules/es.weak-map.constructor";
import "core-js/modules/es.weak-map.get-or-insert";
import "core-js/modules/es.weak-map.get-or-insert-computed";
import "core-js/modules/web.dom-collections.iterator";
// The arrow updates `#value` to a string (`es.array.at` + `es.string.at`), whereas the unbranded
// regular function write throws and leaves `Dynamic`'s `#value` narrowed strictly to `es.array.includes`.
class Lexical {
  #value = [3];
  write() {
    (() => {
      this.#value = "xyz";
    })();
  }
  first() {
    return this.#value.at(0);
  }
}
class Dynamic {
  #value = [4];
  write() {
    (function () {
      this.#value = "other";
    }).call({});
  }
  has() {
    return this.#value.includes(4);
  }
}
const local = new Lexical();
const other = new Dynamic();
const before = local.first();
local.write();
let error;
try {
  other.write();
} catch (caught) {
  error = caught.name;
}
export const values = [before, local.first(), other.has(), error];