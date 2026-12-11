import _Array$from from "@core-js/pure/actual/array/from";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _globalThis from "@core-js/pure/actual/global-this";
import _at from "@core-js/pure/actual/instance/at";
var _nativeArray$from = (_globalThis.Array || {}).from;
// Inside an exported static method, `this.from?.()` resolves to the inherited `Array.from`
// polyfill with a borrowed-receiver guard so subclass overrides and detached calls keep their
// receiver lookup and optional short-circuit. Inside an instance method `this.from` stays a plain
// optional lookup without static polyfill injection.
export class C extends Array {
  static a() {
    var _ref, _ref3, _ref2;
    return null == (_ref = (_ref2 = this.from) === _nativeArray$from && (_ref2 !== void 0 || typeof this === "function") ? _Array$from : _ref2) ? void 0 : _at(_ref3 = _Array$from.call.call(_ref, this)).call(_ref3, 0);
  }
  b() {
    var _ref4, _ref5;
    return null == (_ref4 = this.from) ? void 0 : _flatMaybeArray(_ref5 = _ref4.call(this)).call(_ref5);
  }
}