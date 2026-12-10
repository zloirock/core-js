import _Array$of from "@core-js/pure/actual/array/of";
import _Map from "@core-js/pure/actual/map/constructor";
import _Set from "@core-js/pure/actual/set";
// Inner `= globalThis` default with a call-folded computed key (`[getKey()]`), `Set`, and nested
// `Array.of` replaces its receiver whole with a mirrored object literal.
const getKey = () => 'Map';
export const keyed = (() => {
  const {
    k: {
      Set: KS,
      [getKey()]: y,
      Array: {
        of: kof
      }
    } = {
      Set: _Set,
      Map: _Map,
      Array: {
        of: _Array$of
      }
    }
  } = {};
  const {
    k: {
      Array: {
        of: only
      }
    } = {
      Array: {
        of: _Array$of
      }
    }
  } = {};
  return [KS, y, kof, only];
})();