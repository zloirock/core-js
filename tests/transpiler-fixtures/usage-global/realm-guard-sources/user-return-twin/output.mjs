import "core-js/modules/es.global-this";
// Keep the source guard and distinguish realm values from user properties (`Array.from` stays absent on `globalThis.lib`).
function inner() {
  return globalThis.lib;
}
function outer() {
  return inner();
}
export const r = outer().window.Array.from([1]);