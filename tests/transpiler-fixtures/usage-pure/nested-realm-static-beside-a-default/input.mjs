// A second pass must not add a constructor import for a static
// already supplied by its own entry.
let at, all;
({ box: { data: { at } = [], Promise: { all } } } = { box: globalThis });
use(at, all);
