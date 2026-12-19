var _atMaybeArray = require("@core-js/pure/actual/array/instance/at");
var _globalThis = require("@core-js/pure/actual/global-this");
var _self = require("@core-js/pure/actual/self");
var _includesMaybeString = require("@core-js/pure/actual/string/instance/includes");
var _ref, _ref2, _ref3;
// In a script source, a literal array receiver narrows `.at(...)` to `array` and the element type
// carries `.includes(...)` to `string` alongside a nav-probe index expression.
_globalThis.scriptBox = {
  list: ['ab', 'cd'],
  n: 7
};
var typedNarrowing = (_atMaybeArray(_ref = ['ab', 'cd']) || 0).call(_ref, (null == _globalThis.window ? void 0 : _self.scriptBox.list) ? 0 : 1) != null && _includesMaybeString(_ref2 = _atMaybeArray(_ref3 = ['ab', 'cd']).call(_ref3, 0)).call(_ref2, 'a');
module.exports.typedNarrowing = typedNarrowing;