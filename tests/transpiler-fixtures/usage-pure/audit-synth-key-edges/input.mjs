// Key edges in synth-swap / parameter extraction:
// - unresolvable `[window.k]` bails the whole synth;
// - `__proto__` on an instance receiver extracts into the body (`let { __proto__: p } = _ref`);
// - `__proto__` on a static receiver (`Array`) emits `get __proto__()` (own accessor, not prototype setter);
// - bound `Symbol.iterator` alias routes through `_getIteratorMethod`, while string `"Symbol.iterator"` stays plain;
// - folded computed keys keep their effect and property read.
export const f = (function ({ at, [window.k]: alias } = [1, 2]) { return [at, alias]; })();
export const g = (function ({ __proto__: p, at } = [1, 2]) { return [p, at]; })();
export const p = (function ({ __proto__: proto, from } = Array) { return [proto, from]; })();
const s = Symbol.iterator;
export const h = (function ({ at, [s]: it } = [1, 2]) { return [at, it]; })();
export const s2 = (function ({ at, ["Symbol.iterator"]: x } = [1, 2]) { return [at, x]; })();
export const s3 = (function ({ at, [(effect(), "k")]: v } = [1, 2]) { return [at, v]; })();
export const s4 = (function ({ at, ["z"]: z } = [1, 2]) { return [at, z]; })();
