// A for-head holding a consumed declarator beside one whose init has a side effect: only the
// declarators extraction introduces are registered on the scope, and bindings are read inside
// their own loop bodies.
let calls = 0;
function bump() { calls++; return JSON; }
for (const { Array: { from } } = globalThis, { parse } = bump(); flag;) { use(from, parse); break; }
for (const { Set: { of } } = globalThis, { stringify } = bump(), z = 1; flag;) { use(of, stringify, z); break; }
console.log(calls);
