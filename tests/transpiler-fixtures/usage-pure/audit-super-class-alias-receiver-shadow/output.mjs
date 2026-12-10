import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
// A super-class alias (`var memberAlias = recvA.Array` / `var { Array: destructureAlias } = recvB`)
// resolves its receiver in the alias's own declaration scope, unaffected by an inner `var` shadow.
// `memberSuper` sees `userLibrary` and leaves `super.from` native; `destructureSuper` sees
// `globalThis` and folds `super.of` to `_Array$of`.
var recvA = userLibrary;
var memberAlias = recvA.Array;
function memberSuper() {
  var recvA = _globalThis;
  return class extends memberAlias {
    static build() {
      return super.from([1]);
    }
  };
}
var recvB = _globalThis;
var {
  Array: destructureAlias
} = recvB;
function destructureSuper() {
  var recvB = userLibrary;
  return class extends destructureAlias {
    static build() {
      return _Array$of.call(this, 1);
    }
  };
}
export { memberSuper, destructureSuper };