// The guarded Object.keys result receives pop. Its argument contains a separate guarded Math.round read.
export const nestedNavPlainTail = globalThis.window?.self.Object.keys({ b: 2 }).pop(globalThis.window?.self.Math.round(0.4));
