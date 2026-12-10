// A constructor read through a conditionally initialized realm alias injects `globalThis` and
// `Promise.allSettled` in usage-global (the pure twin locks the identity guard and full namespace).
function read(flag) {
  if (flag) { var realm = globalThis; }
  return realm.Promise.allSettled([]);
}
