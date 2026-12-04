// The computed keys can read any static from Array or Math. Usage-global loads the dependencies and preserves
// the assignment heads.
let from, trunc, other;
const key = pick();
for ({ w: { [key]: other, from } } of [{ w: Array }]) break;
for ({ Math: { trunc, [key]: other } } of [globalThis]) break;
export { from, trunc, other };
