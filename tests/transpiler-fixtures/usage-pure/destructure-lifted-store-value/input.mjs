// A destructuring store observes the terminal environment probe in its assigned value and retains
// the throw probe when off-environment, just like a store in a discarded source prefix.
let held, count = 0, Assigned;
const { Map: Declared } = (held = (count++, globalThis.self).window);
const declaredStore = held;
({ Map: Assigned } = (held = (count++, globalThis.self).window));
const assignedStore = held;
const { Map: PrefixOnly } = (held = (count++, globalThis.self).window, globalThis);
export { Declared, Assigned, PrefixOnly, declaredStore, assignedStore, held, count };
