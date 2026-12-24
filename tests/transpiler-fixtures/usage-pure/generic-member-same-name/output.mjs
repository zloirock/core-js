import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
// The alias argument is the function's constrained T.
// Reading the already substituted member needs only string includes.
type Props<T> = {
  value: T;
};
export function read<T extends string>(props: Props<T>) {
  var _ref;
  return _includesMaybeString(_ref = props.value).call(_ref, 'x');
}