import _Array$from from "@core-js/pure/actual/array/from";
import _self from "@core-js/pure/actual/self";
// A kept assignment whose claim the target matrix declines preserves its stored value
// for exported, unread, and subsequently read targets alike without leaking raw proxy hops.
let k1, k2, k3;
export const storedExported = (k1 = _self)?.Object.getPrototypeOf({});
export const later = _Array$from([1]);
export { k1 };
export const storedUnread = (k2 = _self)?.Object.getPrototypeOf({});
export const storedRead = (k3 = _self)?.Object.getPrototypeOf({});
export const laterRead = _Array$from([1]);