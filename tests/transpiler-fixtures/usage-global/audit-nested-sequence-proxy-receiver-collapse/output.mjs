import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.flat";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.unscopables.flat";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
import "core-js/modules/web.self";
// usage-global counterpart: detection resolves each polyfill through the nested-sequence
// proxy receiver while preserving source text and prefix order across consuming forms.
let trace = '';
const memberDirect = (trace += 'c', trace += 'd', globalThis.self).Array.prototype.flat.call([1, [2]]);
const instanceAt = (trace += 'c', trace += 'd', globalThis.self).Array.prototype.at.call([1], 0);
const symbolIter = (trace += 'a', trace += 'b', trace += 'c', globalThis.self).Array.prototype[Symbol.iterator];
const single = (trace += 'd', globalThis.self).Array.prototype.includes.call([1], 1);
export { memberDirect, instanceAt, symbolIter, single, trace };