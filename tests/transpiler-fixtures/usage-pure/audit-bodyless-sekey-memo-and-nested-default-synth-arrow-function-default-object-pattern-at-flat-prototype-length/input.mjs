// The function defaults its receiver to Array.prototype and binds at and flat in its body. The caller observes
// the returned pair's length.
export const b2 = (() => { function f({ at, flat } = Array.prototype) { return [at, flat]; } return f().length; })();
export const r = [b2];
