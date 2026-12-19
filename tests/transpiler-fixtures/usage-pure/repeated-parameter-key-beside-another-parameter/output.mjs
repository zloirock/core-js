import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
// A second parameter keeps the pattern in the head. A later directive
// cannot remove the static needed by the first read of the shared slot.
function read({
  from: first,
  // core-js-disable-next-line
  from: second,
  of
} = {
  from: _Array$from,
  of: _Array$of
}, label) {
  return [label, first, second, of];
}