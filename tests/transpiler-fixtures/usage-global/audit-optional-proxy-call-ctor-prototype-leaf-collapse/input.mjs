// Optional proxy chains rooted in a pure call inject each distinct built-in family reached through
// prototype methods, native prototype methods, wrapper properties, and Symbol.iterator reads.
// Usage-global keeps source verbatim; mapArg avoids masking Map from the optional chain.
const collapseProtoMethod = (() => globalThis)()?.self.Map.prototype.has.call(mapArg, 1);
const rebindNativeProto = (() => globalThis)()?.self.Array.prototype.at.call([1, [2]], 0);
const rebindWrapperAbove = (() => globalThis)()?.self.Set.prototype.add.name;
const rebindSymbolIter = (() => globalThis)()?.self.WeakMap.prototype[Symbol.iterator];
export { collapseProtoMethod, rebindNativeProto, rebindWrapperAbove, rebindSymbolIter };
