import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// An arbitrary `k: keyof T` can reach a symbol property outside a string index signature,
// widening `t[k].at(0)` and `t[k].includes('a')`.
function f<T extends {
  [key: string]: string[];
}>(t: T, k: keyof T) {
  return t[k].at(0);
}
function g<T extends Record<string, string>>(t: T, k: keyof T) {
  return t[k].includes('a');
}