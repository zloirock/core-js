import _globalThis from "@core-js/pure/actual/global-this";
import _Iterator from "@core-js/pure/actual/iterator";
import _Map from "@core-js/pure/actual/map";
import _WeakMap from "@core-js/pure/actual/weak-map";
import _WeakSet from "@core-js/pure/actual/weak-set";
var _globalThis$WeakSetWritten, _globalThis$IteratorWritten, _globalThis$WeakMapWritten;
// The immediate call reads the ponyfill once. The other reads can run again after their
// frame installs the replacement, including an immediate call inside a repeated invocation.
export const once = (() => {
  const NativeMap = _Map;
  _globalThis.Map = ShimMap;
  return NativeMap;
})();
export function install() {
  const NativeWeakSet = !_globalThis$WeakSetWritten ? _WeakSet : WeakSet;
  _globalThis.WeakSet = ShimWeakSet, _globalThis$WeakSetWritten = true;
  return NativeWeakSet;
}
export function installNested() {
  return (() => {
    const NativeIterator = !_globalThis$IteratorWritten ? _Iterator : Iterator;
    _globalThis.Iterator = ShimIterator, _globalThis$IteratorWritten = true;
    return NativeIterator;
  })();
}
for (const value of values) {
  use(new (!_globalThis$WeakMapWritten ? _WeakMap : WeakMap)(), value);
  _globalThis.WeakMap = ShimWeakMap, _globalThis$WeakMapWritten = true;
}