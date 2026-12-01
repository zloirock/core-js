// A defaulted parameter property declares the same array field in both parsers.
class C {
  constructor(public items: number[] = []) {}
  read() {
    return this.items.at(0);
  }
}
new C().read();
