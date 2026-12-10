import _Promise$resolve from "@core-js/pure/actual/promise/resolve";
// `Promise.resolve` invoked as a tagged template still resolves to `Promise<unknown>`: `Promise.resolve`
// is polyfilled, and `.at(0)` stays unpolyfilled (proving Promise narrowing rather than generic `_at`).
const r = _Promise$resolve`hello`;
r.then(x => x);
// @ts-expect-error Promise has no .at; losing Promise narrowing would emit generic _at
r.at(0);