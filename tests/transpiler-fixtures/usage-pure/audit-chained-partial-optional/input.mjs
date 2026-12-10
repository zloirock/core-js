// Partial optional chain `a.b?.c.at(-1)`: the leading non-optional `a.b` stays unguarded while
// `?.` guards the trailing `.c.at(-1)` rewrite.
a.b?.c.at(-1);
