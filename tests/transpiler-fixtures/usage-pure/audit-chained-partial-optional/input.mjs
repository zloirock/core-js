// Partial optional chain `a.b?.c.at(-1)`: the leading non-optional `a.b` stays
// unguarded (throws when `a` is nullish), while `?.c` guards downstream rewrites.
a.b?.c.at(-1);
