// The build must complete: a function declares a TS enum, and a `const` after it starts with a static
// pattern that pure rewrites. The names declared after the pattern still resolve: `list` is an array,
// so `at` takes the array helper.
function state() { enum State { Ready } return State.Ready; }
const { parse } = JSON, list = [1, 2], first = list.at(0);
[state(), parse, first];
