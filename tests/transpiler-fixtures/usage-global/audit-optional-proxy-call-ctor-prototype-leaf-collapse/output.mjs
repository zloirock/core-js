import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.function.name";
import "core-js/modules/es.global-this";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.set.constructor";
import "core-js/modules/es.set.species";
import "core-js/modules/es.set.difference";
import "core-js/modules/es.set.intersection";
import "core-js/modules/es.set.is-disjoint-from";
import "core-js/modules/es.set.is-subset-of";
import "core-js/modules/es.set.is-superset-of";
import "core-js/modules/es.set.symmetric-difference";
import "core-js/modules/es.set.union";
import "core-js/modules/es.string.iterator";
import "core-js/modules/es.weak-map.constructor";
import "core-js/modules/es.weak-map.get-or-insert";
import "core-js/modules/es.weak-map.get-or-insert-computed";
import "core-js/modules/web.dom-collections.iterator";
import "core-js/modules/web.self";
// Optional proxy chains rooted in a pure call inject each distinct built-in family reached through
// prototype methods, native prototype methods, wrapper properties, and Symbol.iterator reads.
// Usage-global keeps source verbatim; mapArg avoids masking Map from the optional chain.
const collapseProtoMethod = (() => globalThis)()?.self.Map.prototype.has.call(mapArg, 1);
const rebindNativeProto = (() => globalThis)()?.self.Array.prototype.at.call([1, [2]], 0);
const rebindWrapperAbove = (() => globalThis)()?.self.Set.prototype.add.name;
const rebindSymbolIter = (() => globalThis)()?.self.WeakMap.prototype[Symbol.iterator];
export { collapseProtoMethod, rebindNativeProto, rebindWrapperAbove, rebindSymbolIter };