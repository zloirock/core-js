import _Promise$resolve from "@core-js/pure/actual/promise/resolve";
// Both method decorators read the outer Promise.resolve. The var bindings named Promise live inside their
// respective method bodies.
const dec = () => c => c;
class C {
  @dec(_Promise$resolve(1))
  m() {
    var Promise = 1;
    return Promise;
  }
  @dec(_Promise$resolve(2))
  #p() {
    {
      var Promise = 2;
    }
  }
  run() {
    return this.#p();
  }
}
export { C };