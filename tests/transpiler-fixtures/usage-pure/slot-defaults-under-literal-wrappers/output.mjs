import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
// Direct `{ Array: { from } } = globalThis` mirrors `Array.from` in usage-pure; nested reads under
// literal object or array wrappers (`w.Map`, `[Array]`, `w.Array.from`) stay native with their
// defaults (only `globalThis` itself substitutes).
function defaultKeepsGuard() {
  const {
    w: {
      Map: dfMap = null
    },
    z
  } = {
    w: _globalThis,
    z: 1
  };
  const {
    Array: {
      from: dfFrom = null
    }
  } = {
    Array: {
      from: _Array$from
    }
  };
  const [{
    of: dfOf = null
  }, y] = [Array, 2];
  const {
    w: {
      Array: {
        from: dfDeep = null
      }
    }
  } = {
    w: _globalThis
  };
  return [dfMap, z, dfFrom, dfOf, y, dfDeep];
}
export default [defaultKeepsGuard()];