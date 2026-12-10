import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.global-this";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.self";
// Alias-rooted static writes (`g.Array.from = patch`, `M.create = patch`) open the mutation gate
// for those constructors, widening `Array.from(xs).at(0)` and `Object.create(Array.prototype).includes(1)`.
const xs = [];
const g = globalThis;
g.Array.from = patch;
Array.from(xs).at(0);
const M = globalThis.self.Object;
M.create = patch;
Object.create(Array.prototype).includes(1);