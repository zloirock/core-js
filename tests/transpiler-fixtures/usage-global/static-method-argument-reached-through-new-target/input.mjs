// The constructor calls a static method of its class through `new.target` with another argument
// than the visible call passes, so the argument does not settle the receiver. The modules of both
// `Array.from` and `Iterator.from` are added, beside those that naming `Iterator` brings.
class C {
  constructor() {
    this.items = new.target.read(false);
  }
  static read(c) {
    return (c ? Array : Iterator).from([1]);
  }
}
export const r = [C.read(true), new C().items];
