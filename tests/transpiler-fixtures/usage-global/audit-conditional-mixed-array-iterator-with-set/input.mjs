// Destructuring `{ from: arrFrom }` from `cond ? Array : Set` injects `es.array.from`
// alongside the `Set` constructor family (`Set` has no static `from`).
const { from: arrFrom } = cond ? Array : Set;
arrFrom([2]);
