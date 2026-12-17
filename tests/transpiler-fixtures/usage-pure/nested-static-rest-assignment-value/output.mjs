import _Array$of from "@core-js/pure/actual/array/of";
import _Number$isInteger from "@core-js/pure/actual/number/is-integer";
import _Object$entries from "@core-js/pure/actual/object/entries";
var _ref, _ref2, _ref3;
// Bind the static before copying the rest. The assignment still yields
// its receiver, including when the outer pattern is an array.
let entries, rest, isInteger, others, of, tail, z;
const source = {
  w: Object,
  extra: 1
};
const held = (source, {} = source, entries = _Object$entries, {
  w: {},
  ...rest
} = source, source);
const target = {
  n: Number,
  more: 2
};
const same = (target, {} = target, isInteger = _Number$isInteger, {
  n: {},
  ...others
} = target, target) === target;
const count = ([_ref, _ref2] = _ref3 = [{
  s: Array,
  e: 1
}, 2], {} = _ref, of = _Array$of, {
  s: {},
  ...tail
} = _ref, z = _ref2, _ref3).length;
use(held === source, same, count, entries({}), isInteger(1), of(2), rest, others, tail, z);