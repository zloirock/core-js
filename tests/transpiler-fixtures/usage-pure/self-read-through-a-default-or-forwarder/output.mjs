import _at from "@core-js/pure/actual/instance/at";
import _padStartMaybeString from "@core-js/pure/actual/string/instance/pad-start";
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
  use(_at(first).call(first, 0));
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
  use(_padStartMaybeString(second).call(second, 2));
}