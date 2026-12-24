import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.concat";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.array.slice";
import "core-js/modules/es.array.species";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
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
const first = new Store(shared.slice()).read();
first[0][0] = [7];
use(shared[0][0].includes(7));
const own = [['ab']];
const second = new Store(own.concat()).read();
second[0] = ['cd'];
use(own[0][0].at(0));