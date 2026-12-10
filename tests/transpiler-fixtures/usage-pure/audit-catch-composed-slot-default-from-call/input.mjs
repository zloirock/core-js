// Composed destructuring with a default directly off a call receiver `mk()`: the hop spells
// `mk()` once inside `_at(mk())`, and the outer default check + `_nameMaybeFunction` compose
// cleanly around it.
const { at: { name: fromCall } = {} } = mk();
export { fromCall };
