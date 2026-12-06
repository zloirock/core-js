// The immediate call reads the ponyfill once. The other reads can run again after their
// frame installs the replacement, including an immediate call inside a repeated invocation.
export const once = (() => {
  const NativeMap = Map;
  globalThis.Map = ShimMap;
  return NativeMap;
})();
export function install() {
  const NativeWeakSet = WeakSet;
  globalThis.WeakSet = ShimWeakSet;
  return NativeWeakSet;
}
export function installNested() {
  return (() => {
    const NativeIterator = Iterator;
    globalThis.Iterator = ShimIterator;
    return NativeIterator;
  })();
}
for (const value of values) {
  use(new WeakMap(), value);
  globalThis.WeakMap = ShimWeakMap;
}
