import _at from "@core-js/pure/actual/instance/at";
var _ref;
// In a tuple with a leading string rest and a final number, index 1 can be a string or the final number.
// It is absent when the rest is empty, so the read cannot select one at specialization.
type Path = [...string[], number];
declare const p: Path;
// @ts-expect-error the member read is the probe, and the right answer is a type without it
_at(_ref = p[1]).call(_ref, 0);