import _at from "@core-js/pure/actual/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
// Typed parameter destructuring with a string default folds the annotation and default arms:
// `Pick<string[], "at"> = "abc"` uses generic `instance/at`, while `string = "abc"` narrows to `string/instance/includes`.
export function fromPick(_ref: Pick<string[], 'at'> = 'abc') {
  let at = _at(_ref);
  return at;
}
export function fromString(_ref2: string = 'abc') {
  let includes = _includesMaybeString(_ref2);
  return includes;
}