// Optional `[Symbol.iterator]` through a deep `.self.window` proxy hop injects the iterator family
// alongside globalThis and self.
const deepHop = (() => globalThis)()?.self.window[Symbol.iterator];
export { deepHop };
