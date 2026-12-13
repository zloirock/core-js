import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
import _Map from "@core-js/pure/actual/map";
import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
import _Symbol$hasInstance from "@core-js/pure/actual/symbol/has-instance";
// the pure sibling: here the root is SUBSTITUTED when the container-bound alias resolves, so both
// directions are observable. a container that carries the global resolves and chains; a container
// carrying something else has no global value and stays native; a slot whose position a leading
// spread shifted has the global as a MAYBE and reads through a runtime identity guard against the
// realm. distinct method per line.
const [arrayWrap] = [_globalThis];
const {
  k: objectWrap
} = {
  k: _globalThis
};
const [hop1] = [_globalThis];
const [hop2] = [hop1];
const [notGlobal] = [somethingElse];
const [shifted] = [...src, _globalThis];
export const r1 = _Object$fromEntries([]);
export const r2 = _Symbol$hasInstance;
export const r3 = _Array$of(2);
export const r4 = notGlobal.Array.fromAsync([]);
export const r5 = shifted === _globalThis ? _Map : shifted.Map;