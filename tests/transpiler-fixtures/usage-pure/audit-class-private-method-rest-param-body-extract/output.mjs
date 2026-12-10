import _Array$from from "@core-js/pure/actual/array/from";
// Private method `#foo(arg, { from = [], [TAG]: tag } = Array, ...rest)` with a trailing rest param
// synthesizes the parameter default `(Array, { from: _Array$from, get [TAG]() { return Array[TAG]; } })` inline.
const TAG = 't';
class C {
  #foo(arg, {
    from = [],
    [TAG]: tag
  } = (Array, {
    from: _Array$from,
    get [TAG]() {
      return Array[TAG];
    }
  }), ...rest) {
    return [arg, from, tag, rest];
  }
  call() {
    return this.#foo(0);
  }
}
new C().call();