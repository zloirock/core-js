// `super.groupBy` resolves through a dominating reassignment (`reassigned = { Base: Object }`)
// to `_Object$groupBy`.
let reassigned = { Base: Array };
reassigned = { Base: Object };
class OverReaching extends reassigned.Base {
  static grouped() { return super.groupBy([1], x => x); }
}
export { OverReaching };
