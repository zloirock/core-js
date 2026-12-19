import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.fill";
import "core-js/modules/es.array.find-last";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.array.sort";
import "core-js/modules/es.array.to-reversed";
import "core-js/modules/es.array.to-sorted";
import "core-js/modules/es.array.with";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// A nested pattern whose init the source computes - a call, a `new`, a member off a user object -
// extracts through the root read once. Distinct polyfilled methods keep every route observable.
const {
  data: {
    at: viaCall
  }
} = mk();
const {
  data: {
    includes: viaNew
  }
} = new Box();
const {
  data: {
    findLast: viaMember
  }
} = holder.inner;
const {
  data: {
    toSorted: viaSlotDefault
  } = fallback
} = mk();
const {
  data: {
    with: viaLeafDefault = null
  }
} = mk();
const {
    data: {
      toReversed: besideSibling
    }
  } = mk(),
  tail = 1;
export const {
  data: {
    fill: exported
  }
} = mk();
export { viaCall, viaNew, viaMember, viaSlotDefault, viaLeafDefault, besideSibling, tail };