// A mutual `import A = B.X; import B = A.Y` cycle must bail on re-entry while resolving the
// annotation namespace instead of recursing unboundedly. `r.at(0)` proves the bail falls back
// to generic `_at`, alongside `r.flat()`.
// @ts-expect-error a cyclic type tsc refuses is the shape under test
import A = B.X;
// @ts-expect-error a cyclic import alias tsc refuses is the shape under test
import B = A.Y;
declare const r: A.Items;
r.flat();
r.at(0);
