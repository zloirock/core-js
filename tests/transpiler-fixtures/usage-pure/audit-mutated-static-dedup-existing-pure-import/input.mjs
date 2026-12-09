// When a file reads or mutates a built-in static, constructor, or proxy-global host and also
// imports those exact pure entries directly, the plugin reuses the existing bindings instead of
// emitting duplicate imports. Prototype-method reuse is covered separately by
// `audit-mutated-prototype-dedup-existing-pure-import`.
import _from from "@core-js/pure/actual/array/from";
import _map from "@core-js/pure/actual/map";
import _wm from "@core-js/pure/actual/weak-map";
import _gt from "@core-js/pure/actual/global-this";

const preFrom = Array.from([1]);
const preWm = new WeakMap();

Array.from = () => {};
Map.groupBy = () => {};
globalThis.WeakMap = function () {};

export { _from, _map, _wm, _gt, preFrom, preWm };
