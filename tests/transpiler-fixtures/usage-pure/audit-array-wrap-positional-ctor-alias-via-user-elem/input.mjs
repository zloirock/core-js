// A user object's Object property is not the realm's Object constructor.
// Its `fromEntries` read stays native even beside a separately resolved realm element.
const userObj = { Object: function () {} };
const [{ Object: A }, { Map: M }] = [userObj, globalThis];
export const viaUserElem = A.fromEntries(entries);
