// Nested positional destructure through an inline spread keeps Array type for `.flatMap` and `.at`.
const [[viaNestedRead]] = [...[[[1]]]];
viaNestedRead.flatMap(x => x);
viaNestedRead.at(0);
export { viaNestedRead };
