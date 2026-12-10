// Usage-global keeps over-inject-safe imports (`es.array.from`, `es.global-this`, `web.self`)
// even when `globalThis.self` is mutated; declining the rewrite is locked by the pure twin.
globalThis.self = fake;
const { Array: AM } = globalThis.self;
class QM extends AM { static m(iter) { return super.from(iter); } }
export const viaMutatedHop = QM.m(seq);
