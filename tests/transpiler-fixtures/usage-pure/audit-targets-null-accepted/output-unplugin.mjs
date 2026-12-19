import _Array$from from "@core-js/pure/actual/array/from";

// With targets set to null and project Browserslist lookup disabled, Babel 8's host targets keep Array.from
// native.
// A host without targets imports the pure static.
_Array$from(x);