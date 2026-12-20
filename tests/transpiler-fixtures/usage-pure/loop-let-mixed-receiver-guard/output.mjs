import _Array$of from "@core-js/pure/actual/array/of";
// Heterogeneous literal elements need a guard around the nested static extraction.
// A custom property is retained and a null receiver still throws on its own iteration.
for (let _ref2 of [{
  w: Array
}, {
  w: {
    of: custom
  }
}, {
  w: null
}]) {
  let {
      w: _ref
    } = _ref2,
    of = _ref === Array ? _Array$of : _ref.of;
  use(of(7), () => of(8));
}