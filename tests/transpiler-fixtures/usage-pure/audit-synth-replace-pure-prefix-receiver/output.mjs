import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
// An observable member read in a sequence prefix is preserved when its receiver is replaced with
// a synthesized destructuring object. The local truthy selector still decides the Array arm and
// drops the untaken branch. `pure-read-prefix-stays-branch-local` keeps the prefix branch-local.
function withParamDefault({
  of
} = (_globalThis.marker, {
  of: _Array$of
})) {
  return of;
}
let cond = 1;
const from = _Array$from;
export { withParamDefault, from };