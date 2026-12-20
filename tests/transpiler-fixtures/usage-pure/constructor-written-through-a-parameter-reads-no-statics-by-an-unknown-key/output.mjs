import _Map from "@core-js/pure/actual/map";
import _Promise from "@core-js/pure/actual/promise";
import _Set from "@core-js/pure/actual/set";
// A constructor written into a container via a parameter or stored container escapes
// and loads its namespace entry when read back by an unknown key. Distinct constructors
// keep each scenario independently observable.
const filled = {
  C: Boolean
};
function fill(box) {
  box.C = _Map;
}
fill(filled);
export const any = filled.C[key]([1], x => x);
const inline = {
  C: Boolean
};
(function (target) {
  target.C = _Set;
})(inline);
export const once = inline.C[key]([1]);
const listed = {
  C: Boolean
};
listed.C = _Promise;
let held;
function keep(slot) {
  held = slot;
}
keep(listed);
export const kept = held.C[key]([1]);