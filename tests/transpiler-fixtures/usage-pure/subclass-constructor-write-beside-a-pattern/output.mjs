import _Array$of from "@core-js/pure/actual/array/of";
import _JSON$parse from "@core-js/pure/actual/json/parse";
// The inherited Array.of runs before the constructor can replace it.
// Extracting JSON.parse must leave the first call covered on the subclass.
class Bag extends Array {
  constructor(...items) {
    super(...items);
    const parse = _JSON$parse;
    const installed = Bag.of = () => parse('31');
    this.installed = installed;
  }
}
export const result = _Array$of.call(Bag, 6)[0];