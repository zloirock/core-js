// Replacing the global binding must not turn a write on the saved realm into
// a conditional expression. Keep the Map slot writable on the original object.
const realm = globalThis;
export function replace(value) {
  globalThis = value;
}
export function install(fallback) {
  realm.Map ??= fallback;
}
