import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// The discriminant selects the branch whose data field is an array, so its at call uses the array helper.
type Foo = {
  kind: "a";
  data: string[];
} | {
  kind: "b";
  data: number;
};
function f(x: Foo) {
  if (x.kind === "a") {
    var _ref;
    _atMaybeArray(_ref = x.data).call(_ref, 0);
  }
}