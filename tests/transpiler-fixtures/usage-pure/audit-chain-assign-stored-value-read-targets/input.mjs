// A kept assignment whose claim is declined stores the collapsed `_self` value for exported,
// subsequently read (`k1?.Array.from([1])`), and unread targets alike.
let k1, k2;
export const storedExported = (k1 = globalThis.window.self)?.Object.getPrototypeOf({});
export const later = k1?.Array.from([1]);
export { k1 };
export const storedUnread = (k2 = globalThis.window.self)?.Object.getPrototypeOf({});
