import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
// A pure `&&`-guarded declarator init with an unknown runtime condition (`globalThis.flag`)
// preserves `m &&` ahead of the mirrored `{ Array: { from: _Array$from } }` literal.
const m = _globalThis.flag;
const {
  Array: {
    from
  }
} = m && {
  Array: {
    from: _Array$from
  }
};
from([1]);