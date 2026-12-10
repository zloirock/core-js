// Optional `[Symbol.iterator]` on a pure proxy chain-root call injects the iterator family
// alongside globalThis and self.
const pureRoot = (() => globalThis)()?.self[Symbol.iterator];
export { pureRoot };
