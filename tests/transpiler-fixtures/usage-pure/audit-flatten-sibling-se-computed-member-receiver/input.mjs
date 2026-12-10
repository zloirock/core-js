// A fully-consumed declarator whose receiver keeps a side effect inside a computed member key
// (`bag[(e++, 'A')]`) beside a nested-proxy sibling lifts its receiver as a bare expression
// statement before extracting `m1 = _Array$from`, while the sibling rewrites to a mirrored
// literal (`{ Array: { of: _Array$of } }`). The static-key control `bag['A']` keeps the plain
// extraction route (`m2 = _Array$of`) alongside `{ Array: { fromAsync: _Array$fromAsync } }`.
var bag = { A: Array };
var e = 0;
const { from: m1 } = bag[(e++, 'A')], { Array: { of: of2 } } = globalThis;
console.log(m1, of2, e);
const { of: m2 } = bag['A'], { Array: { fromAsync: of3 } } = globalThis;
console.log(m2, of3);
