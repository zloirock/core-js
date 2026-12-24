import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _Object$defineProperty from "@core-js/pure/actual/object/define-property";
import _Object$getOwnPropertyDescriptor from "@core-js/pure/actual/object/get-own-property-descriptor";
import _Reflect$ownKeys from "@core-js/pure/actual/reflect/own-keys";
// The selected constructor supplies from before the remaining getters run.
// The rest copy excludes Array without reading it again.
for (const _ref = user || _globalThis, _ref2 = _ref.Array, from = _ref2 === Array ? _Array$from : _ref2.from, rest = (_ref3 => {
    const _ref8 = {};
    const _ref5 = _Reflect$ownKeys(typeof _ref3 === "object" || typeof _ref3 === "function" ? _ref3 : {
      ..._ref3
    });
    for (let _ref4 = 0; _ref4 < _ref5.length; _ref4 += 1) {
      const _ref6 = _ref5[_ref4];
      const _ref7 = _ref6 !== "Array" && _Object$getOwnPropertyDescriptor(_ref3, _ref6);
      if (_ref7 && _ref7.enumerable) _Object$defineProperty(_ref8, _ref6, {
        __proto__: null,
        value: _ref3[_ref6],
        enumerable: true,
        configurable: true,
        writable: true
      });
    }
    return _ref8;
  })(_ref); ready();) use(from, rest);