// The first update reads the ponyfill. The next update sees the preceding store.
let r;
const Shim = function Shim() {};
const out = [];
for (let i = 0; i < 2; out[out.length] = Promise === Shim, globalThis.Promise = Shim, i++) {}
r = out;
use(r);
