// A local function that writes the cell of a received row changes the list, so `includes` stays
// generic. A local function that only joins the row keeps the string cell, and `at` gets the
// string version.
function change(row) {
  row[0] = [7];
}
function show(row) {
  return row.join();
}
class Changed {
  rows = [['ab']];
  first() {
    change(this.rows[0]);
    return this.rows[0][0].includes(7);
  }
}
class Shown {
  rows = [['ab']];
  first() {
    use(show(this.rows[0]));
    return this.rows[0][0].at(0);
  }
}
use(new Changed().first(), new Shown().first());
