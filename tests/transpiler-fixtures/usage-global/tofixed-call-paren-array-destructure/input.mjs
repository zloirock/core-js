// Parenthesized numeric array literal destructuring narrows `a` to number, so `a.at(0)` injects no array/string polyfill.
const [a] = ([1, 2, 3]);
a.toFixed(2);
a.at(0);
