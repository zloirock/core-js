import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
// Proxy-global chains navigating a non-pure leaf (`Array`, `Array.isArray`) through `.self` /
// `.window` hops collapse to `_self.<leaf>` (dotted, computed alias, multi-hop, and destructure
// default), while bare `globalThis.Array` stays `new _globalThis.Array(3)`.
const aliasKey = "self";
const named = new _self.Array(3);
const computedAlias = new _self.Array(3);
const multiHop = new _self.Array(3);
const staticOffHop = _self.Array.isArray([1]);
const {
  defaulted = _self.Array
} = {};
const bareRoot = new _globalThis.Array(3);
export { named, computedAlias, multiHop, staticOffHop, defaulted, bareRoot };