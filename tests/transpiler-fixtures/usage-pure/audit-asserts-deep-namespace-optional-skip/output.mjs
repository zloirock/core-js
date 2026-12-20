import _at from "@core-js/pure/actual/instance/at";
import _padStartMaybeString from "@core-js/pure/actual/string/instance/pad-start";
// An optional assertion call cannot prove that input became a string. The at read stays generic, while
// padStart has only a string implementation.
declare const obj: {
  api: {
    deep?: {
      assertStr(x: unknown): asserts x is string;
    };
  };
};
function take(input: unknown) {
  obj.api.deep?.assertStr(input);
  _at(input).call(input, 0);
  return _padStartMaybeString(input).call(input, 2);
}