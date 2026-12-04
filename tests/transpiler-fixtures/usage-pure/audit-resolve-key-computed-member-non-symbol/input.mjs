// Object.create is the value of the computed key. It is not Symbol.iterator, so the in expression stays
// intact.
const k = Object.create;
k in g;
