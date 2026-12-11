// Grouped calls on a guarded static or realm keep the method receiver and the source argument timing.
export const value = (globalThis.window?.Array.of.call)?.(null, argument());
export const optional = log => (globalThis.window?.self.box.m)?.(log());
export const required = log => (globalThis.window?.self.getBox().m)(log());
export const computedRoot = log => ((() => globalThis.window)()?.self.getBox().m)(log());
