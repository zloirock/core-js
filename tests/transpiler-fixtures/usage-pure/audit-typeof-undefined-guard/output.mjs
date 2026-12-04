import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// The outer guard excludes undefined. The nested typeof check narrows the receiver to a string before at.
function take(input: unknown) {
  if (typeof input !== 'undefined') {
    if (typeof input === 'string') {
      return _atMaybeString(input).call(input, 0);
    }
  }
  return null;
}