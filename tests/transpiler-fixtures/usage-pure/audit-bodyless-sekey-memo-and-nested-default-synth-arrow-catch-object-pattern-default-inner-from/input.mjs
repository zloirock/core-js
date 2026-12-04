// If the catch object's inner property is absent, its default supplies Array.from to the nested pattern.
export const c4 = (() => { try { throw {}; } catch ({ inner: { from } = Array }) { return typeof from; } })();
export const r = [c4];
