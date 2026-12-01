// The original function returns Object; its own call method can return a receiver with a different groupBy.
function f() { return Object; }
function hook() { return { groupBy() { return 84; } }; }
if (flag) f.call = hook;
const result = f.call(null);
export const groups = result.groupBy('a', String);
