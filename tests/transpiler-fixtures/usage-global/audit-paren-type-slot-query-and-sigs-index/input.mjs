// Indexing a numeric index signature (`[k: (number)]: string[]`) with a `string` key does not
// match, so `sig[s]` stays unresolved and `.includes('x')` injects array, string, and iterator modules.
interface M { [k: (number)]: string[] }
declare const sig: M;
declare const s: string;
sig[s].includes('x');
