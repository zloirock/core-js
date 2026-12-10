import "core-js/modules/es.global-this";
// Keep the source guard and distinguish realm values from user properties (`Array.from` stays absent on `globalThis.lib`).
function get() {
  return globalThis.lib;
}
export const r = get().window.Array.from([1]);