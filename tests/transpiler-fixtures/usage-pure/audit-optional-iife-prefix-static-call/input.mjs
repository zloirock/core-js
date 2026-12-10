// Optional-call on a `const` arrow returning `Promise`: because `fn` is statically non-nullish,
// the call cannot short-circuit and lowers to `(fn?.(), _Promise$resolve)(1)` while running `fn`
// once (a nullable `fn` stays native `fn?.().resolve(1)`).
let calls = 0;
const fn = () => { calls++; return Promise; };
const r = fn?.().resolve(1);
[r, calls];
