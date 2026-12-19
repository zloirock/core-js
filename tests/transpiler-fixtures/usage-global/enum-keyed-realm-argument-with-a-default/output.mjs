import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// Resolve the enum key at the call site. The parameter default does
// not provide the static requested from the supplied realm constructor.
enum Keys {
  owner = 'Array'
}
export const f = (({
  from
}: {
  from?: typeof Array.from;
} = {}) => from)(globalThis[Keys.owner]);