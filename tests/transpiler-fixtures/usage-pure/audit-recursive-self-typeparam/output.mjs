import _at from "@core-js/pure/actual/instance/at";
var _ref;
// Self-referential alias `type R<T = R>` forms a genuinely infinite default cycle.
// Cycle detection bails cleanly to generic `_at` rather than recursing unboundedly.
// @ts-expect-error a cyclic default type tsc refuses is the shape under test
type R<T = R> = {
  val: T;
};
declare const x: R;
// @ts-expect-error the member read is the probe, and the right answer is a type without it
_at(_ref = x.val).call(_ref, 0);