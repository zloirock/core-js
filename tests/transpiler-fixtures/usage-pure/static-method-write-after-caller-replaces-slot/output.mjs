import _Map from "@core-js/pure/actual/map";
// A call replaces Map with Object before the method is installed. Both reads must observe that same user method.
const box = {
  C: _Map
};
function put(target) {
  target.C = Object;
}
put(box);
box.C.groupBy = () => 13;
export const result = [Object.groupBy(), box.C.groupBy()];