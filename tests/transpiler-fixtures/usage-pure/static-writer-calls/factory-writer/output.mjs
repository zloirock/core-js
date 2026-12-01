import _Object$groupBy from "@core-js/pure/actual/object/group-by";
// Calling the function returned by the factory installs a static on the Object passed to it.
function put(C) {
  C.groupBy = () => 18;
}
function get() {
  return put;
}
const write = get();
write(Object);
export const result = (!("groupBy" in Object) ? {
  groupBy: _Object$groupBy
} : Object).groupBy(18);