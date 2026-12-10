import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// Chain of TSAsExpression and TSSatisfiesExpression around a typed binding:
// the expression-annotation lookup peels both wrappers in sequence.
declare const x: unknown;
_atMaybeArray(_ref = (x as {
  items: string[];
} satisfies {
  items: string[];
}).items).call(_ref, 0);