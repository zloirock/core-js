// Deeply-nested parameter patterns containing constructor defaults (`Array`, `Map`, `Set`):
// (1) ArrayPattern > ObjectProperty > ObjectPattern > AssignmentPattern > ObjectPattern
// (2) RestElement > ObjectPattern > AssignmentPattern default.
// `Map` and `Set` keep full constructor entries via their defaults and call arguments;
// member calls on the parameter bindings (`inner.from`, `rest.groupBy`, `deep.union`) stay native.
function f([{ outer: { inner = Array } = Array }]) { return inner.from([1]); }
function g([first, ...{ rest = Map }]) { return rest.groupBy([{ a: 1 }], x => x.a); }
function h({ wrap: { mid: [{ deep = Set }] = [Set] } }) { return deep.union(new Set([1])); }
f([{ outer: { inner: Array } }]);
g([1, { rest: Map }]);
h({ wrap: { mid: [{ deep: Set }] } });
