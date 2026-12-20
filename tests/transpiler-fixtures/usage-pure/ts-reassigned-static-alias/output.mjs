import _Array$from from "@core-js/pure/actual/array/from";
import _at from "@core-js/pure/actual/instance/at";
// Reassigning the destructured method through a cast breaks its link to
// Array.from. The replacement returns a string, so an array-only at would fail.
export function first() {
  var _ref;
  const replacement: any = () => 'abc';
  let from = _Array$from;
  (from as any) = replacement;
  return _at(_ref = from('x')).call(_ref, 0);
}