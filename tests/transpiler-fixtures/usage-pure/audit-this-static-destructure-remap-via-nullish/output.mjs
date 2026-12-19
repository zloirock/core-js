import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
var _nativeArray$of = (_globalThis.Array || {}).of,
  _method;
class Nullish extends Array {
  static m({
    of
  } = (_ref => {
    return _ref == null ? _ref : {
      get of() {
        return (_method = _ref.of) === _nativeArray$of && (_method !== void 0 || typeof _ref === "function") ? _Array$of : _method;
      }
    };
  })(this) ?? {
    of: _Array$of
  }) {
    return of;
  }
}
export const viaNullish = Nullish.m();