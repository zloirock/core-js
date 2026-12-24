import _includes from "@core-js/pure/actual/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// An outside function that receives the holder of a row can replace the cell of that row, so
// `includes` stays generic. When it receives only another property of the holder, the row stays
// private and `at` gets the string version.
class Shared {
  rows = [['ab']];
  first() {
    var _ref;
    const row = this.rows[0];
    const box = {
      id: 1
    };
    box.row = row;
    use(box);
    return _includes(_ref = this.rows[0][0]).call(_ref, 'a');
  }
}
class Private {
  rows = [['ab']];
  first() {
    var _ref2;
    const row = this.rows[0];
    const box = {
      id: 1
    };
    box.row = row;
    use(box.id);
    return _atMaybeString(_ref2 = this.rows[0][0]).call(_ref2, 0);
  }
}
use(new Shared().first(), new Private().first());