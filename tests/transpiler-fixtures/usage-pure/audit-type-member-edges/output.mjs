import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _at from "@core-js/pure/actual/instance/at";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref, _ref2, _ref3;
// Type-member edges: a conditional selects the picked branch (`string` -> `_atMaybeString`, not
// `number[]` or generic `_at`); an empty-string key is a valid static name (`_includesMaybeArray`);
// reading a getter keeps its return narrow (`_atMaybeArray`), while calling a getter as a method is
// not callable and falls back to generic `_at`.
type P<X> = X extends string ? string : number[];
declare const v: P<'a'>;
_atMaybeString(v).call(v, 0);
declare const obj: {
  '': string[];
};
_includesMaybeArray(_ref = obj['']).call(_ref, 'a');
interface I {
  get items(): number[];
}
declare const i: I;
_atMaybeArray(_ref2 = i.items).call(_ref2, 2);
// @ts-expect-error calling a getter as a method is the probe under test
_at(_ref3 = i.items()).call(_ref3, 3);