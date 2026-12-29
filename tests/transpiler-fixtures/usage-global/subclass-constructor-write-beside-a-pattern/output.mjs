import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.json.parse";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The inherited Array.of runs before the constructor can replace it.
// Extracting JSON.parse must leave the first call covered on the subclass.
class Bag extends Array {
  constructor(...items) {
    super(...items);
    const {
        parse
      } = JSON,
      installed = Bag.of = () => parse('31');
    this.installed = installed;
  }
}
export const result = Bag.of(6)[0];