// With `web.self` excluded, navigating through `globalThis.self` collapses the excluded hop onto
// the remaining backed root (`_globalThis.box.customProp`).
export const readNav = globalThis.self.box.customProp;
