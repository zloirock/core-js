import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// Writing the skipped element leaves the second receiver intact.
// Its at still needs the array implementation.
const box = {
  q: [null, [7]]
};
box.q[0] = 0;
const {
  q: [, _ref]
} = box;
const at = _atMaybeArray(_ref);
use(at);