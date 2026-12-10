// A kept chain-assign value collapses its proxy hops to `_self` across instance calls, getters,
// optional chains, static claims, and unpolyfilled member reads (`(k = _self).Headers`).
let k;
export const instanceCall = (k = globalThis.self.window).Array.prototype.at(0);
export const instanceGet = (k = globalThis.self.window).Array.prototype.at;
export const vestigialOptional = (k = globalThis.self?.window).Array.prototype.at(0);
export const { name } = (k = globalThis.self?.window).Array.prototype.at(0);

// static claim reads the same collapsed value
export const staticClaim = (k = globalThis.self.window).Array.of;
// unpolyfilled leaf still collapses the proxy hops inside the kept assignment to `_self`
export const unponyfilledHop = (k = globalThis.window.self).Headers;
