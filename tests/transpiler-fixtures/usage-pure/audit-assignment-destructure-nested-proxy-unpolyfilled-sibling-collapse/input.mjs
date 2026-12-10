// Assignment-destructure off a nested proxy-global member with one polyfilled key (`of`) and a
// retained sibling (`other`): `of` extracts `_Array$of` and the residual assignment collapses
// `globalThis.self.Array` to `_self.Array`.
let of, other;
({ of, other } = globalThis.self.Array);
of(1, 2);
console.log(other);
