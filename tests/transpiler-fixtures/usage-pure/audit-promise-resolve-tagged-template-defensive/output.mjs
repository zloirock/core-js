import _Promise$resolve from "@core-js/pure/actual/promise/resolve";
// `Promise.resolve` aliased to `tag` and invoked as a tagged template (`tag\`hello\``):
// `r` resolves to `Promise<unknown>`, so `r.then(...)` stays native AND `r.at(0)` stays raw
// (unlike an array/unknown return such as `Object.keys`, which would rewrite `r.at(0)`).
const tag = _Promise$resolve;
const r = tag`hello`;
r.then(x => x);
r.at(0);