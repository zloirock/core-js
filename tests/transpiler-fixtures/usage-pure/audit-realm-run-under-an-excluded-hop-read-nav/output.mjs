import _globalThis from "@core-js/pure/actual/global-this";
// With `web.self` excluded, navigating through `globalThis.self` collapses the excluded hop onto
// the remaining backed root (`_globalThis.box.customProp`).
export const readNav = _globalThis.box.customProp;