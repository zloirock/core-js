// The discriminant selects the branch whose data field is an array, so its at call uses the array helper.
type Foo = { kind: "a"; data: string[] } | { kind: "b"; data: number };
function f(x: Foo) {
  if (x.kind === "a") {
    x.data.at(0);
  }
}
