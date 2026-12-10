// A destructure consumer owns the realm value held by its lifted store; distinct constructors
// per row keep declared, assigned, and prefix-only forms independently observable.
let held, count = 0, Assigned;
const { Map: Declared } = (held = (count++, globalThis.self).window);
const declaredStore = held;
({ Set: Assigned } = (held = (count++, globalThis.self).window));
const assignedStore = held;
const { WeakSet: PrefixOnly } = (held = (count++, globalThis.self).window, globalThis);
export { Declared, Assigned, PrefixOnly, declaredStore, assignedStore, held, count };
