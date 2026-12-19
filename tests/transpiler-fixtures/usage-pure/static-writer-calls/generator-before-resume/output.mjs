import _Object$groupBy from "@core-js/pure/actual/object/group-by";
// The first next() stops before the getter can replace the writer.
const writer = {
  go() {},
  get arm() {
    this.go = C => {
      C.groupBy = () => 83;
    };
  }
};
function* prepare() {
  yield;
  void writer.arm;
}
prepare().next();
writer.go(Object);
export const result = _Object$groupBy('a', String).a[0];