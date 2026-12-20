// Constructor mutations through proxy hops collapse `.self` / `.self.window` to `_self` and
// `.window` to `_globalThis` without importing constructor polyfills.
globalThis.window.Set = function () {};
globalThis.self.Map = function () {};
globalThis.self.window.WeakSet = function () {};
