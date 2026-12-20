import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// Closed calls to typed defaulted parameters narrow to the active runtime arm:
// omitting the argument uses `string/instance/at`, and passing an array uses `array/instance/includes`.
function fromPick(_ref: Pick<string[], 'at'> = 'abc') {
  let at = _atMaybeString(_ref);
  return at;
}
function fromRecord(_ref2: Record<'includes', String['includes']> = 'abc') {
  let includes = _includesMaybeArray(_ref2);
  return includes;
}
export const omitted = fromPick();
export const supplied = fromRecord(['a']);