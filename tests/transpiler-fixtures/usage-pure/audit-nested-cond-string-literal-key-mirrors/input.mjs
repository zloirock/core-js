// A string-literal inner key (`"from": f`) resolves to a static name and mirrors the global
// branch as `{ Array: { from: _Array$from } }` while leaving the user-object branch verbatim
// (resolved computed keys mirror too; only dynamic unresolved keys bail).
const userObj = { Array: { from: () => "U" } };
const { Array: { "from": f } } = c ? globalThis : userObj;
f([1]);
