import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _JSON$parse from "@core-js/pure/actual/json/parse";
// The build must complete: a function declares a TS enum, and a `const` after it starts with a static
// pattern that pure rewrites. The names declared after the pattern still resolve: `list` is an array,
// so `at` takes the array helper.
function state() {
  enum State {
    Ready
  }
  return State.Ready;
}
const parse = _JSON$parse;
const list = [1, 2];
const first = _atMaybeArray(list).call(list, 0);
[state(), parse, first];