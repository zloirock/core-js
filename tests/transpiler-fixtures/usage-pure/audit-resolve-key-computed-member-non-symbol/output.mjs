import _Object$create from "@core-js/pure/actual/object/create";
// Object.create is the value of the computed key. It is not Symbol.iterator, so the in expression stays
// intact.
const k = _Object$create;
k in g;