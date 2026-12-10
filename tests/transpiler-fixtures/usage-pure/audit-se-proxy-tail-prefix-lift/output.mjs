import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
import _Object$keys from "@core-js/pure/actual/object/keys";
eff();
// Fully-consumed destructures whose SE-wrapped init ends in an effect-free proxy member or
// constructor lift only the prefix (`eff();`, `eff2();`); a partial destructure with an
// unpolyfilled sibling (`isArray`) retains `_globalThis.Object` alongside `const keys = _Object$keys`.
const from = _Array$from;
from([1]);
eff2();
const of = _Array$of;
of(2);
eff3();
const {
  isArray
} = _globalThis.Object;
const keys = _Object$keys;
isArray(keys);