import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
import _includes from "@core-js/pure/actual/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// Counting in an object, printing it and taking its other field do not change the list it holds, so
// `at` gets the string version only. The second list gets a number array through its object, so
// `includes` keeps the versions for both types.
const names = ['ab', 'cd'];
const state = {
  names,
  calls: 0
};
const cells = ['ef', 'gh'];
const held = {
  cells,
  calls: 0
};
held.cells[0] = [7];
export function first() {
  state.calls++;
  const {
    calls
  } = state;
  console.log(state);
  const name = _findMaybeArray(names).call(names, it => it);
  return [calls, _atMaybeString(name).call(name, 0)];
}
export function second() {
  const cell = _findMaybeArray(cells).call(cells, it => it);
  return _includes(cell).call(cell, 7);
}