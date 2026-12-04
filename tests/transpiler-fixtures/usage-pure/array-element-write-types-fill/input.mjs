// Filling through the alias changes the element type of the original array.
const origin = [[1], [2]];
const alias = origin;
alias.fill("x");
