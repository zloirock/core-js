import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.array.push";
import "core-js/modules/es.string.iterator";
// A container literal is discarded whole, so an accessor read in a sibling slot keeps its effect.
// Distinct statics (`from` vs `of`) make both the sibling-accessor row and plain-slot row observable.
const log = [];
const {
  w: {
    from: besideSibling
  }
} = {
  w: Array,
  s: {
    get g() {
      log.push('sibling');
      return 1;
    }
  }.g
};
// NEGATIVE: a plain data slot answers without running anything, so nothing is replayed for it.
const {
  w: {
    of: plainSlot
  }
} = {
  w: {
    w: Array
  }.w
};
export { besideSibling, plainSlot, log };