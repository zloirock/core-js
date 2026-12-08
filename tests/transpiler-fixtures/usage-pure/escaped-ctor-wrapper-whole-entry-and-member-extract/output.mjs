import _Promise from "@core-js/pure/actual/promise";
import _Promise$allSettled from "@core-js/pure/actual/promise/all-settled";
// An escaped constructor (`hand(Promise)`) uses the whole `promise` entry in `list` and `box`.
// Destructuring `race` and `any` through literal wrappers stays native over that substituted
// constructor, while direct member read `box.P.allSettled` extracts its dedicated static helper.
hand(_Promise);
const list = [{
  P: _Promise
}];
const [{
  P: {
    race
  }
}] = list;
const box = {
  P: _Promise
};
const {
  P: {
    any
  }
} = box;
export const viaMember = _Promise$allSettled;
export { race, any };