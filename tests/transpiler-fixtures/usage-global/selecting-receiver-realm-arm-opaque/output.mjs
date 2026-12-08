import "core-js/modules/es.array.of";
// No arm names a realm (`globalThis` is not injected); in usage-global the `{ Array }` literal arm
// still causes `.Array.of(1)` to inject `es.array.of`.
function opaque() {
  return {
    Array: {
      of() {
        return 'custom';
      }
    }
  };
}
export function opaqueOnly(flag) {
  return (flag ? opaque() : {
    Array
  }).Array.of(1);
}