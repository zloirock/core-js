import _Array$from from "@core-js/pure/actual/array/from";
import _self from "@core-js/pure/actual/self";
// A kept assignment whose claim is declined stores the collapsed `_self` value for exported,
// subsequently read (`k1?.Array.from([1])`), and unread targets alike.
let k1, k2;
export const storedExported = (k1 = _self)?.Object.getPrototypeOf({});
export const later = _Array$from([1]);
export { k1 };
export const storedUnread = (k2 = _self)?.Object.getPrototypeOf({});