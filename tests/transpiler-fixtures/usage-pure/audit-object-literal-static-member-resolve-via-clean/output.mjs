import _Iterator from "@core-js/pure/actual/iterator";
import _Promise from "@core-js/pure/actual/promise";
// Clean and computed-overridden literal containers keep full entries for native static reads.
const clean = {
  S: _Iterator
};
const {
  S: {
    from
  }
} = clean;
export const viaClean = from([3, 4]);
const withComputed = {
  N: Array,
  ["N"]: _Promise
};
const {
  N: {
    allSettled
  }
} = withComputed;
export const viaComputed = allSettled([]);