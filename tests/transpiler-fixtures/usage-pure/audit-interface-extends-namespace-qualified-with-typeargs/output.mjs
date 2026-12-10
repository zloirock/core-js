import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref, _ref2;
// Interface extends namespaced base with type args: substitution `T = string` must reach both
// `s.items` (`_includesMaybeArray`) and its element `s.items[0]` (`_atMaybeString`).
namespace NS {
  export interface Base<T> {
    items: T[];
  }
}
interface Sub<T> extends NS.Base<T> {}
declare const s: Sub<string>;
_includesMaybeArray(_ref = s.items).call(_ref, 'a');
_atMaybeString(_ref2 = s.items[0]).call(_ref2, 0);