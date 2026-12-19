// With targets set to null and project Browserslist lookup disabled, Babel 8's host targets keep Array.from
// native.
// A host without targets imports the pure static.
Array.from(x);
