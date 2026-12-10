// Each loop head sits outside the body's `let` scope (`Map`, `Set`, `Array.of`, `Object.values`,
// `Promise`, `Number.isFinite`, `WeakMap`), while body `let WeakSet` and hoisted `var Reflect` shadow cleanly.
const src = { a: 1 };
function use() { /* empty */ }
for (let i = new Map(); false;) { let Map = 1; use(Map, i); }
for (let i = 0; i < new Set().size;) { let Set = 1; use(Set, i); }
for (let i = 0; false; Array.of(1)) { let Array = 1; use(Array, i); }
for (const value of Object.values(src)) { let Object = 1; use(Object, value); }
for (const key in Promise) { let Promise = 1; use(Promise, key); }
while (Number.isFinite(0) && false) { let Number = 1; use(Number); }
do { let WeakMap = 1; use(WeakMap); } while (new WeakMap() && false);
for (let i = 0; i < 0; i++) { let WeakSet = 1; use(new WeakSet(), i); }
for (let i = Reflect.ownKeys(src); false;) { var Reflect = 1; use(Reflect, i); }
export const done = true;
