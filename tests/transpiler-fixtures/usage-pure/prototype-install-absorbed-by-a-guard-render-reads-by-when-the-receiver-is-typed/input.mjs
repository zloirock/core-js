// Under Firefox 30 (`Object.setPrototypeOf` polyfilled), an early closure query before the guarded
// install narrows `owners.includes(1)` to `_includesMaybeArray`, while the later query currently
// falls back to generic `_at` after the guard render (tracked separately).
const owners = {};
export const early = () => owners.includes(1);
(c ? Object : Reflect).setPrototypeOf(owners, Array.prototype);
export const late = owners.at(-1);
