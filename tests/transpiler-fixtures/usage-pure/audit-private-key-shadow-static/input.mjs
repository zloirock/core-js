// Private class field `#Set` is parsed as `PrivateName` in Babel 7/8 and `PrivateIdentifier`
// in oxc/ESTree: neither shadows the global `Set` constructor in `new Set(...)`.
class C {
  #Set = new Set([1, 2, 3]);
  upper() {
    const target = this.#Set;
    return Array.from(target).at(0);
  }
}
new C();
