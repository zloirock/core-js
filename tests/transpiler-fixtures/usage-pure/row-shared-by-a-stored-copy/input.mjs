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
