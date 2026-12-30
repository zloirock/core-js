import "core-js/modules/es.string.repeat";
import "core-js/modules/es.string.pad-start";
import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// The same variable can reach the called function through its parameter default or a
// forwarding call. Neither result has a known type. Keep both instance fallbacks.
export function load(flag) {
  function read({
    value
  } = first) {
    return value;
  }
  var {
    value: first
  } = flag ? read() : read();
  use(first.at(0));
}
export function print(flag) {
  function pick({
    item
  }) {
    return item;
  }
  function step() {
    return pick(second);
  }
  var {
    item: second
  } = flag ? step() : step();
  use(second.padStart(2));
}