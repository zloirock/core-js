import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.global-this";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Replacing the global binding must not turn a write on the saved realm into
// a conditional expression. Keep the Map slot writable on the original object.
const realm = globalThis;
export function replace(value) {
  globalThis = value;
}
export function install(fallback) {
  realm.Map ??= fallback;
}