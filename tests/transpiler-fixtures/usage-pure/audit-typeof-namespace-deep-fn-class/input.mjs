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
r.at(0);
type H = typeof NS.Inner.Holder;
declare const h: InstanceType<H>;
h.items.includes('a');
