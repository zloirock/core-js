// 3-deep nested destructuring assignment via `self` hop (`globalThis.self.X.Y`): keeps the
// assignment pattern and replaces the RHS with a mirrored `{ self: { Array: ..., Object: ... } }`.
let from, fromEntries;
({ self: { Array: { from }, Object: { fromEntries } } } = globalThis);
