// Private method `#foo({ from = [], [TAG]: tag } = Array)` synthesizes its parameter default
// `(Array, { from: _Array$from, get [TAG]() { return Array[TAG]; } })` inline inside the method signature.
const TAG = 't';
class C {
  #foo({ from = [], [TAG]: tag } = Array) {
    return [from, tag];
  }
  call() { return this.#foo(); }
}
new C().call();
