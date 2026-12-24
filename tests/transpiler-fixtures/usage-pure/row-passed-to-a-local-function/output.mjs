import _joinMaybeArray from "@core-js/pure/actual/array/instance/join";
import _includes from "@core-js/pure/actual/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// A local function that writes the cell of a received row changes the list, so `includes` stays
// generic. A local function that only joins the row keeps the string cell, and `at` gets the
// string version.
function change(row) {
  row[0] = [7];
}
function show(row) {
  return _joinMaybeArray(row).call(row);
}
class Changed {
  rows = [['ab']];
  first() {
    var _ref;
    change(this.rows[0]);
    return _includes(_ref = this.rows[0][0]).call(_ref, 7);
  }
}
class Shown {
  rows = [['ab']];
  first() {
    var _ref2;
    use(show(this.rows[0]));
    return _atMaybeString(_ref2 = this.rows[0][0]).call(_ref2, 0);
  }
}
use(new Changed().first(), new Shown().first());