import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.function.name";
import "core-js/modules/es.string.iterator";
// The header reads the instance property, the native sibling and then the guarded static.
// A getter can change C before the last read.
let C = flag ? Array : user;
export function rebind() {
  C = other;
}
for (const {
  name: label,
  extra,
  from
} = C; ready();) use(label, extra, from);