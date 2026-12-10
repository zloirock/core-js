import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
// Outer nested-proxy destructure rewrites to a mirrored literal while its sibling initializer
// contains an ArrayPattern-wrapped `[{ Array: { of } }] = [globalThis]`, which stays native
// under the literal-wrapper policy (only substituting `_globalThis`).
const {
    Array: {
      from
    }
  } = {
    Array: {
      from: _Array$from
    }
  },
  val = function () {
    const [{
      Array: {
        of
      }
    }] = [_globalThis];
    return of;
  }();
export { from, val };