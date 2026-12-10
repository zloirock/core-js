import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
var _ref, _ref2;
// `Pick<Source, 'items' | 'tags'>`: both picked array members narrow via polymorphic methods
// (`v.items.at(0)` -> `_atMaybeArray`, `v.tags.includes('x')` -> `_includesMaybeArray`).
type Source = {
  items: number[];
  tags: string[];
  meta: {
    ok: boolean;
  };
};
type Picked = Pick<Source, 'items' | 'tags'>;
declare const v: Picked;
_atMaybeArray(_ref = v.items).call(_ref, 0);
_includesMaybeArray(_ref2 = v.tags).call(_ref2, 'x');