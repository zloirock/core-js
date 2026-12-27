import "core-js/modules/es.array.at";
import "core-js/modules/es.json.parse";
// A function declares a TS enum, and a `const` after it starts with a static pattern. The names declared
// after the pattern resolve as usual: `list` is an array, so the array `at` loads alone.
function state() {
  enum State {
    Ready
  }
  return State.Ready;
}
const {
    parse
  } = JSON,
  list = [1, 2],
  first = list.at(0);
[state(), parse, first];