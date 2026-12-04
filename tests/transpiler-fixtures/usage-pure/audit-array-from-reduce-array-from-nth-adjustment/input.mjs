// Both array operations use the pure Array.from as a receiver factory and callback. For this target reduce
// stays native and map uses the array instance helper.
const r = Array.from(x).reduce(Array.from, init);
const s = Array.from(x).map(Array.from);
