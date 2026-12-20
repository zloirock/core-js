// Function declarations are hoisted: `function Array() {}` shadows global `Array` even before
// its declaration site, so `Array.from([1])` above it skips polyfilling.
Array.from([1]);
function Array() {}
