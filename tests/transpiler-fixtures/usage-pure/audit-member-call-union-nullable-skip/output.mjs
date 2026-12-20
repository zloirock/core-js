import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// Member-call return resolution on a nullable union `{ m(): string[] } | null`: the `null`
// arm is skipped rather than bailing the union, so `x?.m().at(0)` narrows to `_atMaybeArray`.
declare const x: {
  m(): string[];
} | null;
x == null ? void 0 : _atMaybeArray(_ref = x.m()).call(_ref, 0);