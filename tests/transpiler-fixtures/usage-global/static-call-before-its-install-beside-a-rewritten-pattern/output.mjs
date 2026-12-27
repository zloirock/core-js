import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.json.parse";
import "core-js/modules/es.string.iterator";
// A static is called and then installed in the same function, and the call sits in a
// declaration it shares with a static pattern. Nothing is rewritten in this mode: the call adds
// the `Array.from` module with its iteration dependencies, the install adds nothing.
export function install(shim, list) {
  const {
      parse
    } = JSON,
    made = Array.from(list);
  Array.from = shim;
  return [parse, made];
}