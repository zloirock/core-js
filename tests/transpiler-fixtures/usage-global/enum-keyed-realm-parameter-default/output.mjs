import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// The enum value names Array on the realm. Resolve the default before type
// stripping so the nested static read sees the same owner as a string key.
enum Keys {
  owner = 'Array'
}
export function read({
  from
} = globalThis[Keys.owner]) {
  return from;
}