import _Array$from from "@core-js/pure/actual/array/from";
import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
// The header reads the instance property, the native sibling and then the guarded static.
// A getter can change C before the last read.
let C = flag ? Array : user;
export function rebind() {
  C = other;
}
for (const _ref = C, label = _nameMaybeFunction(_ref), {
    extra
  } = _ref, from = _ref === Array ? _Array$from : _ref.from; ready();) use(label, extra, from);