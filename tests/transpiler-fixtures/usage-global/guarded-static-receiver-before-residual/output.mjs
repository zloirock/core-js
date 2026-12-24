import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.function.name";
import "core-js/modules/es.string.iterator";
// Capture the original receiver before reading name. Its getter can change C.
// The static guard and the native extra slot must use that same receiver.
let C = flag ? Array : user;
export function rebind() {
  C = other;
}
const {
  name: label,
  from,
  extra
} = C;
use(label, from, extra);