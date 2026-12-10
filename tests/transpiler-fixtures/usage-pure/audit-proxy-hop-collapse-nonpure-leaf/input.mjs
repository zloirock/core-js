// Proxy-global chains navigating a non-pure leaf (`Array`, `Array.isArray`) through `.self` /
// `.window` hops collapse to `_self.<leaf>` (dotted, computed alias, multi-hop, and destructure
// default), while bare `globalThis.Array` stays `new _globalThis.Array(3)`.
const aliasKey = "self";
const named = new globalThis.self.Array(3);
const computedAlias = new globalThis[aliasKey].Array(3);
const multiHop = new globalThis.self.window.Array(3);
const staticOffHop = globalThis.self.Array.isArray([1]);
const { defaulted = globalThis.self.Array } = {};
const bareRoot = new globalThis.Array(3);
export { named, computedAlias, multiHop, staticOffHop, defaulted, bareRoot };
