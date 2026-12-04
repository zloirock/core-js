// Filling an alias writes strings into the original array. Its elements can no longer select the array-only
// includes helper.
const origin = [[1], [2]];
const alias = origin;
alias.fill("x");
export const viaAliasedMutation = origin[0].includes(9);
