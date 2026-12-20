// A class private field sharing spelling with a polyfillable method (`#at`) is not a
// polyfill candidate and must stay untouched.
class C {
  #at = 42;
  read() {
    return this.#at;
  }
}
new C().read();
