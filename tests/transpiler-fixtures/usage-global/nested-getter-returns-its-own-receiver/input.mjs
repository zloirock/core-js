// The getter reads its own receiver below an outer data property.
// Keep this bound to the inner literal.
const { outer: { slot: { at } } } = { outer: { at: 42, get slot() { return this; } } };
use(at);
