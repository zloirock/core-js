import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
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
  const name = names.find(it => it);
  return [calls, name.at(0)];
}
export function second() {
  const cell = cells.find(it => it);
  return cell.includes(7);
}