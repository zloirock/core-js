// The function defaults its receiver to Array.prototype and binds at in its body before returning it.
export const b1 = (() => { function f({ at } = Array.prototype) { return at; } return typeof f(); })();
export const r = [b1];
