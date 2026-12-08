import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.includes";
// Indexing a numeric index signature (`[k: (number)]: string[]`) with a `string` key does not
// match, so `sig[s]` stays unresolved and `.includes('x')` injects array, string, and iterator modules.
interface M {
  [k: number]: string[];
}
declare const sig: M;
declare const s: string;
sig[s].includes('x');