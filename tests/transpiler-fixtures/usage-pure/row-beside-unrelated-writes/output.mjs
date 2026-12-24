import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// Storing a row in a local object, pushing to another list, reading another property and listing
// the keys do not change the row. Its cell stays a string, and `at` gets the string version.
class Table {
  rows = [['ab']];
  first() {
    var _ref;
    const row = this.rows[0];
    const box = {
      id: 1
    };
    const seen = [];
    box.row = row;
    _pushMaybeArray(seen).call(seen, 1);
    use(box.id, Object.keys(box));
    return _atMaybeString(_ref = this.rows[0][0]).call(_ref, 0);
  }
}
use(new Table().first());