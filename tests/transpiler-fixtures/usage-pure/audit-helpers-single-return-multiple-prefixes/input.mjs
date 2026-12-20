// singleReturnBodyExpression allowlist: multiple ExpressionStatement prefixes are preserved
// before a single return, and each IIFE's return type drives its narrowed receiver dispatch
// (`_atMaybeArray`, `_includesMaybeArray`, and `_atMaybeString`).
const ax = (() => { logA(); logB(); return [10, 20, 30]; })().at(-1);
const fx = (() => { logA(); logB(); logC(); return [1, 2, 3]; })().includes(2);
const tx = (() => { logA(); logB(); return 'abc'; })().at(0);
export { ax, fx, tx };
