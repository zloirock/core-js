// Adding a number to an unwritten local selects the NaN property of the container.
// The Map behind that property needs its groupBy method in a fresh realm.
let key;
const owners = { NaN: Map, undefined2: Object };
export const group = owners[key + 2].groupBy([7], Boolean).get(true);
