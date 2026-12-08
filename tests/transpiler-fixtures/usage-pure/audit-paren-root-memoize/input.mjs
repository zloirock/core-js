// Parenthesized roots in static and optional member calls peel their parens and
// memoize `getArr()` and `_ref.b` once each.
(Array).from([1, 2, 3]);
(getArr())?.b.at(0);
