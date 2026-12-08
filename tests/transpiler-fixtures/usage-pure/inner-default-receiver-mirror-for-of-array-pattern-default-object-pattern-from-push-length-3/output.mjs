import _Array$from from "@core-js/pure/actual/array/from";
import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
// A missing loop element falls back to the mirrored `from` default stub; an explicit `Array`
// inside the literal iteration element stays native per the literal-wrapper contract.
const out = [];
for (const [{
  from
} = {
  from: _Array$from
}] of [[], [Array]]) (_pushMaybeArray(out) || 0).call(out, from([1]).length);
export { out };