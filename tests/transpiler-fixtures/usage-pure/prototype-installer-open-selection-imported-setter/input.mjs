// Under Firefox 30 (`Object.setPrototypeOf` polyfilled), selecting setter functions directly
// preserves the installed Array family (`_includesMaybeArray`), while the guard rendered over
// selected owners currently falls back to generic `_at` (tracked separately).
const owners = {};
(c ? Object : Reflect).setPrototypeOf(owners, Array.prototype);
export const a = owners.at(-1);
const setters = {};
(c ? Object.setPrototypeOf : Reflect.setPrototypeOf)(setters, Array.prototype);
export const b = setters.includes(1);
