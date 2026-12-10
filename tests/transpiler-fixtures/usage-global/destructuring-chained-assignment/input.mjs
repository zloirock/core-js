// Both destructuring patterns in a chained assignment inject their distinct statics.
let a, b;
({ from: a } = { of: b } = Array);
