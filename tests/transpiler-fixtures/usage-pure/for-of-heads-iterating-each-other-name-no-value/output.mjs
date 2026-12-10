import _Array$from from "@core-js/pure/actual/array/from";
// Two `var` heads iterating each other: neither names a concrete value, the walk terminates
// instead of looping, and the `|| Array` selections emit runtime identity guards with live reads.
for (var A of [B]) {
  for (var B of [A]) {
    var _ref, _ref2;
    use((_ref = A || Array, _ref === Array ? _Array$from(x) : _ref.from(x)), (_ref2 = B || Array, _ref2 === Array ? _Array$from(x) : _ref2.from(x)));
  }
}