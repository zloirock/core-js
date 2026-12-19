import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref, _ref2;
// Narrow-by-assignment over a nested generic union `Outer<string> = Inner<string> | null` with an
// opaque `data` property: `kind: 'a'` narrows `w!.data` to `string[]` (`_atMaybeArray`) and
// carries `T = string` into `w!.data[0].includes('x')` (`_includesMaybeString`).
type Inner<T> = {
  kind: 'a';
  data: T[];
} | {
  kind: 'b';
  data: T;
};
type Outer<T> = Inner<T> | null;
declare const init: Outer<string>;
declare const opaque: any;
let w: Outer<string> = init;
w = {
  kind: 'a',
  data: opaque
};
_atMaybeArray(_ref = w!.data).call(_ref, 0);
_includesMaybeString(_ref2 = w!.data[0]).call(_ref2, 'x');