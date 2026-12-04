import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
import _Map from "@core-js/pure/actual/map";
import _Object$getOwnPropertyNames from "@core-js/pure/actual/object/get-own-property-names";
// Both blocks share the var binding. Its first read sees Object before the later reassignment and member
// write.
const out = [];
{
  var shared = {
    w: Object
  };
  const viaVarWrittenElsewhere = _Object$getOwnPropertyNames;
  _pushMaybeArray(out).call(out, viaVarWrittenElsewhere);
}
{
  var shared = {
    w: Array
  };
  shared.w = _Map;
}
export { out };