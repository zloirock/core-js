// Usage-global conservatively loads the candidate namespaces on an unknown computed pattern key
// off `[Object, Map]` (the detached-method bail is locked by the pure twin).
const patternDynamicDetaches = (function () {
  const patternDynamicBox = [Object, Map];
  const { [globalThis.pick]: pd } = patternDynamicBox;
  pd?.call?.(patternDynamicBox);
  const { 0: { isExtensible } } = patternDynamicBox;
  return isExtensible;
})();
export { patternDynamicDetaches };
