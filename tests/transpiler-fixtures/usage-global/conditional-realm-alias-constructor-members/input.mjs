// A later alias of a conditionally initialized realm binding injects `globalThis` and
// `Promise.allSettled` in usage-global (the pure twin locks the identity guard and full namespace).
function read(flag) {
  if (flag) { var realm = globalThis; }
  const held = realm;
  return held.Promise.allSettled([]);
}
