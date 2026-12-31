import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.json.parse";
import "core-js/modules/es.string.iterator";
// The build must finish when extracting JSON.parse splits this declaration.
// The class captures its base before the field replaces Array, so the first
// call needs Array.from with the subclass as its receiver.
const replacement = class {};
export function read(items) {
  const {
      parse
    } = JSON,
    List = class extends Array {
      static installed = globalThis.Array = replacement;
    };
  return List.from(items, parse);
}