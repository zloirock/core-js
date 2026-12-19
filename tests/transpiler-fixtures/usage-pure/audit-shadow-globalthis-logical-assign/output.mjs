// Shadowed `const globalThis` in a logical assignment `globalThis.Map ||= {}`:
// the local binding shadows the global, so neither `globalThis` nor `Map` is rewritten.
const globalThis = {
  Map: {}
};
globalThis.Map ||= {};