import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
import _Object$values from "@core-js/pure/actual/object/values";
function f() {}
const out = [];
{
  const source = {
    w: Object
  };
  const handedWrapper = [source];
  f(handedWrapper);
  const viaHandedWrapper = _Object$values;
  _pushMaybeArray(out).call(out, viaHandedWrapper);
}
export { out };