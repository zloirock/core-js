import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// With && the write targets out, so Array.from returns an array and
// only Array.prototype.at is needed. With || the imports stay the same
// and miss String.prototype.at for the replacement method's result.
const out = {};
function configure(flag) {
  (flag && out).from = () => 'str';
}
configure(Array);
export const result = Array.from([7]).at(0);