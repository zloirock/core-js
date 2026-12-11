// Assignment destructuring off a stored realm run preserves the terminal environment probe and
// throw check so the stored target records the actual environment value and rejects nullish hosts.
// Sequence effects in the stored base run once before the probe read.
let e = 0;
let held;
let Assigned;
({ Map: Assigned } = (held = (e++, globalThis.self).window));
export { e };
export { held };
export { Assigned };
