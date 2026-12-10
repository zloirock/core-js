// Proxy-global receivers wrapped in an array element or object-literal property collapse their
// `.self` hop to `_self.Array.prototype` and narrow `.includes` / `.at` to the Array variants.
const arrayElem = [globalThis.self.Array.prototype][0].includes.call([1], 1);
const objMember = { box: globalThis.self.Array.prototype }.box.at.call([1], 0);
export { arrayElem, objMember };
