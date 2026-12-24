import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
// Only Array supplies the built-in from. An unknown sibling still reads the selected object.
for (const _ref2 = flag ? _globalThis : user, {
    Array: _ref
  } = _ref2, from = _ref === Array ? _Array$from : _ref.from, {
    [key]: value
  } = _ref2; ready();) use(from, value);