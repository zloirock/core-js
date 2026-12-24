import _concatMaybeArray from "@core-js/pure/actual/array/instance/concat";
import _sliceMaybeArray from "@core-js/pure/actual/array/instance/slice";
import _includes from "@core-js/pure/actual/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref, _ref2;
// `slice` and `concat` copy the list but share its rows. A cell written through a stored copy is
// seen in the source list, so `includes` stays generic. Replacing a whole row of the copy
// leaves the source row alone, and `at` gets the string version.
class Store {
  constructor(rows) {
    this.rows = rows;
  }
  read() {
    return this.rows;
  }
}
const shared = [['ab']];
const first = new Store(_sliceMaybeArray(shared).call(shared)).read();
first[0][0] = [7];
use(_includes(_ref = shared[0][0]).call(_ref, 7));
const own = [['ab']];
const second = new Store(_concatMaybeArray(own).call(own)).read();
second[0] = ['cd'];
use(_atMaybeString(_ref2 = own[0][0]).call(_ref2, 0));