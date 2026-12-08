// Type-space property signatures, enum members, auto-accessors and abstract member
// keys do not reserve `_ref` (so the first memo takes `_ref`), and global-shaped
// abstract member names stay unrewritten.
interface Sig { _ref: number; }
export const r1 = [10, 20].at(0);
enum Members { _ref }
export const r2 = [[1], [2]].flat();
class Acc { accessor _ref = 1; }
export const r3 = [3, 4].includes(3);
abstract class AbsProp { abstract _ref: number; }
export const r4 = [5, 6].findLast(x => x > 5);
abstract class Contract { abstract Map: number; abstract Promise(): void; }
export const r5 = new Map();
export type { Sig };
export { Members, Acc, AbsProp, Contract };
