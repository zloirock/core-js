import _at from "@core-js/pure/actual/instance/at";
import _padStartMaybeString from "@core-js/pure/actual/string/instance/pad-start";
// SequenceExpression-extracted optional callee `(0, obj?.assertStr)(input)`: when `obj` is nullish
// the outer non-optional call evaluates its argument and throws `TypeError`, but TypeScript itself
// refuses assertion narrowing on a non-identifier/non-member callee. `.at(0)` stays generic `_at`,
// while `padStart` emits `_padStartMaybeString` because `padStart` is String-only.
declare const obj: {
  assertStr(x: unknown): asserts x is string;
} | undefined;
function take(input: unknown) {
  // @ts-expect-error an assertion called through a non-identifier callee is the shape under test
  (0, obj?.assertStr)(input);
  // @ts-expect-error the member read is the probe, and the right answer is a type without it
  _at(input).call(input, 0);
  // @ts-expect-error the member read is the probe, and the right answer is a type without it
  return _padStartMaybeString(input).call(input, 2);
}