// An SE-prefixed computed key folding to a name shadowed by an own static keeps its optional
// guard (`this[effects++, 'from']`), runs `effects++` once, and polyfills the trailing `.flat().at(0)`
// identically across Babel and unplugin.
let effects = 0;
class C extends Array {
  static from(x) {
    return [9, ...x];
  }
  static make() {
    return this[(effects++, 'from')]?.([1, 2]).flat().at(0);
  }
}
export const r = [C.make(), effects];
