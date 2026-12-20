import _Array$from from "@core-js/pure/actual/array/from";
import _Array$fromAsync from "@core-js/pure/actual/array/from-async";
import _Array$of from "@core-js/pure/actual/array/of";
// A fully-consumed declarator whose receiver keeps a side effect inside a computed member key
// (`bag[(e++, 'A')]`) beside a nested-proxy sibling lifts its receiver as a bare expression
// statement before extracting `m1 = _Array$from`, while the sibling rewrites to a mirrored
// literal (`{ Array: { of: _Array$of } }`). The static-key control `bag['A']` keeps the plain
// extraction route (`m2 = _Array$of`) alongside `{ Array: { fromAsync: _Array$fromAsync } }`.
var bag = {
  A: Array
};
var e = 0;
bag[e++, 'A'];
const m1 = _Array$from;
const {
  Array: {
    of: of2
  }
} = {
  Array: {
    of: _Array$of
  }
};
console.log(m1, of2, e);
const m2 = _Array$of;
const {
  Array: {
    fromAsync: of3
  }
} = {
  Array: {
    fromAsync: _Array$fromAsync
  }
};
console.log(m2, of3);