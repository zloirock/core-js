import "core-js/modules/es.string.at";
// Generic function returning a bare TS constructor type `new () => T` instantiates `T = string`,
// narrowing `val.at(-1)` strictly to `es.string.at`.
declare function make<T>(): new () => T;
const ctor = make<string>();
const val = new ctor();
val.at(-1);