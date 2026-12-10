import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.entries";
import "core-js/modules/es.object.freeze";
import "core-js/modules/es.object.get-own-property-names";
import "core-js/modules/es.object.get-prototype-of";
import "core-js/modules/es.object.keys";
import "core-js/modules/es.object.seal";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.object.values";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from-async";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.global-this";
import "core-js/modules/es.math.trunc";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
import "core-js/modules/web.self";
// Usage-global detects statics across array-pattern proxy-nav shapes (cascade assignment, nested
// pattern, pattern default); row 3 uses `Array.fromAsync` so `es.array.from` does not mask it.
// Negative controls: single-hop `globalThis.Array` (`isArray`) and object-pattern host (`getOwnPropertyNames`).
let n = 0;
let w;
let getPrototypeOf;
export const [{
  of
}] = [globalThis.self.Array];
export const [{
  trunc
}] = [globalThis.self.window.Math];
export const [{
  fromAsync
}] = [globalThis.window.self.Array];
export const [{
  keys
}] = [globalThis.window?.self.Object];
export const [{
  entries
}] = [(n++, globalThis.self).Object];
export const [{
  values
}] = [(w = globalThis.self).Object];
[{
  getPrototypeOf
}] = [globalThis.self.Object];
export const [[{
  freeze
}]] = [[globalThis.self.Object]];
export const [{
  seal
} = globalThis.self.Object] = [];
export const [{
  isArray
}] = [globalThis.Array];
export const {
  getOwnPropertyNames
} = globalThis.self.Object;