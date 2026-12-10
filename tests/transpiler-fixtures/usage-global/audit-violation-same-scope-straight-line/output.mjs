import "core-js/modules/es.string.at";
// Straight-line reassignment of `let x` from array to string overrides the reaching type,
// narrowing `x.at(0)` strictly to `es.string.at`.
let x = [1, 2, 3];
x = 'hello';
x.at(0);