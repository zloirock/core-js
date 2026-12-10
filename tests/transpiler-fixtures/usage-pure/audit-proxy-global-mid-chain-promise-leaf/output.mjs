import _includes from "@core-js/pure/actual/instance/includes";
import _Promise from "@core-js/pure/actual/promise/constructor";
var _ref, _ref2;
// `(Promise?.foo)?.bar.includes(2)` substitutes the root to `_Promise` (dropping the dead `?.`
// on always-defined `_Promise`), guards `_Promise.foo`, and emits generic `_includes` for unknown `.bar`.
null == (_ref = _Promise.foo) ? void 0 : _includes(_ref2 = _ref.bar).call(_ref2, 2);