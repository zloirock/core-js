import _Array$from from "@core-js/pure/actual/array/from";
import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
// An explicitly undefined keyed loop slot uses the mirrored `from` default stub; a defined `Array`
// property inside the literal iteration element stays native per the literal-wrapper contract.
const out = [];
for (const {
  k: {
    from
  } = {
    from: _Array$from
  }
} of [{
  k: undefined
}, {
  k: Array
}]) (_pushMaybeArray(out) || 0).call(out, from([1]).length);
export { out };