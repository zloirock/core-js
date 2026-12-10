import _Object$groupBy from "@core-js/pure/actual/object/group-by";
// `super.groupBy` resolves through a dominating reassignment (`reassigned = { Base: Object }`)
// to `_Object$groupBy`.
let reassigned = {
  Base: Array
};
reassigned = {
  Base: Object
};
class OverReaching extends reassigned.Base {
  static grouped() {
    return _Object$groupBy([1], x => x);
  }
}
export { OverReaching };