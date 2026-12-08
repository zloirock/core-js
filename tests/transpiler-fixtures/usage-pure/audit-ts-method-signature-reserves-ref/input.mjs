// TypeScript interface method signatures named `_ref` still reserve that slot,
// so the first generated temporary picks `_ref2`.
interface MethodSig { _ref(): void; }
export const r = [7, 8].findIndex(x => x === 7);
export type { MethodSig };
