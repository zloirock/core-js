import _Array$from from "@core-js/pure/actual/array/from";
// Private method `#foo({ from = [], [TAG]: tag } = Array)` synthesizes its parameter default
// `(Array, { from: _Array$from, get [TAG]() { return Array[TAG]; } })` inline inside the method signature.
const TAG = 't';
class C {
  #foo({
    from = [],
    [TAG]: tag
  } = (Array, {
    from: _Array$from,
    get [TAG]() {
      return Array[TAG];
    }
  })) {
    return [from, tag];
  }
  call() {
    return this.#foo();
  }
}
new C().call();