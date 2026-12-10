import _Array$from from "@core-js/pure/actual/array/from";
// `super.from` resolves through a const container alias (`viaAlias = arrayNs`) to `_Array$from`.
const arrayNs = {
  Base: Array
};
const viaAlias = arrayNs;
class OverAlias extends viaAlias.Base {
  static make() {
    return _Array$from.call(this, [1]);
  }
}
export { OverAlias };