// dotted + computed-string LHS forms in the same file - both substitute the receiver and
// record their slots (the names deopt for any later read)
globalThis.Map ||= {};
globalThis['WeakMap'] ||= {};
export const refs = [Map, WeakMap];
