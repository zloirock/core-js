// A nested static rest keeps its source and excludes the claimed key (`of` avoids ArrayPattern's `from` mask).
// Extra array elements run before the binding; the assignment yields the original array.
const events = [];
let held, of, rest;
const result = ([{ Array: { of, ...rest } }] = [held = (events.push('source'), globalThis), events.push(typeof of)]);
export { events, held, of, rest, result };
