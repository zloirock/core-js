import _Object$groupBy from "@core-js/pure/actual/object/group-by";
// `super.groupBy` resolves through a nested container member alias (`viaMember = outer.inner`)
// to `_Object$groupBy`.
const outer = {
  inner: {
    Base: Object
  }
};
const viaMember = outer.inner;
class OverMember extends viaMember.Base {
  static keyed() {
    return _Object$groupBy([2], x => x);
  }
}
export { OverMember };