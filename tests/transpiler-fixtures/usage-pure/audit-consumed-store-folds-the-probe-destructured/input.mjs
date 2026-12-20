// Destructuring off a stored realm run preserves the terminal environment probe and throw check
// so the assigned variable records the actual environment value and rejects nullish hosts.
// Sequence effects in the stored base run once before the probe read.
let e = 0;
let held;
const { Map: Destructured } = (held = (e++, globalThis.self).window);
export { e };
export { held };
export { Destructured };
