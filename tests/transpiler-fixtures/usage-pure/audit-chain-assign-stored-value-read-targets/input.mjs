// A kept assignment whose claim the target matrix declines preserves its stored value
// for exported, unread, and subsequently read targets alike without leaking raw proxy hops.
let k1, k2, k3;
export const storedExported = (k1 = globalThis.window.self)?.Object.getPrototypeOf({});
export const later = k1?.Array.from([1]);
export { k1 };
export const storedUnread = (k2 = globalThis.window.self)?.Object.getPrototypeOf({});
export const storedRead = (k3 = globalThis.window.self)?.Object.getPrototypeOf({});
export const laterRead = k3?.Array.from([1]);
