// One call hands `pick` the global object and the other an object whose `Array` member is an
// array. The static read takes the `Array.from` helper only when the constructor it finds is
// `Array`, and the other read takes the instance helper of `flat`.
function pick(value) {
  return value === globalThis ? value.Array.from([2])[0] : value.Array.flat()[0];
}
export const pair = [pick(globalThis), pick({ Array: [[1]] })];
