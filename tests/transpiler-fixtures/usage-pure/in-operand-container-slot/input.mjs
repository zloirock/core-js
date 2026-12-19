// An `in` probe whose object is a container slot (class static, literal slot, array slot over a
// call or constructor) folds to `true` in pure; a computed const-bound key (`symbols[k]`) stays
// unfolded (`'for' in symbols[k]`) and imports the full `actual/symbol` namespace.
class K { static M = Map; }
const box = { M: K.M, P: Promise };
function iterator() { return Iterator; }
const symbols = { s: Symbol };
const k = 's';
const held = { A: Array };
export const grouped = 'groupBy' in box.M;
export const attempted = 'try' in box.P;
export const iterated = 'from' in [iterator()][0];
export const keyed = 'for' in symbols[k];
export const isError = 'isError' in [Error][0];
export const fromAsync = 'fromAsync' in held.A;
