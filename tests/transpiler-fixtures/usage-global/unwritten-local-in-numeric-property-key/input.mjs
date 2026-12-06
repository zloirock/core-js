// Adding a number to an unwritten local selects the NaN property of the container.
// The call needs Map.groupBy on targets missing that static.
let key;
const owners = { NaN: Map, undefined2: Object };
export const group = owners[key + 2].groupBy([7], Boolean).get(true);
