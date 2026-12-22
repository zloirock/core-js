import _Array$fromAsync from "@core-js/pure/actual/array/from-async";
var _ref3;
// Chrome 130 needs only the Array.fromAsync polyfill. Capturing the computed
// key and copying the remaining properties can use native Reflect and Object methods.
const _ref = flag ? globalThis : user,
  _ref2 = _ref.Array,
  fromAsync = _ref2 === Array ? _Array$fromAsync : _ref2.fromAsync,
  {
    [_ref3 = Reflect.ownKeys({
      [key]: 0
    })[0]]: value
  } = _ref,
  rest = (_ref4 => {
    const _ref9 = {};
    const _ref6 = Reflect.ownKeys(typeof _ref4 === "object" || typeof _ref4 === "function" ? _ref4 : {
      ..._ref4
    });
    for (let _ref5 = 0; _ref5 < _ref6.length; _ref5 += 1) {
      const _ref7 = _ref6[_ref5];
      const _ref8 = _ref7 !== "Array" && _ref7 !== _ref3 && Object.getOwnPropertyDescriptor(_ref4, _ref7);
      if (_ref8 && _ref8.enumerable) Object.defineProperty(_ref9, _ref7, {
        __proto__: null,
        value: _ref4[_ref7],
        enumerable: true,
        configurable: true,
        writable: true
      });
    }
    return _ref9;
  })(_ref);
use(fromAsync, value, rest);