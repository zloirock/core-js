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
  input.at(0);
  return input.padStart(2);
}
