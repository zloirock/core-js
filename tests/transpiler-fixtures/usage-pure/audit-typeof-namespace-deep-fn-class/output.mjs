import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
var _ref;
// Namespaced function/class lookup: `typeof NS.Inner.makeArr` and `typeof NS.Inner.Holder`
// resolve through nested namespaces so `r.at(0)` narrows to `_atMaybeArray` and `h.items.includes`
// narrows to `_includesMaybeArray`.
declare namespace NS {
  namespace Inner {
    function makeArr(): number[];
    class Holder {
      items: string[];
    }
  }
}
type R = ReturnType<typeof NS.Inner.makeArr>;
declare const r: R;
_atMaybeArray(r).call(r, 0);
type H = typeof NS.Inner.Holder;
declare const h: InstanceType<H>;
_includesMaybeArray(_ref = h.items).call(_ref, 'a');