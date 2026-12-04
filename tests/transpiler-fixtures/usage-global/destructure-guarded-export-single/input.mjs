// The single exported pattern reads at, keys and other through getters after assigning its source to held.
// Usage-global keeps their order.
const log = [];
const source = {
  get Array() { log.push('Array'); return Array; },
  get Object() { log.push('Object'); return Object; },
  get other() { log.push('other'); return 7; },
};
let held;
export const { Array: { prototype: { at } }, Object: { keys }, other }
  = held = (log.push('source'), source);
