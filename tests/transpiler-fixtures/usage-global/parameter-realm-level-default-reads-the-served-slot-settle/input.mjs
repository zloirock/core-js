// A parameter default referencing a `globalThis` alias serves `Promise` statics and keeps `= WeakSet` live.
const realm = globalThis;
export function settle({ Promise: { allSettled, race } = WeakSet } = realm) {
  return [allSettled, race];
}
