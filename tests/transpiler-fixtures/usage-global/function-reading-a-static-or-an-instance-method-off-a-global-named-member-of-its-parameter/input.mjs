// One call hands `pick` the global object and the other an object whose `Array` member is an
// array. A member named like a global does not settle what it holds: the modules of `flat` are
// added beside those of `Array.from`.
function pick(value) {
  return value === globalThis ? value.Array.from([2])[0] : value.Array.flat()[0];
}
export const pair = [pick(globalThis), pick({ Array: [[1]] })];
