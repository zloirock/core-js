// A computed "__proto__" key defines an own property, not a prototype link, so .at(0) stays unpolyfilled.
let ownProp = {
  ["__proto__"]: Array.prototype
};
export const g = ownProp.at(0);