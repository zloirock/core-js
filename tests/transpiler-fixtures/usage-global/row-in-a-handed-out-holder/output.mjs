import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// An outside function that receives the holder of a row can replace the cell of that row, so
// `includes` stays generic. When it receives only another property of the holder, the row stays
// private and `at` gets the string version.
class Shared {
  rows = [['ab']];
  first() {
    const row = this.rows[0];
    const box = {
      id: 1
    };
    box.row = row;
    use(box);
    return this.rows[0][0].includes('a');
  }
}
class Private {
  rows = [['ab']];
  first() {
    const row = this.rows[0];
    const box = {
      id: 1
    };
    box.row = row;
    use(box.id);
    return this.rows[0][0].at(0);
  }
}
use(new Shared().first(), new Private().first());