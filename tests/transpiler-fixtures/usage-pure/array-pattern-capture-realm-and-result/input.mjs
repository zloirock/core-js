// Array-pattern destructuring over a realm element keeps the captured realm value,
// computed-key evaluation order, and assignment expression result.
const log = [];
const [{ Map: { groupBy, name }, [log.push(typeof groupBy)]: other }] = [globalThis];
const target = {};
const source = ([{ Promise: { race: target.race } }] = [globalThis]);
export { groupBy, name, other, source, target, log };
