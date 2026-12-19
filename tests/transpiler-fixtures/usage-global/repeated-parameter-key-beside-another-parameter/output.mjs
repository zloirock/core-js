import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
// A second parameter keeps the pattern in the head. A later directive
// cannot remove the static needed by the first read of the shared slot.
function read({
  from: first,
  // core-js-disable-next-line
  from: second,
  of
} = Array, label) {
  return [label, first, second, of];
}