import _Map from "@core-js/pure/actual/map";
import _self from "@core-js/pure/actual/self";
// A destructuring store observes the terminal environment probe in its assigned value and retains
// the throw probe when off-environment, just like a store in a discarded source prefix.
let held,
  count = 0,
  Assigned;
const Declared = ((held = (count++, _self).window).Map, _Map);
const declaredStore = held;
Assigned = ((held = (count++, _self).window).Map, _Map);
const assignedStore = held;
held = (count++, _self).window;
const PrefixOnly = _Map;
export { Declared, Assigned, PrefixOnly, declaredStore, assignedStore, held, count };