import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from-async";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.json.parse";
import "core-js/modules/es.string.iterator";
// The build must finish and respect a deletion in the moved class. The local
// enum hides the global name, so pure must check the receiver against the
// realm's Array. Global installs Array.from before the deletion.
export function remove(C: any) {
  enum Array {
    A
  }
  const {
      parse
    } = JSON,
    Removal = class {
      static removed = delete C.from;
    };
  return Removal;
}
export function read(items: any) {
  remove(Array);
  return Array.from(items);
}