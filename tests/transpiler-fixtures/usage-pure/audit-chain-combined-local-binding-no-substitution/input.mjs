// Control for proxy-global substitution in a combined optional chain: a local binding
// shadowing `globalThis` must stay verbatim while its methods still narrow to array helpers.
const globalThis = [1, 2];
export const result = globalThis.flat?.().includes(1);
