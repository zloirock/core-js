import _at from "@core-js/pure/actual/instance/at";
var _ref;
// reassignment INSIDE a callback body is deferred (closure-captured, runs only when invoked),
// yet the source-position window check still counts it because the closure's source span sits
// between the candidate hit and the use site. this is the over-conservative side of a
// position-only check: `() => { f = ... }` is never invoked here, but the window can't tell -
// an acceptable trade-off vs a false narrow when the callback IS invoked between hit and use.
let f;
f = {
  data: [1, 2, 3]
};
const unused = () => {
  f = {
    data: 'string'
  };
};
void unused;
_at(_ref = f.data).call(_ref, -1);