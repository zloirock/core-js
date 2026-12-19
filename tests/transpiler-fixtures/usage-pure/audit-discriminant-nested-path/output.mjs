import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
import _flatMapMaybeArray from "@core-js/pure/actual/array/instance/flat-map";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// Nested discriminant paths (`if`, `switch`, optional chain, deep path) each use a polymorphic method
// (`at`, `includes`, `find`, `flatMap`) so dropping any guard flips from Array helper to generic.
type U = {
  m: {
    k: 'a';
  };
  xs: number[];
} | {
  m: {
    k: 'b';
  };
  xs: string;
};
function gn(u: U) {
  var _ref;
  if (u.m.k === 'a') _atMaybeArray(_ref = u.xs).call(_ref, 0);
}
// switch over a nested discriminant narrows its cases
// @ts-expect-error a runtime guard narrows the receiver where tsc does not, and the read sees the runtime value
function gs(u: U) {
  var _ref2;
  switch (u.m.k) {
    case 'a':
      _includesMaybeArray(_ref2 = u.xs).call(_ref2, 1);
  }
}
// an optional-chained test still narrows the positive branch
// @ts-expect-error a runtime guard narrows the receiver where tsc does not, and the read sees the runtime value
function go(u: U) {
  var _ref3;
  if (u?.m?.k === 'a') (_findMaybeArray(_ref3 = u.xs) || 0).call(_ref3, Boolean);
}
// deeper chains walk hop by hop
type D = {
  a: {
    b: {
      c: 'x';
    };
  };
  xs: number[];
} | {
  a: {
    b: {
      c: 'y';
    };
  };
  xs: string;
};
// @ts-expect-error a runtime guard narrows the receiver where tsc does not, and the read sees the runtime value
function gd(u: D) {
  var _ref4;
  if (u.a.b.c === 'x') _flatMapMaybeArray(_ref4 = u.xs).call(_ref4, x => [x]);
}