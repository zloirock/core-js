import _keys from "@core-js/pure/actual/instance/keys";
// The parameter supplies the root at runtime. The keys lookup stays generic and the Array property is read
// from the parameter.
let hits = 0;
export function fromParameter(root) {
  var _ref;
  let paramBind, paramFrom;
  _ref = root.Object, {
    [(hits++, 'bind')]: paramBind
  } = _keys(_ref), {
    Array: {
      [(hits++, 'from')]: paramFrom
    }
  } = root;
  return [typeof paramBind, typeof paramFrom];
}