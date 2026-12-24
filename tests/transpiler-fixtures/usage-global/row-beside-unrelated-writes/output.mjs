import "core-js/modules/es.array.push";
import "core-js/modules/es.string.at";
// Storing a row in a local object, pushing to another list, reading another property and listing
// the keys do not change the row. Its cell stays a string, and `at` gets the string version.
class Table {
  rows = [['ab']];
  first() {
    const row = this.rows[0];
    const box = {
      id: 1
    };
    const seen = [];
    box.row = row;
    seen.push(1);
    use(box.id, Object.keys(box));
    return this.rows[0][0].at(0);
  }
}
use(new Table().first());