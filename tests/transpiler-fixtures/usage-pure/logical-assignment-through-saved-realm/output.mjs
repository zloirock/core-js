import _globalThis from "@core-js/pure/actual/global-this";
var _globalThis$globalThisWritten;
// Replacing the global binding must not turn a write on the saved realm into
// a conditional expression. Keep the Map slot writable on the original object.
const realm = !_globalThis$globalThisWritten ? _globalThis : globalThis;
export function replace(value) {
  globalThis = value, _globalThis$globalThisWritten = true;
}
export function install(fallback) {
  realm.Map ??= fallback;
}