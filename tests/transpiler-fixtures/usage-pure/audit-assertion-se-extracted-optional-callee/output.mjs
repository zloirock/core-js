import _at from "@core-js/pure/actual/instance/at";
// SequenceExpression-extracted optional callee `(0, obj?.assertStr)(input)`: the outer call throws
// `TypeError` when `obj` is nullish, and TypeScript refuses assertion narrowing for a sequence-expression
// callee, so the provider keeps `input` unnarrowed and emits generic `_at`.
declare const obj: {
  assertStr(x: unknown): asserts x is string;
} | undefined;
function probe(input: unknown) {
  // @ts-expect-error an assertion called through a non-identifier callee is the shape under test
  (0, obj?.assertStr)(input);
  // @ts-expect-error the member read is the probe, and the right answer is a type without it
  return _at(input).call(input, 0);
}