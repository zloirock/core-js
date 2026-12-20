import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// The enum names the realm constructor supplied to the immediate call.
// Resolve the static before stripping the enum.
enum Keys {
  owner = 'Array'
}
export const f = (({
  from
}) => from)(globalThis[Keys.owner]);